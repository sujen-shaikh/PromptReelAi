import { ArrowUpRight, ChevronDown, Sparkles } from "lucide-react";
import type { AspectRatio, CaptionStyle, VisualStyle, VoiceTone } from "../types";

interface Props {
  prompt: string;
  setPrompt: (value: string) => void;
  aspectRatio: AspectRatio;
  setAspectRatio: (value: AspectRatio) => void;
  visualStyle: VisualStyle;
  setVisualStyle: (value: VisualStyle) => void;
  voiceTone: VoiceTone;
  setVoiceTone: (value: VoiceTone) => void;
  captionStyle: CaptionStyle;
  setCaptionStyle: (value: CaptionStyle) => void;
  onGenerate: () => void;
  busy: boolean;
}

const examples = ["5 mind-blowing space facts", "A morning routine that actually sticks", "The history of coffee in 30 seconds"];

function SelectField<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: T[]; onChange: (value: T) => void }) {
  return (
    <label className="select-field">
      <span>{label}</span>
      <span className="select-wrap">
        <select value={value} onChange={(event) => onChange(event.target.value as T)}>
          {options.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
        <ChevronDown size={14} aria-hidden="true" />
      </span>
    </label>
  );
}

export default function PromptForm(props: Props) {
  return (
    <section className="prompt-card">
      <div className="prompt-card-top">
        <div className="eyebrow"><span className="live-dot" /> YOUR NEXT BIG IDEA</div>
        <span className="free-chip"><Sparkles size={12} /> free to create</span>
      </div>
      <label className="sr-only" htmlFor="video-prompt">Describe the video you want to make</label>
      <textarea
        id="video-prompt"
        value={props.prompt}
        onChange={(event) => props.setPrompt(event.target.value)}
        placeholder="A tiny idea can become a big story. What should your video be about?"
        maxLength={500}
        rows={3}
      />
      <div className="prompt-meta"><span>Be specific. Make it yours.</span><span>{props.prompt.length}/500</span></div>
      <div className="example-row">
        <span className="example-label">TRY</span>
        {examples.map((example) => (
          <button className="example-pill" key={example} type="button" onClick={() => props.setPrompt(example)}>{example}</button>
        ))}
      </div>
      <div className="form-divider" />
      <div className="prompt-controls">
        <SelectField label="FORMAT" value={props.aspectRatio} options={["9:16", "16:9", "1:1"]} onChange={props.setAspectRatio} />
        <SelectField label="VISUAL VIBE" value={props.visualStyle} options={["Cinematic", "Anime", "3D Render", "Minimalist", "Cyberpunk"]} onChange={props.setVisualStyle} />
        <SelectField label="VOICE TONE" value={props.voiceTone} options={["Warm", "Confident", "Calm", "Energetic"]} onChange={props.setVoiceTone} />
        <SelectField label="CAPTIONS" value={props.captionStyle} options={["Bold Pop", "Minimal Subtitle", "Karaoke Highlight"]} onChange={props.setCaptionStyle} />
        <button className="generate-button" type="button" disabled={props.busy || !props.prompt.trim()} onClick={props.onGenerate}>
          {props.busy ? <><span className="button-spinner" /> Creating…</> : <>Make my video <ArrowUpRight size={17} /></>}
        </button>
      </div>
    </section>
  );
}
