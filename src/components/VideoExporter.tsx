import { Download, Film, LoaderCircle } from "lucide-react";
import { useState, type RefObject } from "react";

const chooseMimeType = () => {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = ["video/webm;codecs=vp8", "video/webm", "video/webm;codecs=vp9", "video/mp4;codecs=h264", "video/mp4"];
  return candidates.find((mime) => MediaRecorder.isTypeSupported(mime)) ?? "";
};

export default function VideoExporter({ canvasRef, durationSeconds, ready, onPlaybackStart, onPlaybackEnd }: { canvasRef: RefObject<HTMLCanvasElement | null>; durationSeconds: number; ready: boolean; onPlaybackStart: () => void; onPlaybackEnd: () => void }) {
  const [progress, setProgress] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  const exportVideo = () => {
    setError("");
    const canvas = canvasRef.current;
    if (!canvas || typeof canvas.captureStream !== "function" || typeof MediaRecorder === "undefined") {
      setError("Video export isn't supported in this browser. Try the latest Chrome, Edge, or desktop Safari.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = canvas.captureStream(30);
    } catch {
      setError("The canvas couldn't be recorded. Reload the preview and try again.");
      return;
    }
    const mimeType = chooseMimeType();
    if (!mimeType) {
      stream.getTracks().forEach((track) => track.stop());
      setError("This browser doesn't support MP4 or WebM recording.");
      return;
    }
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType });
    } catch {
      stream.getTracks().forEach((track) => track.stop());
      setError("This browser couldn't start video recording. Try another supported browser.");
      return;
    }
    const chunks: BlobPart[] = [];
    let updateProgress = 0;
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    recorder.onerror = () => {
      window.clearInterval(updateProgress);
      setError("Recording stopped unexpectedly. Please try exporting again.");
      setExporting(false);
      onPlaybackEnd();
      stream.getTracks().forEach((track) => track.stop());
    };
    recorder.onstop = () => {
      const extension = mimeType.startsWith("video/mp4") ? "mp4" : "webm";
      const blob = new Blob(chunks, { type: mimeType });
      if (!blob.size) setError("The recording was empty. Play the preview once, then try again.");
      else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `promptreel-${new Date().toISOString().slice(0, 10)}.${extension}`;
        link.style.display = "none";
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      setExporting(false);
      setProgress(0);
      onPlaybackEnd();
      stream.getTracks().forEach((track) => track.stop());
    };
    setExporting(true);
    setProgress(0);
    try {
      recorder.start(250);
      onPlaybackStart();
    } catch {
      setError("This browser couldn't start video recording. Try another supported browser.");
      setExporting(false);
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    const started = Date.now();
    updateProgress = window.setInterval(() => {
      const next = Math.min(100, ((Date.now() - started) / (durationSeconds * 1000)) * 100);
      setProgress(next);
      if (next >= 100) {
        window.clearInterval(updateProgress);
        if (recorder.state !== "inactive") recorder.stop();
      }
    }, 100);
  };

  return (
    <div className="export-area">
      <button className="export-button" type="button" disabled={exporting || !ready} onClick={exportVideo}>
        {exporting ? <><LoaderCircle className="spin" size={17} /> Rendering {Math.round(progress)}%</> : <><Download size={17} /> Export video <Film size={15} /></>}
      </button>
      {exporting && <div className="export-progress"><span style={{ width: `${progress}%` }} /></div>}
      <small>{exporting ? "Rendering on this device. Keep this tab open." : ready ? "MP4 if available, otherwise WebM" : "Waiting for all scene images to load"}</small>
      {error && <span className="export-error" role="alert">{error}</span>}
    </div>
  );
}
