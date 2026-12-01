import type { AppSettings, AspectRatio, CameraMotion, Project, Scene, VisualStyle } from "../types";

const motions: CameraMotion[] = ["zoom-in", "pan-right", "zoom-out", "pan-left", "zoom-in", "pan-right"];
const fallbackPhotos = [
  "photo-1462331940025-496dfbfc7564",
  "photo-1451187580459-43490279c0fa",
  "photo-1534796636912-3b95b3ab5986",
  "photo-1446776811953-b23d57bd21aa",
  "photo-1464802686167-b939a6910659",
  "photo-1519681393784-d120267933ba",
];

const cleanJson = (text: string) => {
  const stripped = text.replace(/```(?:json)?/gi, "").trim();
  const start = stripped.indexOf("{");
  const end = stripped.lastIndexOf("}");
  return JSON.parse(start >= 0 && end > start ? stripped.slice(start, end + 1) : stripped);
};

function makeImageUrl(prompt: string, aspectRatio: AspectRatio, seed: number) {
  const dimensions = aspectRatio === "9:16" ? [768, 1365] : aspectRatio === "1:1" ? [1024, 1024] : [1365, 768];
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${dimensions[0]}&height=${dimensions[1]}&nologo=true&seed=${seed}`;
}

function offlineScenes(prompt: string, style: VisualStyle, aspectRatio: AspectRatio): Scene[] {
  const topic = prompt.replace(/[.!?]+$/, "").trim();
  const concepts = [
    { line: `Every great story starts with a question: what if ${topic.toLowerCase()} could change everything?`, visual: `A cinematic opening shot introducing ${topic}` },
    { line: `Look a little closer, and the details are more surprising than you might expect.`, visual: `Intricate close-up details representing ${topic}` },
    { line: `Behind the scenes, one small idea sets a much bigger story in motion.`, visual: `A bold, imaginative wide shot illustrating ${topic}` },
    { line: `The turning point comes when everything connects in an unexpected way.`, visual: `A dramatic visual turning point inspired by ${topic}` },
    { line: `And that is why ${topic.toLowerCase()} is worth remembering. What would you discover next?`, visual: `An uplifting finale and memorable closing frame about ${topic}` },
  ];
  return concepts.map((item, index) => {
    const imagePrompt = `${style.toLowerCase()} editorial photography, ${item.visual}, beautiful light, rich detail, no words, no text`;
    return {
      sceneNumber: index + 1,
      narrationText: item.line,
      imagePrompt,
      durationSeconds: 6,
      cameraMotion: motions[index],
      imageUrl: makeImageUrl(imagePrompt, aspectRatio, Date.now() + index),
    };
  });
}

async function requestScript(prompt: string, settings: AppSettings, aspectRatio: AspectRatio, style: VisualStyle, voiceLanguage: string) {
  const languageInstruction = voiceLanguage
    ? `Write the title and all narration in language locale ${voiceLanguage}.`
    : "Write the title and narration in English.";
  const instruction = `Create a concise, engaging 5-scene short video about: "${prompt}". Visual style: ${style}. Aspect ratio: ${aspectRatio}. ${languageInstruction} Return ONLY valid JSON with keys title, aspectRatio, and scenes. Each scene must have sceneNumber, narrationText (one or two short sentences), imagePrompt (visual description, no text), durationSeconds (5 to 8), cameraMotion (one of zoom-in, zoom-out, pan-left, pan-right).`;
  if (settings.provider === "gemini") {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(settings.apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: instruction }] }] }),
    });
    if (!response.ok) throw new Error(`Gemini request failed (${response.status}). Check your API key and try again.`);
    const data = await response.json();
    return cleanJson(data.candidates?.[0]?.content?.parts?.[0]?.text ?? "");
  }
  const baseUrl = settings.provider === "groq" ? "https://api.groq.com/openai/v1/chat/completions" : "https://openrouter.ai/api/v1/chat/completions";
  const model = settings.provider === "groq" ? "llama-3.3-70b-versatile" : "openai/gpt-4o-mini";
  const response = await fetch(baseUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${settings.apiKey}` },
    body: JSON.stringify({ model, messages: [{ role: "user", content: instruction }], response_format: { type: "json_object" } }),
  });
  if (!response.ok) throw new Error(`${settings.provider} request failed (${response.status}). Check your API key and try again.`);
  const data = await response.json();
  return cleanJson(data.choices?.[0]?.message?.content ?? "");
}

export async function createProject(
  prompt: string,
  aspectRatio: AspectRatio,
  visualStyle: VisualStyle,
  settings: AppSettings,
  voiceLanguage: string,
): Promise<Project> {
  let title = "";
  let scenes: Scene[];
  if (settings.provider === "demo") {
    scenes = offlineScenes(prompt, visualStyle, aspectRatio);
  } else {
    const generated = await requestScript(prompt, settings, aspectRatio, visualStyle, voiceLanguage);
    if (!Array.isArray(generated.scenes) || generated.scenes.length < 4) {
      throw new Error("The AI response must contain at least four scenes. Please try again.");
    }
    title = typeof generated.title === "string" ? generated.title.trim() : "";
    scenes = generated.scenes.slice(0, 6).map((scene: Partial<Scene>, index: number) => {
      const imagePrompt = scene.imagePrompt?.trim() || `${visualStyle.toLowerCase()} illustration of ${prompt}`;
      return {
        sceneNumber: index + 1,
        narrationText: scene.narrationText?.trim() || `A moment to remember: ${prompt}.`,
        imagePrompt,
        durationSeconds: Math.min(12, Math.max(3, Number(scene.durationSeconds) || 6)),
        cameraMotion: motions.includes(scene.cameraMotion as CameraMotion) ? scene.cameraMotion as CameraMotion : motions[index % motions.length],
        imageUrl: makeImageUrl(imagePrompt, aspectRatio, Date.now() + index),
      };
    });
  }

  const words = prompt.trim().split(/\s+/).slice(0, 7).join(" ");
  const project: Project = {
    id: crypto.randomUUID(),
    title: title || (words.length > 35 ? `${words.slice(0, 32)}…` : words),
    prompt,
    aspectRatio,
    visualStyle,
    voiceTone: "Warm",
    captionStyle: "Bold Pop",
    scenes,
    updatedAt: Date.now(),
  };
  return project;
}

export function fallbackImage(index: number) {
  return `https://images.unsplash.com/${fallbackPhotos[index % fallbackPhotos.length]}?auto=format&fit=crop&w=1200&q=85`;
}

export async function resolveSceneVisuals(scenes: Scene[]): Promise<Scene[]> {
  return Promise.all(scenes.map(async (scene, index) => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch(scene.imageUrl, { mode: "cors", signal: controller.signal, cache: "no-store" });
      if (!response.ok || !response.headers.get("content-type")?.startsWith("image/")) {
        return { ...scene, imageUrl: fallbackImage(index) };
      }
      return scene;
    } catch {
      return { ...scene, imageUrl: fallbackImage(index) };
    } finally {
      window.clearTimeout(timeout);
    }
  }));
}

export function getAspectDimensions(aspectRatio: AspectRatio) {
  if (aspectRatio === "16:9") return { width: 1280, height: 720 };
  if (aspectRatio === "1:1") return { width: 960, height: 960 };
  return { width: 720, height: 1280 };
}
