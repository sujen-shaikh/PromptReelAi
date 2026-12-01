import { Eye, EyeOff, KeyRound, Pause, Play, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { AppSettings, Provider } from "../types";

const commonLanguages = [
  { code: "ar-SA", label: "Arabic · Saudi Arabia" },
  { code: "bn-BD", label: "Bengali · Bangladesh" },
  { code: "zh-CN", label: "Chinese · Simplified" },
  { code: "nl-NL", label: "Dutch · Netherlands" },
  { code: "en-AU", label: "English · Australia" },
  { code: "en-IN", label: "English · India" },
  { code: "en-GB", label: "English · United Kingdom" },
  { code: "en-US", label: "English · United States" },
  { code: "fr-FR", label: "French · France" },
  { code: "de-DE", label: "German · Germany" },
  { code: "hi-IN", label: "Hindi · India" },
  { code: "id-ID", label: "Indonesian · Indonesia" },
  { code: "it-IT", label: "Italian · Italy" },
  { code: "ja-JP", label: "Japanese · Japan" },
  { code: "ko-KR", label: "Korean · South Korea" },
  { code: "pt-BR", label: "Portuguese · Brazil" },
  { code: "ru-RU", label: "Russian · Russia" },
  { code: "es-MX", label: "Spanish · Mexico" },
  { code: "es-ES", label: "Spanish · Spain" },
  { code: "ta-IN", label: "Tamil · India" },
  { code: "te-IN", label: "Telugu · India" },
  { code: "tr-TR", label: "Turkish · Turkey" },
  { code: "ur-PK", label: "Urdu · Pakistan" },
];

export default function SettingsModal({ settings, onSave, onClose }: { settings: AppSettings; onSave: (value: AppSettings) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(settings);
  const [showKey, setShowKey] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [testingVoice, setTestingVoice] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState("");

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const refreshVoices = () => setVoices(window.speechSynthesis.getVoices());
    refreshVoices();
    window.speechSynthesis.addEventListener("voiceschanged", refreshVoices);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", refreshVoices);
  }, []);

  const languageOptions = useMemo(() => {
    const options = new Map(commonLanguages.map((language) => [language.code.toLowerCase(), language]));
    voices.forEach((voice) => {
      const code = voice.lang.trim();
      if (code && !options.has(code.toLowerCase())) options.set(code.toLowerCase(), { code, label: `${code} · device voice` });
    });
    return [...options.values()].sort((a, b) => a.label.localeCompare(b.label));
  }, [voices]);

  const availableVoices = useMemo(
    () => draft.voiceLanguage
      ? voices.filter((voice) => voice.lang.toLowerCase() === draft.voiceLanguage.toLowerCase())
      : voices,
    [draft.voiceLanguage, voices],
  );

  const previewVoice = () => {
    if (!("speechSynthesis" in window)) {
      setVoiceMessage("Speech preview is not supported in this browser.");
      return;
    }
    if (testingVoice) {
      window.speechSynthesis.cancel();
      setTestingVoice(false);
      return;
    }
    const voice = availableVoices.find((item) => item.voiceURI === draft.voiceURI);
    const utterance = new SpeechSynthesisUtterance("Hello! This is a preview of your selected narration voice.");
    utterance.rate = draft.speechRate;
    utterance.lang = draft.voiceLanguage || voice?.lang || navigator.language;
    utterance.voice = voice ?? null;
    utterance.onstart = () => { setVoiceMessage(""); setTestingVoice(true); };
    utterance.onend = () => setTestingVoice(false);
    utterance.onerror = () => { setTestingVoice(false); setVoiceMessage("This voice could not be played. Try another device voice."); };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-heading">
        <div className="modal-heading"><div className="modal-icon"><KeyRound size={19} /></div><button className="icon-button" onClick={onClose} aria-label="Close settings"><X size={19} /></button></div>
        <h2 id="settings-heading">Your creative setup</h2>
        <p>Start in free demo mode, or bring a key from a provider you already use. Keys stay in this browser.</p>
        <label className="modal-label" htmlFor="provider-select">SCRIPT GENERATION</label>
        <select id="provider-select" className="modal-input" value={draft.provider} onChange={(event) => setDraft({ ...draft, provider: event.target.value as Provider })}>
          <option value="demo">Demo mode — no key needed</option>
          <option value="gemini">Google Gemini API</option>
          <option value="groq">Groq API</option>
          <option value="openrouter">OpenRouter API</option>
        </select>
        <div className="privacy-note">Demo mode uses template narration. AI mode writes a prompt-specific storyboard. Scene art is searched from Openverse CC0-licensed images; exports animate still images rather than generating full-motion video clips.</div>
        {draft.provider !== "demo" && <>
          <label className="modal-label" htmlFor="api-key">API KEY</label>
          <div className="key-input-wrap"><input id="api-key" className="modal-input" type={showKey ? "text" : "password"} autoComplete="off" value={draft.apiKey} onChange={(event) => setDraft({ ...draft, apiKey: event.target.value })} placeholder="Paste your API key" /><button type="button" className="key-toggle" onClick={() => setShowKey(!showKey)} aria-label={showKey ? "Hide API key" : "Show API key"}>{showKey ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>
          <div className="privacy-note">Your key is stored only in local browser storage and sent directly to your selected provider. Never share this browser profile.</div>
        </>}
        <label className="modal-label" htmlFor="language-select">NARRATION LANGUAGE</label>
        <select id="language-select" className="modal-input" value={draft.voiceLanguage} onChange={(event) => setDraft({ ...draft, voiceLanguage: event.target.value, voiceURI: "" })}>
          <option value="">Automatic · device default</option>
          {languageOptions.map((language) => <option key={language.code} value={language.code}>{language.label}</option>)}
        </select>
        <label className="modal-label" htmlFor="voice-select">DEVICE VOICE <span>{availableVoices.length} available</span></label>
        <select id="voice-select" className="modal-input" value={draft.voiceURI} onChange={(event) => setDraft({ ...draft, voiceURI: event.target.value })}>
          <option value="">{draft.voiceLanguage ? `Default voice · ${draft.voiceLanguage}` : "Default device voice"}</option>
          {availableVoices.map((voice) => <option key={voice.voiceURI} value={voice.voiceURI}>{voice.name} · {voice.lang}</option>)}
        </select>
        <div className="voice-help">
          {draft.voiceLanguage && availableVoices.length === 0
            ? "No installed voices match this language. Your browser may use its default voice."
            : "Voice and language choices depend on voices installed by your browser or operating system."}
        </div>
        <div className="privacy-note">AI script mode writes narration in the selected language. Free demo scripts stay in English.</div>
        <button className="voice-preview-button" type="button" onClick={previewVoice}>
          {testingVoice ? <Pause size={15} /> : <Play size={15} />}
          {testingVoice ? "Stop voice preview" : "Preview selected voice"}
        </button>
        {voiceMessage && <div className="privacy-note" role="status">{voiceMessage}</div>}
        <label className="modal-label" htmlFor="speech-rate">SPEAKING SPEED <span>{draft.speechRate.toFixed(1)}×</span></label>
        <input id="speech-rate" className="rate-slider" type="range" min="0.7" max="1.3" step="0.1" value={draft.speechRate} onChange={(event) => setDraft({ ...draft, speechRate: Number(event.target.value) })} />
        <button className="save-settings" onClick={() => onSave(draft)}>Save preferences</button>
      </section>
    </div>
  );
}
