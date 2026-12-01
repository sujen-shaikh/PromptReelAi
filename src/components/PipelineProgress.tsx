import { Check, Image, MessageSquareText } from "lucide-react";

const stages = [
  { title: "Writing your story", detail: "Building five scenes around your brief", icon: MessageSquareText },
  { title: "Finding free scene art", detail: "Searching CC0-licensed images", icon: Image },
];

export default function PipelineProgress({ stage }: { stage: number }) {
  return (
    <section className="pipeline-card" aria-live="polite">
      <div className="pipeline-heading"><div><span className="eyebrow">THE CREATIVE PROCESS</span><h2>Building your storyboard<span className="loading-dots">...</span></h2></div></div>
      <div className="pipeline-track"><span /></div>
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
      <p className="pipeline-note">Demo narration uses a template. Scene images come from Openverse CC0 searches.</p>
    </section>
  );
}
