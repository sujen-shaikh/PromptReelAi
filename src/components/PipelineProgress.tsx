import { Check, Image, MessageSquareText, Sparkles, WandSparkles } from "lucide-react";

const stages = [
  { title: "Writing your story", detail: "Script & scene breakdown", icon: MessageSquareText },
  { title: "Dreaming up visuals", detail: "Creating cinematic scenes", icon: Image },
  { title: "Finding your voice", detail: "Getting the narration ready", icon: Sparkles },
  { title: "Putting it together", detail: "Motion, captions & preview", icon: WandSparkles },
];

export default function PipelineProgress({ stage }: { stage: number }) {
  return (
    <section className="pipeline-card" aria-live="polite">
      <div className="pipeline-heading"><div><span className="eyebrow">THE CREATIVE PROCESS</span><h2>Making a little magic<span className="loading-dots">...</span></h2></div><span className="pipeline-counter">{Math.max(1, stage + 1)} <span>/ 4</span></span></div>
      <div className="pipeline-track"><span style={{ width: `${Math.min(100, ((stage + 1) / 4) * 100)}%` }} /></div>
      <div className="pipeline-steps">
        {stages.map((item, index) => {
          const Icon = item.icon;
          const completed = index < stage;
          const active = index === stage;
          return (
            <div className={`pipeline-step ${active ? "active" : ""} ${completed ? "completed" : ""}`} key={item.title}>
              <span className="step-icon">{completed ? <Check size={17} /> : <Icon size={17} />}</span>
              <span><strong>{item.title}</strong><small>{item.detail}</small></span>
            </div>
          );
        })}
      </div>
      <p className="pipeline-note">Still free. Still in your browser. This usually takes a few seconds.</p>
    </section>
  );
}
