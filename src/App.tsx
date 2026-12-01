import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight, CircleHelp, Clapperboard, Clock3, Film, FolderOpen, Layers3,
  Plus, Settings2, Sparkles, WandSparkles, X,
} from "lucide-react";
import PromptForm from "./components/PromptForm";
import PipelineProgress from "./components/PipelineProgress";
import StoryboardEditor from "./components/StoryboardEditor";
import CanvasVideoPlayer from "./components/CanvasVideoPlayer";
import SettingsModal from "./components/SettingsModal";
import { createProject, resolveSceneVisuals } from "./lib/generate";
import type { AppSettings, AspectRatio, CaptionStyle, Project, VisualStyle, VoiceTone } from "./types";

const PROJECTS_KEY = "promptreel.projects.v1";
const SETTINGS_KEY = "promptreel.settings.v1";
const defaultSettings: AppSettings = { provider: "demo", apiKey: "", voiceURI: "", voiceLanguage: "", speechRate: 1 };

function readStorage<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) as T : fallback;
  } catch {
    return fallback;
  }
}

function App() {
  const [prompt, setPrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("9:16");
  const [visualStyle, setVisualStyle] = useState<VisualStyle>("Cinematic");
  const [voiceTone, setVoiceTone] = useState<VoiceTone>("Warm");
  const [captionStyle, setCaptionStyle] = useState<CaptionStyle>("Bold Pop");
  const [project, setProject] = useState<Project | null>(null);
  const [recent, setRecent] = useState<Project[]>(() => readStorage(PROJECTS_KEY, []));
  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...defaultSettings,
    ...readStorage<Partial<AppSettings>>(SETTINGS_KEY, {}),
  }));
  const projectRef = useRef<Project | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [pipelineStage, setPipelineStage] = useState(0);
  const [toast, setToast] = useState("");

  useEffect(() => {
    try { localStorage.setItem(PROJECTS_KEY, JSON.stringify(recent.slice(0, 8))); } catch { setToast("Browser storage is full. Your latest project may not be saved."); }
  }, [recent]);

  useEffect(() => {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { setToast("Could not save your settings in this browser."); }
  }, [settings]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 5000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const saveProject = (next: Project) => {
    const saved = { ...next, updatedAt: Date.now() };
    projectRef.current = saved;
    setProject(saved);
    setRecent((items) => [saved, ...items.filter((item) => item.id !== saved.id)].slice(0, 8));
  };

  const generate = async () => {
    if (!prompt.trim() || isGenerating) return;
    if (settings.provider !== "demo" && !settings.apiKey.trim()) {
      setShowSettings(true);
      setToast("Add an API key in settings, or switch to free demo mode.");
      return;
    }
    setIsGenerating(true);
    setPipelineStage(0);
    try {
      const generated = await createProject(prompt.trim(), aspectRatio, visualStyle, settings, settings.voiceLanguage);
      setPipelineStage(1);
      const scenes = await resolveSceneVisuals(generated.scenes, generated.prompt, generated.aspectRatio);
      const complete = { ...generated, scenes, voiceTone, captionStyle };
      saveProject(complete);
      const imageFailures = scenes.filter((scene) => scene.imageError).length;
      const message = settings.provider === "demo"
        ? "Storyboard ready. Demo mode uses template narration; add an AI script key for prompt-specific scenes."
        : "Your prompt-specific storyboard is ready.";
      setToast(imageFailures ? `${message} ${imageFailures} scene image${imageFailures === 1 ? "" : "s"} could not be matched; retry or edit their visual prompts.` : message);
      window.setTimeout(() => document.getElementById("your-story")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Something went wrong while making your video. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const openProject = (saved: Project) => {
    projectRef.current = saved;
    setProject(saved);
    setPrompt(saved.prompt);
    setAspectRatio(saved.aspectRatio);
    setVisualStyle(saved.visualStyle);
    setVoiceTone(saved.voiceTone);
    setCaptionStyle(saved.captionStyle);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const updateScenes = (update: Project["scenes"] | ((scenes: Project["scenes"]) => Project["scenes"])) => {
    const current = projectRef.current;
    if (!current) return;
    const scenes = typeof update === "function" ? update(current.scenes) : update;
    saveProject({ ...current, scenes });
  };

  const regenerateImage = async (scene: Project["scenes"][number]) => {
    if (!project) return;
    setToast(`Searching for free licensed images for scene ${scene.sceneNumber}…`);
    const [updated] = await resolveSceneVisuals([scene], project.prompt, project.aspectRatio);
    updateScenes((scenes) => scenes.map((item) => item.sceneNumber === scene.sceneNumber ? updated : item));
    setToast(updated.imageError ?? `Found a new free image for scene ${scene.sceneNumber}.`);
  };

  const startNew = () => {
    projectRef.current = null;
    setProject(null);
    setPrompt("");
    setAspectRatio("9:16");
    setVisualStyle("Cinematic");
    setVoiceTone("Warm");
    setCaptionStyle("Bold Pop");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); startNew(); }}>
          <span className="brand-mark">p<span>.</span></span><span className="brand-name">promptreel<span>AI</span></span>
        </a>
        <button className="new-project-button" onClick={startNew}><Plus size={16} /> New video <span>⌘ K</span></button>
        <div className="sidebar-section-label">WORKSPACE</div>
        <button className="sidebar-link active" onClick={startNew}><WandSparkles size={16} /> Studio</button>
        <button className="sidebar-link" onClick={() => document.getElementById("recent-projects")?.scrollIntoView({ behavior: "smooth" })}><FolderOpen size={16} /> My projects <span className="sidebar-count">{recent.length || ""}</span></button>
        <div className="sidebar-section-label recent-label">RECENT PROJECTS</div>
        <div className="sidebar-projects">
          {recent.length ? recent.slice(0, 5).map((item) => <button className={`sidebar-project ${project?.id === item.id ? "selected" : ""}`} key={item.id} onClick={() => openProject(item)}><span className="project-mini-icon"><Film size={14} /></span><span>{item.title}</span></button>) : <div className="sidebar-empty">Your next idea goes here.</div>}
        </div>
        <div className="sidebar-spacer" />
        <div className="free-plan-card"><span className="free-plan-icon"><Sparkles size={15} /></span><div><strong>Free forever</strong><small>Made right in your browser</small></div><span className="plan-dot" /></div>
        <button className="sidebar-link settings-link" onClick={() => setShowSettings(true)}><Settings2 size={16} /> Settings</button>
        <div className="sidebar-user"><span className="user-avatar">P</span><span><strong>Creator</strong><small>Personal workspace</small></span><CircleHelp size={16} /></div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>Video studio</strong></div>
          <div className="topbar-actions"><span className="browser-badge"><span /> 100% browser based</span><button className="settings-top-button" type="button" aria-label="Open settings" onClick={() => setShowSettings(true)}><Settings2 size={16} /><span>Settings</span></button><span className="top-avatar">P</span></div>
        </header>

        <div className="studio-content">
          <section className="hero-section">
            <div className="hero-badge"><span className="hero-sparkle"><Sparkles size={13} /></span> YOUR IDEA, IN MOTION <span className="badge-separator">·</span> ALWAYS FREE</div>
            <h1>Make something<br className="mobile-break" /> that <span>moves.</span></h1>
            <p className="hero-description">Create a prompt-led storyboard video with free-licensed scene images, gentle motion and captions — right here in your browser.</p>
            <div className="hero-footnote"><span><span className="checkmark">✓</span> No account needed</span><span><span className="checkmark">✓</span> No watermark</span><span><span className="checkmark">✓</span> Your projects stay yours</span></div>
            <p className="hero-note">Demo mode uses template narration. Add an AI script key in Settings for prompt-specific scenes. Images are searched from Openverse CC0; exports animate stills, not AI video clips.</p>
          </section>

          <PromptForm prompt={prompt} setPrompt={setPrompt} aspectRatio={aspectRatio} setAspectRatio={setAspectRatio} visualStyle={visualStyle} setVisualStyle={setVisualStyle} voiceTone={voiceTone} setVoiceTone={setVoiceTone} captionStyle={captionStyle} setCaptionStyle={setCaptionStyle} onGenerate={generate} busy={isGenerating} />
          {isGenerating && <PipelineProgress stage={pipelineStage} />}
          {toast && <div className="toast-message" role="status"><span>{toast}</span><button onClick={() => setToast("")} aria-label="Dismiss notification"><X size={15} /></button></div>}

          {project && !isGenerating && <div className="generated-workspace" id="your-story">
            <div className="generated-heading">
              <div><span className="eyebrow"><span className="live-dot" /> YOUR STORYBOARD IS READY</span><h2>{project.title}</h2><p>{project.scenes.length} scenes <span>·</span> {project.scenes.reduce((sum, scene) => sum + scene.durationSeconds, 0)} seconds <span>·</span> {project.aspectRatio} format</p></div>
              <button className="make-another-button" onClick={startNew}><Plus size={15} /> New idea</button>
            </div>
            <div className="workspace-grid">
              <div className="workspace-editor"><StoryboardEditor scenes={project.scenes} onChange={updateScenes} onRegenerateImage={regenerateImage} /></div>
              <div className="workspace-player"><CanvasVideoPlayer scenes={project.scenes} aspectRatio={project.aspectRatio} captionStyle={project.captionStyle} voiceTone={project.voiceTone} settings={settings} title={project.title} /></div>
            </div>
          </div>}

          <section className="how-it-works" id="recent-projects">
            <div className="section-heading"><div><span className="eyebrow">A LITTLE LESS EDITING, A LOT MORE CREATING</span><h2>{recent.length ? "Your recent projects" : "From first thought to first cut"}</h2></div>{recent.length ? <span className="recent-count"><Clock3 size={14} /> saved on this device</span> : null}</div>
            {recent.length ? <div className="recent-grid">{recent.slice(0, 4).map((item) => <button className="recent-card" key={item.id} onClick={() => openProject(item)}><span className="recent-card-image" style={{ backgroundImage: `url("${item.scenes[0]?.imageUrl ?? ""}")` }}><span><Clapperboard size={17} /></span><ArrowUpRight size={17} /></span><strong>{item.title}</strong><small>{item.scenes.length} scenes <span>·</span> {item.aspectRatio}</small></button>)}</div> : <div className="steps-row"><div className="how-step"><span>01</span><div><strong>Tell us the idea</strong><small>A single sentence is plenty.</small></div></div><div className="how-connector" /><div className="how-step"><span>02</span><div><strong>Shape your story</strong><small>Fine-tune every scene.</small></div></div><div className="how-connector" /><div className="how-step"><span>03</span><div><strong>Make it move</strong><small>Preview and export, locally.</small></div></div></div>}
          </section>

          <footer className="page-footer"><span><span className="brand-mark footer-mark">p<span>.</span></span> Your ideas don't need a server.</span><span><Layers3 size={14} /> Built for makers, not monthly plans.</span></footer>
        </div>
      </main>
      {showSettings && <SettingsModal settings={settings} onSave={(value) => { setSettings(value); setShowSettings(false); setToast("Preferences saved on this device."); }} onClose={() => setShowSettings(false)} />}
    </div>
  );
}

export default App;
