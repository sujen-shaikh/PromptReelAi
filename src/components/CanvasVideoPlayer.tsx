import { Maximize2, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { AppSettings, AspectRatio, CaptionStyle, Scene, VoiceTone } from "../types";
import { getAspectDimensions } from "../lib/generate";
import VideoExporter from "./VideoExporter";

interface Props {
  scenes: Scene[];
  aspectRatio: AspectRatio;
  captionStyle: CaptionStyle;
  voiceTone: VoiceTone;
  settings: AppSettings;
  title: string;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export default function CanvasVideoPlayer({ scenes, aspectRatio, captionStyle, voiceTone, settings, title }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const imagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const failedImagesRef = useRef<Set<string>>(new Set());
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [playerError, setPlayerError] = useState("");
  const [imageRevision, setImageRevision] = useState(0);
  const dimensions = getAspectDimensions(aspectRatio);
  const totalDuration = useMemo(() => scenes.reduce((sum, scene) => sum + scene.durationSeconds, 0), [scenes]);

  useEffect(() => {
    scenes.forEach((scene) => {
      if (!scene.imageUrl || imagesRef.current.has(scene.imageUrl) || failedImagesRef.current.has(scene.imageUrl)) return;
      const image = new Image();
      image.crossOrigin = "anonymous";
      let usingFallback = false;
      image.onload = () => {
        failedImagesRef.current.delete(scene.imageUrl);
        setImageRevision((revision) => revision + 1);
      };
      image.onerror = () => {
        if (!usingFallback && scene.imageFallbackUrl) {
          usingFallback = true;
          image.src = scene.imageFallbackUrl;
          return;
        }
        imagesRef.current.delete(scene.imageUrl);
        failedImagesRef.current.add(scene.imageUrl);
        setImageRevision((revision) => revision + 1);
      };
      imagesRef.current.set(scene.imageUrl, image);
      image.src = scene.imageUrl;
    });
  }, [scenes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || !scenes.length) return;
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;
    let sceneStart = 0;
    let activeIndex = scenes.findIndex((scene) => {
      sceneStart += scene.durationSeconds;
      return currentTime < sceneStart;
    });
    if (activeIndex < 0) activeIndex = scenes.length - 1;
    const scene = scenes[activeIndex];
    const beforeScene = sceneStart - scene.durationSeconds;
    const sceneProgress = clamp((currentTime - beforeScene) / scene.durationSeconds, 0, 1);
    const image = imagesRef.current.get(scene.imageUrl);
    const { width, height } = dimensions;
    context.fillStyle = "#191b20";
    context.fillRect(0, 0, width, height);
    const previousScene = activeIndex > 0 ? scenes[activeIndex - 1] : null;
    const previousImage = previousScene ? imagesRef.current.get(previousScene.imageUrl) : null;
    if (activeIndex > 0 && sceneProgress < 0.25 && previousImage?.complete && previousImage.naturalWidth) {
      const previousScale = Math.max(width / previousImage.naturalWidth, height / previousImage.naturalHeight);
      const previousWidth = previousImage.naturalWidth * previousScale;
      const previousHeight = previousImage.naturalHeight * previousScale;
      context.drawImage(previousImage, (width - previousWidth) / 2, (height - previousHeight) / 2, previousWidth, previousHeight);
    }
    if (image?.complete && image.naturalWidth) {
      const baseScale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const motion = scene.cameraMotion.startsWith("zoom") ? (scene.cameraMotion === "zoom-in" ? 1 + sceneProgress * 0.13 : 1.13 - sceneProgress * 0.13) : 1.08;
      const drawWidth = image.naturalWidth * baseScale * motion;
      const drawHeight = image.naturalHeight * baseScale * motion;
      const pan = scene.cameraMotion === "pan-left" ? sceneProgress : scene.cameraMotion === "pan-right" ? 1 - sceneProgress : 0.5;
      if (activeIndex > 0 && sceneProgress < 0.25) context.globalAlpha = clamp(sceneProgress / 0.25, 0, 1);
      context.drawImage(image, (width - drawWidth) * pan, (height - drawHeight) / 2, drawWidth, drawHeight);
      context.globalAlpha = 1;
    } else {
      const gradient = context.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, "#272a35");
      gradient.addColorStop(1, "#45404f");
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);
      context.fillStyle = "rgba(255,255,255,.07)";
      context.beginPath();
      context.arc(width * 0.68, height * 0.35, width * 0.32, 0, Math.PI * 2);
      context.fill();
    }

    const shade = context.createLinearGradient(0, height * 0.55, 0, height);
    shade.addColorStop(0, "rgba(8,9,12,0)");
    shade.addColorStop(1, "rgba(8,9,12,.84)");
    context.fillStyle = shade;
    context.fillRect(0, 0, width, height);

    const words = scene.narrationText.trim().split(/\s+/);
    const activeWord = Math.min(words.length - 1, Math.floor(sceneProgress * words.length));
    const caption = words.join(" ");
    const captionFontSize = width * (aspectRatio === "9:16" ? 0.052 : 0.044);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = `${captionStyle === "Bold Pop" ? "800" : "600"} ${captionFontSize}px Inter, Arial, sans-serif`;
    const maxWidth = width * 0.82;
    const lines: string[][] = [];
    let line: string[] = [];
    caption.split(" ").forEach((word) => {
      const next = line.length ? `${line.join(" ")} ${word}` : word;
      if (context.measureText(next).width > maxWidth && line.length) { lines.push(line); line = [word]; }
      else line.push(word);
    });
    if (line.length) lines.push(line);
    const lineHeight = captionFontSize * 1.32;
    const captionY = height * (aspectRatio === "9:16" ? 0.78 : 0.81);
    lines.forEach((captionLine, index) => {
      const y = captionY + (index - (lines.length - 1) / 2) * lineHeight;
      const textLine = captionLine.join(" ");
      if (captionStyle !== "Minimal Subtitle") {
        context.lineWidth = captionFontSize * 0.18;
        context.lineJoin = "round";
        context.strokeStyle = "rgba(0,0,0,.88)";
        context.strokeText(textLine, width / 2, y, maxWidth);
      }
      if (captionStyle === "Minimal Subtitle") {
        context.fillStyle = "rgba(10,11,14,.68)";
        const textWidth = Math.min(context.measureText(textLine).width + 30, maxWidth);
        context.fillRect(width / 2 - textWidth / 2, y - lineHeight / 2, textWidth, lineHeight);
        context.fillStyle = "#fff";
        context.fillText(textLine, width / 2, y, maxWidth);
      } else if (captionStyle === "Karaoke Highlight") {
        let x = width / 2 - context.measureText(textLine).width / 2;
        const wordsBeforeLine = lines.slice(0, index).reduce((count, item) => count + item.length, 0);
        captionLine.forEach((word, wordIndex) => {
          context.fillStyle = wordsBeforeLine + wordIndex === activeWord ? "#d9ff72" : "#ffffff";
          context.strokeText(word, x + context.measureText(word).width / 2, y);
          context.fillText(word, x + context.measureText(word).width / 2, y);
          x += context.measureText(`${word} `).width;
        });
      } else {
        context.fillStyle = "#ffffff";
        context.fillText(textLine, width / 2, y, maxWidth);
      }
    });
    context.textAlign = "left";
    context.font = `600 ${width * 0.022}px Inter, Arial, sans-serif`;
    context.fillStyle = "rgba(255,255,255,.8)";
    context.fillText(title.slice(0, 40), width * 0.06, height * 0.07);
  }, [currentTime, scenes, dimensions.width, dimensions.height, captionStyle, aspectRatio, title, imageRevision]);

  useEffect(() => {
    if (!isPlaying) return;
    if (currentTime >= totalDuration) {
      setCurrentTime(0);
      setIsPlaying(false);
      return;
    }
    const timer = window.setInterval(() => setCurrentTime((time) => Math.min(totalDuration, time + 0.1)), 100);
    return () => window.clearInterval(timer);
  }, [isPlaying, totalDuration, currentTime]);

  const speakNarration = () => {
    if (!("speechSynthesis" in window)) {
      setPlayerError("Speech narration is not available in this browser.");
      return;
    }
    setPlayerError("");
    if (!muted && speechSynthesis.speaking) {
      speechSynthesis.cancel();
      setMuted(true);
      return;
    }
    speechSynthesis.cancel();
    const narration = new SpeechSynthesisUtterance(scenes.map((scene) => scene.narrationText).join(" "));
    narration.rate = settings.speechRate;
    narration.pitch = voiceTone === "Energetic" ? 1.12 : voiceTone === "Calm" ? 0.9 : 1;
    const voices = speechSynthesis.getVoices();
    const voice = voices.find((item) => item.voiceURI === settings.voiceURI)
      ?? voices.find((item) => item.lang.toLowerCase() === settings.voiceLanguage.toLowerCase());
    narration.voice = voice ?? null;
    narration.lang = settings.voiceLanguage || voice?.lang || navigator.language;
    narration.onend = () => setMuted(true);
    narration.onerror = () => setMuted(true);
    speechSynthesis.speak(narration);
    setMuted(false);
  };

  const toggleFullscreen = async () => {
    if (!wrapRef.current) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await wrapRef.current.requestFullscreen();
    } catch {
      setPlayerError("Full-screen preview isn't available in this browser.");
    }
  };

  const activeScene = scenes.find((_, index) => currentTime < scenes.slice(0, index + 1).reduce((sum, item) => sum + item.durationSeconds, 0)) ?? scenes[scenes.length - 1];
  const imagesReady = scenes.every((scene) => {
    const image = imagesRef.current.get(scene.imageUrl);
    return Boolean(image?.complete && image.naturalWidth > 0);
  });

  return (
    <section className="preview-section">
      <div className="section-heading"><div><span className="eyebrow">THE FIRST CUT</span><h2>Preview your video</h2></div><span className="preview-status"><span /> LIVE PREVIEW</span></div>
      <div className="preview-card">
        <div className="preview-canvas-wrap" ref={wrapRef}>
          <canvas className={`preview-canvas ratio-${aspectRatio.replace(":", "-")}`} ref={canvasRef} aria-label={`Video preview${activeScene ? `, scene ${activeScene.sceneNumber}` : ""}`} />
          <div className="canvas-overlay">
            <span className="canvas-scene-label">SCENE {String(activeScene?.sceneNumber ?? 1).padStart(2, "0")} / {String(scenes.length).padStart(2, "0")}</span>
            <button type="button" onClick={toggleFullscreen} aria-label="View full screen"><Maximize2 size={16} /></button>
          </div>
          <span className="video-watermark"><span className="watermark-symbol">p</span> promptreel</span>
        </div>
        <div className="player-controls">
          <button type="button" className="play-toggle" aria-label={isPlaying ? "Pause preview" : "Play preview"} onClick={() => { if (currentTime >= totalDuration) setCurrentTime(0); setIsPlaying(!isPlaying); }}><span>{isPlaying ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}</span>{isPlaying ? "Pause" : "Play"}</button>
          <div className="timeline">
            <div className="timeline-track">
              {scenes.map((scene, index) => <span className="timeline-marker" key={scene.sceneNumber} style={{ left: `${(scenes.slice(0, index).reduce((sum, item) => sum + item.durationSeconds, 0) / totalDuration) * 100}%` }} title={`Scene ${index + 1}`} />)}
              <input aria-label="Video timeline" type="range" min="0" max={totalDuration} step="0.1" value={currentTime} onChange={(event) => setCurrentTime(Number(event.target.value))} />
            </div>
            <div className="timeline-time"><span>{String(Math.floor(currentTime / 60)).padStart(2, "0")}:{String(Math.floor(currentTime % 60)).padStart(2, "0")}</span><span>{String(Math.floor(totalDuration / 60)).padStart(2, "0")}:{String(totalDuration % 60).padStart(2, "0")}</span></div>
          </div>
          <button type="button" className={`sound-toggle ${!muted ? "speaking" : ""}`} onClick={speakNarration} aria-label={muted ? "Play spoken narration" : "Stop spoken narration"}>{muted ? <VolumeX size={17} /> : <Volume2 size={17} />}</button>
        </div>
        <div className="preview-export-row"><div className="preview-caption"><span className="caption-swatch">Aa</span><span><strong>Captions on</strong><small>{captionStyle} · {aspectRatio}</small></span></div><VideoExporter canvasRef={canvasRef} durationSeconds={totalDuration} ready={imagesReady} onPlaybackStart={() => { setCurrentTime(0); setIsPlaying(true); }} onPlaybackEnd={() => setIsPlaying(false)} /></div>
        {playerError && <p className="export-error player-error" role="alert">{playerError}</p>}
        {activeScene && (activeScene.imageError || failedImagesRef.current.has(activeScene.imageUrl)) && <p className="export-error player-error" role="alert">{activeScene.imageError || "This scene image couldn't load. Regenerate its image and try again."}</p>}
        <p className="export-disclaimer">Your device’s voice plays through its speakers. Browser recording captures visuals and captions; speech audio is not embedded in exported video.</p>
      </div>
    </section>
  );
}
