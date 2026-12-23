import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
export default function AudioRecorder({ onTranscript, disabled }: {
    onTranscript: (s: string) => void;
    disabled: boolean;
}) {
    const [recording, setRecording] = useState(false), [loading, setLoading] = useState(false), [language, setLanguage] = useState("auto"), [error, setError] = useState("");
    const recorder = useRef<MediaRecorder | null>(null), stream = useRef<MediaStream | null>(null), timer = useRef<number | undefined>(undefined);
    const stop = () => { if (recorder.current?.state === "recording")
        recorder.current.stop(); if (timer.current !== undefined)
        window.clearTimeout(timer.current); };
    useEffect(() => () => { if (recorder.current) {
        recorder.current.onstop = null;
        if (recorder.current.state === "recording")
            recorder.current.stop();
    } stream.current?.getTracks().forEach(t => t.stop()); if (timer.current !== undefined)
        window.clearTimeout(timer.current); }, []);
    async function start() {
        setError("");
        try {
            if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
                throw Error("Audio recording is not supported by this browser.");
            const s = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.current = s;
            const r = new MediaRecorder(s);
            recorder.current = r;
            const chunks: BlobPart[] = [];
            r.ondataavailable = e => { if (e.data.size)
                chunks.push(e.data); };
            r.onstop = async () => {
                s.getTracks().forEach(t => t.stop());
                setRecording(false);
                setLoading(true);
                try {
                    const mime = (r.mimeType || "audio/webm").split(";")[0];
                    const blob = new Blob(chunks, { type: mime });
                    if (blob.size > 10 * 1024 * 1024)
                        throw Error("Recording is too large.");
                    const audioBase64 = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onerror = reject; reader.onload = () => resolve(String(reader.result).split(",")[1]); reader.readAsDataURL(blob); });
                    const res = await apiFetch("/api/ai/transcribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ audioBase64, mimeType: mime, language }) });
                    const data = await res.json();
                    if (!res.ok)
                        throw Error(data.error || "Transcription failed.");
                    onTranscript(data.text);
                }
                catch (e) {
                    setError(e instanceof Error ? e.message : "Transcription failed.");
                }
                finally {
                    setLoading(false);
                }
            };
            r.start();
            setRecording(true);
            timer.current = window.setTimeout(stop, 120000);
        }
        catch (e) {
            stream.current?.getTracks().forEach(t => t.stop());
            setError(e instanceof Error ? e.message : "Microphone unavailable.");
        }
    }
    return <div className="audio-controls">
    <label>Voice language <select disabled={recording || loading} value={language} onChange={e => setLanguage(e.target.value)} className="audio-select"><option value="auto">Hindi / English</option><option value="hi">Hindi</option><option value="en">English</option></select></label>
    <button type="button" disabled={(!recording && disabled) || loading} onClick={() => recording ? stop() : void start()} className="btn btn-secondary">{loading ? "Transcribing…" : recording ? "Stop recording" : "Record question"}</button>
    {error && <p role="alert" className="audio-error">{error}</p>}
  </div>;
}
