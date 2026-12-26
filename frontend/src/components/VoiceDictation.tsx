import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";

// Web Speech is not included in every browser's TypeScript DOM declarations.
type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<RecognitionResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

const errors: Record<string, string> = {
  "not-allowed": "Microphone permission was denied. Allow microphone access in your browser settings.",
  "service-not-allowed": "Your browser's speech service is unavailable.",
  "audio-capture": "No microphone was detected. Connect a microphone and try again.",
  "no-speech": "No speech detected. Try speaking again.",
  network: "The speech service could not connect. Check your internet connection.",
  "language-not-supported": "This language is not supported by your speech service.",
};

export default function VoiceDictation({
  disabled = false,
  onTranscript,
}: {
  disabled?: boolean;
  onTranscript: (text: string) => void;
}) {
  const speechWindow = typeof window === "undefined" ? undefined : window as SpeechWindow;
  const Constructor = speechWindow?.SpeechRecognition ?? speechWindow?.webkitSpeechRecognition;
  const [language, setLanguage] = useState("en-IN");
  const [status, setStatus] = useState<"idle" | "listening" | "stopping">("idle");
  const [draft, setDraft] = useState("");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");
  const session = useRef<Recognition | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function clearTimer() {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }

  function abortSession() {
    const recognition = session.current;
    session.current = null;
    clearTimer();
    if (recognition) {
      recognition.onresult = recognition.onerror = recognition.onend = null;
      try { recognition.abort(); } catch { /* already stopped */ }
    }
  }

  useEffect(() => () => {
    abortSession();
  }, []);

  useEffect(() => {
    if (disabled && session.current) {
      abortSession();
      setStatus("idle");
      setInterim("");
    }
  }, [disabled]);

  function stop() {
    const recognition = session.current;
    if (!recognition) return;
    clearTimer();
    setStatus("stopping");
    // Allow final results to arrive, but don't leave a broken service running.
    timer.current = setTimeout(() => {
      abortSession();
      setStatus("idle");
      setInterim("");
    }, 5000);
    try { recognition.stop(); } catch {
      abortSession();
      setStatus("idle");
      setInterim("");
    }
  }

  function begin() {
    if (!Constructor || disabled || session.current || draft) return;
    setError("");
    if (!speechWindow?.isSecureContext) {
      setError("Microphone access needs HTTPS or localhost.");
      return;
    }
    try {
      const recognition = new Constructor();
      session.current = recognition;
      recognition.lang = language;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      let hadFinal = false;
      recognition.onresult = ({ results }) => {
        if (session.current !== recognition) return;
        const final: string[] = [];
        const partial: string[] = [];
        for (const result of Array.from(results)) {
          (result.isFinal ? final : partial).push(result[0].transcript);
        }
        const transcript = final.join(" ").trim().slice(0, 5000);
        hadFinal = !!transcript;
        setDraft(transcript);
        setInterim(partial.join(" ").trim().slice(0, 5000));
      };
      recognition.onerror = ({ error: reason }) => {
        if (session.current !== recognition) return;
        abortSession();
        setStatus("idle");
        setInterim("");
        setError(errors[reason] ?? "Speech recognition stopped. Please try again.");
      };
      recognition.onend = () => {
        if (session.current !== recognition) return;
        session.current = null;
        clearTimer();
        setStatus("idle");
        setInterim("");
        if (!hadFinal) setError("No speech was transcribed. Try speaking again.");
      };
      setStatus("listening");
      recognition.start();
      if (session.current === recognition) timer.current = setTimeout(stop, 120000);
    } catch {
      abortSession();
      setStatus("idle");
      setError("Could not start the microphone. Check browser permissions and try again.");
    }
  }

  function discard() {
    abortSession();
    setStatus("idle");
    setDraft("");
    setInterim("");
    setError("");
  }

  return (
    <div className="voice-control form-stack">
      <div className="audio-controls">
        <label>
          <span>Voice language</span>
          <select
            className="audio-select"
            value={language}
            disabled={disabled || status !== "idle" || !Constructor}
            onChange={event => setLanguage(event.target.value)}
          >
            <option value="en-IN">English (India)</option>
            <option value="hi-IN">Hindi (India)</option>
          </select>
        </label>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={status === "stopping" || (status === "idle" && (disabled || !Constructor || !!draft))}
          onClick={status === "listening" ? stop : begin}
        >
          {status === "listening" ? <><Square size={15}/> Stop listening</> : status === "stopping" ? "Finishing…" : <><Mic size={16}/> Speak</>}
        </button>
        {(status !== "idle" || draft) && (
          <button type="button" onClick={discard} className="btn btn-ghost">Discard</button>
        )}
      </div>
      {!Constructor ? (
        <p>Voice typing is unavailable in this browser. Try Chrome or type your text instead.</p>
      ) : (
        <p className="hint">Your browser may send audio to its speech service. Avoid private customer details.</p>
      )}
      {status !== "idle" && <p role="status">{status === "listening" ? "Listening… Speak clearly." : "Finishing transcription…"}</p>}
      {(draft || interim) && (
        <div className="form-stack">
          <p className="body-copy">
            {draft}{draft && interim ? " " : ""}<span className="muted">{interim}</span>
          </p>
          {status === "idle" && draft && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => { onTranscript(draft); discard(); }}
              className="btn btn-secondary"
            >
              Insert transcript
            </button>
          )}
        </div>
      )}
      {error && <p role="alert" className="audio-error">{error}</p>}
    </div>
  );
}
