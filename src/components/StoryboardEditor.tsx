import { ArrowDown, ArrowUp, ImagePlus, MessageSquareText, Sparkles } from "lucide-react";
import { useState } from "react";
import type { Scene } from "../types";

export default function StoryboardEditor({ scenes, onChange, onRegenerateImage }: { scenes: Scene[]; onChange: (scenes: Scene[]) => void; onRegenerateImage: (scene: Scene) => void }) {
  const [imageStates, setImageStates] = useState<Record<string, "ready" | "error">>({});
  const update = (index: number, patch: Partial<Scene>) => onChange(scenes.map((scene, i) => i === index ? { ...scene, ...patch } : scene));
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= scenes.length) return;
    const next = [...scenes];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next.map((scene, i) => ({ ...scene, sceneNumber: i + 1 })));
  };

  return (
    <section className="storyboard-section">
      <div className="section-heading">
        <div><span className="eyebrow">YOUR STORY, FRAME BY FRAME</span><h2>Storyboard <span className="count-badge">{scenes.length} scenes</span></h2></div>
        <span className="edit-hint"><Sparkles size={14} /> Make it yours</span>
      </div>
      <div className="scene-list">
        {scenes.map((scene, index) => {
          const imageStatus = scene.imageError ? "error" : imageStates[scene.imageUrl];
          return (
          <article className="scene-card" key={`${scene.sceneNumber}-${index}`}>
            <div className="scene-art">
              {scene.imageUrl && <img
                key={scene.imageUrl}
                src={scene.imageUrl}
                alt=""
                className={imageStatus === "error" ? "scene-image-failed" : ""}
                onLoad={() => setImageStates((states) => ({ ...states, [scene.imageUrl]: "ready" }))}
                onError={(event) => {
                  if (scene.imageFallbackUrl && event.currentTarget.src !== scene.imageFallbackUrl) {
                    event.currentTarget.src = scene.imageFallbackUrl;
                    return;
                  }
                  setImageStates((states) => ({ ...states, [scene.imageUrl]: "error" }));
                }}
              />}
              {imageStatus !== "ready" && <span className="scene-image-status">{imageStatus === "error" ? scene.imageError || "Image unavailable · try again" : "Searching for scene image…"}</span>}
              <span className="scene-number">{String(index + 1).padStart(2, "0")}</span>
              <div className="scene-art-actions">
                <button className="scene-icon-button" type="button" aria-label={`Regenerate scene ${index + 1} image`} onClick={() => onRegenerateImage(scene)}><ImagePlus size={15} /></button>
                <span className="motion-tag">{scene.cameraMotion.replace("-", " ")}</span>
              </div>
            </div>
            <div className="scene-copy">
              {scene.imageCredit && <a className="scene-source-link" href={scene.imageCredit.sourceUrl} target="_blank" rel="noopener noreferrer" title={`${scene.imageCredit.title}${scene.imageCredit.creator ? ` by ${scene.imageCredit.creator}` : ""} · CC0`}>Image source: {scene.imageCredit.title || "CC0 image"} · CC0 ↗</a>}
              <label className="scene-field-label" htmlFor={`scene-visual-${index}`}>VISUAL PROMPT</label>
              <textarea id={`scene-visual-${index}`} className="scene-visual-prompt" aria-label={`Scene ${index + 1} visual prompt`} value={scene.imagePrompt} maxLength={1000} rows={2} onChange={(event) => update(index, { imagePrompt: event.target.value })} />
              <div className="scene-copy-heading"><span><MessageSquareText size={13} /> NARRATION</span><span className="scene-time">{scene.durationSeconds}s</span></div>
              <textarea aria-label={`Scene ${index + 1} narration`} value={scene.narrationText} maxLength={300} rows={3} onChange={(event) => update(index, { narrationText: event.target.value })} />
              <div className="scene-card-footer">
                <label className="duration-control">Duration <input type="range" min="3" max="12" value={scene.durationSeconds} onChange={(event) => update(index, { durationSeconds: Number(event.target.value) })} /></label>
                <div className="reorder-buttons">
                  <button type="button" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move scene ${index + 1} up`}><ArrowUp size={14} /></button>
                  <button type="button" disabled={index === scenes.length - 1} onClick={() => move(index, 1)} aria-label={`Move scene ${index + 1} down`}><ArrowDown size={14} /></button>
                </div>
              </div>
            </div>
          </article>
          );
        })}
      </div>
    </section>
  );
}
