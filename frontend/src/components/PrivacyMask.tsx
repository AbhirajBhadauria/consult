import { apiFetch } from "@/lib/api";



import { useState } from "react";

import {
  Eye,
  Shield,
  ShieldCheck,
  LockKeyhole,
  Sparkles,
  LoaderCircle,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

type Mode = "open" | "masked" | "very_masked";

type Result = {
  title: string;
  description: string;
  mode: Mode;
};

const modes = [
  {
    id: "open" as const,
    name: "Open",
    description: "Keep useful business details.",
    icon: Eye,
  },
  {
    id: "masked" as const,
    name: "Masked",
    description: "Generalize sensitive information.",
    icon: Shield,
  },
  {
    id: "very_masked" as const,
    name: "Very Masked",
    description: "Remove most business identifiers.",
    icon: LockKeyhole,
  },
];

export default function PrivacyMask({
  title,
  description,
  onApply,
}: {
  title: string;
  description: string;
  onApply: (result: Result) => void;
}) {
  const [mode, setMode] = useState<Mode>("masked");

  const [result, setResult] = useState<Result | null>(null);

  const [source, setSource] = useState({
    title: "",
    description: "",
  });

  const [view, setView] = useState("preview");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [applied, setApplied] = useState(false);

  const isCurrent =
    source.title === title &&
    source.description === description;

  async function generatePreview() {
    if (loading) return;

    if (
      title.trim().length < 5 ||
      description.trim().length < 10
    ) {
      setError("Write your question first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);
    setApplied(false);

    const original = { title, description };

    try {
      const response = await apiFetch("/api/ai/mask", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          ...original,
          mode,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to generate preview."
        );
      }

      setSource(original);
      setResult(data);
      setView("preview");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-(--border) bg-(--surface) p-5">

      {/* HEADER */}

      <div className="flex items-center gap-3">

        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#eaf4ed] text-(--foreground)">
          <ShieldCheck size={24} />
        </div>

        <div>
          <h2 className="text-lg font-bold text-(--foreground)">
            Protect your privacy
          </h2>

          <p className="text-xs text-gray-500">
            Control what the community sees.
          </p>
        </div>
      </div>

      {/* PRIVACY OPTIONS */}

      <div className="grid gap-3 sm:grid-cols-3">

        {modes.map((item) => {
          const Icon = item.icon;
          const selected = mode === item.id;

          return (
            <button
              key={item.id}
              type="button"
              disabled={loading}
              aria-pressed={selected}
              onClick={() => {
                setMode(item.id);
                setResult(null);
                setApplied(false);
                setError("");
              }}
              className={`rounded-xl border p-4 text-left transition-all ${
                selected
                  ? "border-(--accent) bg-(--subtle)"
                  : "border-gray-200 hover:bg-gray-50"
              }`}
            >
              <div className="flex justify-between">

                <Icon
                  size={22}
                  className="text-(--accent)"
                />

                {selected && (
                  <CheckCircle2
                    size={17}
                    className="text-(--accent)"
                  />
                )}
              </div>

              <p className="mt-3 text-sm font-bold">
                {item.name}
              </p>

              <p className="mt-1 text-xs leading-relaxed text-gray-500">
                {item.description}
              </p>
            </button>
          );
        })}
      </div>

      <p className="text-xs text-gray-500">
        Question text is sent to AI for privacy processing.
        Remove confidential information first.
      </p>

      {/* GENERATE BUTTON */}

      <button
        type="button"
        disabled={
          loading ||
          title.trim().length < 5 ||
          description.trim().length < 10
        }
        onClick={generatePreview}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-(--ink) px-5 py-3 text-sm font-semibold text-white disabled:opacity-40"
      >
        {loading ? (
          <>
            <LoaderCircle
              size={17}
              className="animate-spin"
            />
            Protecting your information...
          </>
        ) : (
          <>
            <Sparkles size={17} />
            Generate privacy preview
          </>
        )}
      </button>

      {/* ERROR */}

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {/* PREVIEW */}

      {result && (
        <div className="space-y-4 rounded-xl border bg-[#f7f8f5] p-4">

          <div className="flex rounded-lg bg-gray-200 p-1">

            <button
              type="button"
              onClick={() => setView("original")}
              className={`flex-1 rounded-md py-2 text-xs font-medium ${
                view === "original" ? "bg-(--surface)" : ""
              }`}
            >
              Original
            </button>

            <button
              type="button"
              onClick={() => setView("preview")}
              className={`flex-1 rounded-md py-2 text-xs font-medium ${
                view === "preview" ? "bg-(--surface)" : ""
              }`}
            >
              Privacy preview
            </button>
          </div>

          <h3 className="break-words font-bold text-(--foreground)">
            {view === "original"
              ? source.title
              : result.title}
          </h3>

          <p className="whitespace-pre-wrap break-words text-sm leading-7 text-gray-600">
            {view === "original"
              ? source.description
              : result.description}
          </p>

          {!isCurrent && !applied && (
            <p className="text-xs text-amber-700">
              Your question has changed.
              Generate a new preview.
            </p>
          )}

          <p className="text-xs text-gray-500">
            Review the generated text carefully.
            AI may miss sensitive information.
          </p>

          <button
            type="button"
            disabled={!isCurrent || applied}
            onClick={() => {
              onApply(result);
              setApplied(true);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-(--ink) p-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            {applied ? (
              <>
                <CheckCircle2 size={17} />
                Privacy changes applied
              </>
            ) : (
              <>
                Apply privacy changes
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
}
