export type AspectRatio = "9:16" | "16:9" | "1:1";
export type CameraMotion = "zoom-in" | "zoom-out" | "pan-left" | "pan-right";
export type CaptionStyle = "Bold Pop" | "Minimal Subtitle" | "Karaoke Highlight";
export type VisualStyle = "Cinematic" | "Anime" | "3D Render" | "Minimalist" | "Cyberpunk";
export type VoiceTone = "Warm" | "Confident" | "Calm" | "Energetic";
export type Provider = "demo" | "gemini" | "groq" | "openrouter";

export interface Scene {
  sceneNumber: number;
  narrationText: string;
  imagePrompt: string;
  durationSeconds: number;
  cameraMotion: CameraMotion;
  imageUrl: string;
  imageFallbackUrl?: string;
  imageError?: string;
  imageCredit?: {
    title: string;
    creator: string | null;
    sourceUrl: string;
  };
}

export interface Project {
  id: string;
  title: string;
  prompt: string;
  aspectRatio: AspectRatio;
  visualStyle: VisualStyle;
  voiceTone: VoiceTone;
  captionStyle: CaptionStyle;
  scenes: Scene[];
  updatedAt: number;
}

export interface AppSettings {
  provider: Provider;
  apiKey: string;
  voiceURI: string;
  voiceLanguage: string;
  speechRate: number;
}
