
import {
    useEffect,
    useRef,
    useState,
  } from "react";
  
  import { apiFetch } from "@/lib/api";
  
  type Props = {
    onTranscript: (text: string) => void;
    disabled: boolean;
  };
  
  export default function AudioRecorder({
    onTranscript,
    disabled,
  }: Props) {
    const [recording, setRecording] = useState(false);
    const [loading, setLoading] = useState(false);
    const [language, setLanguage] = useState("auto");
    const [error, setError] = useState("");
  
    const recorder =
      useRef<MediaRecorder | null>(null);
  
    const stream =
      useRef<MediaStream | null>(null);
  
    const timer =
      useRef<number | undefined>(undefined);
  
    function stop() {
      if (
        recorder.current?.state === "recording"
      ) {
        recorder.current.stop();
      }
  
      if (timer.current !== undefined) {
        window.clearTimeout(timer.current);
      }
    }
  
    useEffect(() => {
      return () => {
        if (recorder.current) {
          recorder.current.onstop = null;
  
          if (
            recorder.current.state === "recording"
          ) {
            recorder.current.stop();
          }
        }
  
        stream.current
          ?.getTracks()
          .forEach((track) => track.stop());
  
        if (timer.current !== undefined) {
          window.clearTimeout(timer.current);
        }
      };
    }, []);
  
    async function start() {
      if (recording || loading || disabled) return;
  
      setError("");
  
      try {
        if (
          !navigator.mediaDevices?.getUserMedia ||
          !window.MediaRecorder
        ) {
          throw new Error(
            "Audio recording is not supported."
          );
        }
  
        const mediaStream =
          await navigator.mediaDevices.getUserMedia({
            audio: true,
          });
  
        stream.current = mediaStream;
  
        const mediaRecorder =
          new MediaRecorder(mediaStream);
  
        recorder.current = mediaRecorder;
  
        const chunks: BlobPart[] = [];
  
        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            chunks.push(event.data);
          }
        };
  
        mediaRecorder.onstop = async () => {
          mediaStream
            .getTracks()
            .forEach((track) => track.stop());
  
          setRecording(false);
          setLoading(true);
  
          try {
            const mimeType = (
              mediaRecorder.mimeType || "audio/webm"
            ).split(";")[0];
  
            const blob = new Blob(chunks, {
              type: mimeType,
            });
  
            if (blob.size === 0) {
              throw new Error("No audio recorded.");
            }
  
            if (blob.size > 10 * 1024 * 1024) {
              throw new Error(
                "Recording is too large."
              );
            }
  
            const audioBase64 =
              await new Promise<string>(
                (resolve, reject) => {
                  const reader = new FileReader();
  
                  reader.onerror = () =>
                    reject(
                      new Error(
                        "Unable to read audio."
                      )
                    );
  
                  reader.onload = () => {
                    resolve(
                      String(reader.result)
                        .split(",")[1]
                    );
                  };
  
                  reader.readAsDataURL(blob);
                }
              );
  
            const response = await apiFetch(
              "/api/ai/transcribe",
              {
                method: "POST",
  
                headers: {
                  "Content-Type": "application/json",
                },
  
                body: JSON.stringify({
                  audioBase64,
                  mimeType,
                  language,
                }),
              }
            );
  
            const data = await response
              .json()
              .catch(() => null);
  
            if (!response.ok) {
              throw new Error(
                data?.error ||
                "Transcription failed."
              );
            }
  
            if (
              typeof data?.text !== "string" ||
              !data.text.trim()
            ) {
              throw new Error(
                "No speech could be transcribed."
              );
            }
  
            onTranscript(data.text.trim());
  
          } catch (error) {
            setError(
              error instanceof Error
                ? error.message
                : "Transcription failed."
            );
          } finally {
            setLoading(false);
          }
        };
  
        mediaRecorder.start();
        setRecording(true);
  
        timer.current = window.setTimeout(
          stop,
          120000
        );
  
      } catch (error) {
        stream.current
          ?.getTracks()
          .forEach((track) => track.stop());
  
        setError(
          error instanceof Error
            ? error.message
            : "Microphone unavailable."
        );
  
        setRecording(false);
      }
    }
  
    return (
      <div className="space-y-2">
  
        <div className="flex flex-wrap items-center gap-2">
  
          <select
            aria-label="Voice language"
  
            value={language}
            disabled={disabled || recording || loading}
  
            onChange={(event) =>
              setLanguage(event.target.value)
            }
  
            className="rounded-lg border border-(--border) bg-(--surface) px-3 py-2 text-xs outline-none"
          >
  
            <option value="auto">
              Hindi / English
            </option>
  
            <option value="hi">
              Hindi
            </option>
  
            <option value="en">
              English
            </option>
  
          </select>
  
          <button
            type="button"
  
            disabled={
              (!recording && disabled) ||
              loading
            }
  
            onClick={() => {
              if (recording) {
                stop();
              } else {
                void start();
              }
            }}
  
            className={`flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition disabled:opacity-40 ${
              recording
                ? "border-red-500 text-red-500"
                : "border-(--border) bg-(--surface) text-(--foreground)"
            }`}
          >
  
            {recording ? (
  
              <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
  
            ) : loading ? (
  
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-(--border) border-t-(--accent)" />
  
            ) : (
  
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect
                  x="9"
                  y="2"
                  width="6"
                  height="12"
                  rx="3"
                />
                <path d="M5 10a7 7 0 0 0 14 0" />
                <path d="M12 17v5" />
                <path d="M8 22h8" />
              </svg>
  
            )}
  
            {loading
              ? "Transcribing..."
              : recording
                ? "Stop recording"
                : "Record question"}
  
          </button>
  
        </div>
  
        {error && (
  
          <p
            role="alert"
            className="rounded-md bg-red-50 p-2 text-xs text-red-700"
          >
            {error}
          </p>
  
        )}
  
      </div>
    );
  }
  