import { useEffect, useRef, useState } from "react";

import {
  Mic,
  MicOff,
  AudioLines,
  Globe,
  CircleAlert,
} from "lucide-react";

type SpeechResult = {
  isFinal: boolean;
  0: {
    transcript: string;
  };
};

type SpeechEvent = {
  resultIndex: number;
  results: ArrayLike<SpeechResult>;
};

type SpeechRecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;

  onstart: (() => void) | null;
  onend: (() => void) | null;

  onresult: ((event: SpeechEvent) => void) | null;

  onerror: ((event: {
    error: string;
  }) => void) | null;

  start: () => void;
  stop: () => void;
  abort: () => void;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
};

type Props = {
  onTranscript: (text: string) => void;
  disabled?: boolean;
};

export default function VoiceInput({
  onTranscript,
  disabled = false,
}: Props) {
  const [listening, setListening] = useState(false);
  const [language, setLanguage] = useState("en-IN");
  const [interimText, setInterimText] = useState("");
  const [error, setError] = useState("");

  const recognitionRef =
    useRef<SpeechRecognitionInstance | null>(null);

  const callbackRef = useRef(onTranscript);

  useEffect(() => {
    callbackRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    return () => {
      const recognition = recognitionRef.current;

      if (recognition) {
        recognition.onresult = null;
        recognition.onend = null;
        recognition.onerror = null;
        recognition.onstart = null;
        recognition.abort();
      }
    };
  }, []);

  function startListening() {
    if (disabled || recognitionRef.current) return;

    setError("");
    setInterimText("");

    const browser = window as SpeechWindow;

    const SpeechRecognition =
      browser.SpeechRecognition ||
      browser.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError(
        "Voice input is not supported in this browser. Try Google Chrome."
      );
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = language;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => {
      setListening(true);
    };

    recognition.onresult = (event) => {
      let finalText = "";
      let temporaryText = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        const result = event.results[i];
        const transcript = result[0].transcript;

        if (result.isFinal) {
          finalText += transcript + " ";
        } else {
          temporaryText += transcript;
        }
      }

      if (finalText.trim()) {
        callbackRef.current(finalText.trim());
      }

      setInterimText(temporaryText);
    };

    recognition.onerror = (event) => {
      const messages: Record<string, string> = {
        "not-allowed":
          "Please allow microphone permission.",
        "no-speech":
          "No speech detected. Please try again.",
        "audio-capture":
          "No microphone was found.",
        network:
          "Speech recognition network error.",
        "service-not-allowed":
          "Speech recognition service is unavailable.",
      };

      if (event.error !== "aborted") {
        setError(
          messages[event.error] ||
            "Voice recognition failed. Please try again."
        );
      }

      setListening(false);
      setInterimText("");
    };

    recognition.onend = () => {
      setListening(false);
      setInterimText("");
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setListening(false);
      setError("Unable to start voice recognition.");
    }
  }

  function stopListening() {
    recognitionRef.current?.stop();
  }

  return (
    <div className="space-y-2">

      <div className="flex flex-wrap items-center gap-2">

        {/* LANGUAGE SELECTION */}

        <div className="flex items-center gap-2 rounded-full border border-(--border) bg-(--surface) px-3 py-2">

          <Globe
            size={15}
            className="text-(--accent)"
          />

          <select
            aria-label="Speech language"
            value={language}
            disabled={listening || disabled}
            onChange={(e) =>
              setLanguage(e.target.value)
            }
            className="bg-transparent text-xs font-medium text-(--foreground) outline-none"
          >
            <option value="en-IN">
              English / Hinglish
            </option>

            <option value="hi-IN">
              Hindi
            </option>
          </select>

        </div>

        {/* MICROPHONE BUTTON */}

        <button
          type="button"
          disabled={disabled && !listening}
          onClick={
            listening
              ? stopListening
              : startListening
          }
          className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition disabled:opacity-40 ${
            listening
              ? "bg-red-600 text-white"
              : "border border-(--border) bg-(--surface) text-(--foreground) hover:bg-(--subtle)"
          }`}
        >

          {listening ? (
            <>
              <MicOff size={16} />
              Stop recording
            </>
          ) : (
            <>
              <Mic size={17} />
              Ask with voice
            </>
          )}

        </button>

        {listening && (
          <span className="flex items-center gap-2 text-xs font-medium text-red-600">

            <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />

            <AudioLines
              size={18}
              className="animate-pulse"
            />

            Listening...

          </span>
        )}

      </div>

      {/* LIVE TRANSCRIPTION */}

      {interimText && (
        <div
          aria-live="polite"
          className="rounded-xl border border-green-200 bg-green-50 p-3"
        >
          <p className="mb-1 text-xs font-semibold text-green-700">
            Live transcription
          </p>

          <p className="text-sm italic text-gray-600">
            {interimText}
          </p>
        </div>
      )}

      {/* ERROR MESSAGE */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700"
        >
          <CircleAlert
            size={15}
            className="shrink-0"
          />

          {error}
        </div>
      )}

      <p className="text-[11px] text-gray-500">
        Browser-powered voice input. Avoid speaking
        confidential information.
      </p>

    </div>
  );
}
