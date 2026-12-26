import { apiFetch } from "@/lib/api";



import { useState } from "react";

import {
  Sparkles,
  LoaderCircle,
  CheckCircle2,
  ShieldCheck,
  RotateCcw,
  ArrowRight,
  CircleAlert,
  Lightbulb,
  X,
} from "lucide-react";

import VoiceInput from "@/components/VoiceInput";

/* =========================
   TYPES
========================= */

type AIResult = {
  title: string;
  description: string;
  platform: string;
  topic: string;
  clarifications: string[];
};

type Props = {
  onApply: (result: AIResult) => void;
};

/* =========================
   MAIN COMPONENT
========================= */

export default function AIQuestion({
  onApply,
}: Props) {
  const [question, setQuestion] = useState("");

  const [result, setResult] =
    useState<AIResult | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [applied, setApplied] = useState(false);

  const [clarifications, setClarifications] =
    useState<Record<number, string>>({});

  const MAX_LENGTH = 3000;

  /* =========================
     UPDATE QUESTION
  ========================= */

  function updateQuestion(value: string) {
    setQuestion(value.slice(0, MAX_LENGTH));
    setResult(null);
    setApplied(false);
    setError("");
    setClarifications({});
  }

  /* =========================
     AI QUESTION IMPROVEMENT
  ========================= */

  async function improveQuestion(
    customQuestion?: string
  ) {
    const text = (
      customQuestion ?? question
    ).trim();

    if (loading) return;

    if (text.length < 10) {
      setError(
        "Please enter at least 10 characters."
      );
      return;
    }

    if (text.length > MAX_LENGTH) {
      setError(
        "Question cannot exceed 3000 characters."
      );
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);
    setApplied(false);

    try {
      const response = await apiFetch(
        "/api/ai/improve",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            question: text,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "Unable to improve your question."
        );
      }

      if (
        typeof data.title !== "string" ||
        typeof data.description !== "string" ||
        typeof data.platform !== "string" ||
        typeof data.topic !== "string" ||
        !Array.isArray(data.clarifications) ||
        !data.clarifications.every(
          (item: unknown) =>
            typeof item === "string"
        )
      ) {
        throw new Error(
          "Invalid AI response. Please try again."
        );
      }

      setResult(data);
      setClarifications({});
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

  /* =========================
     CLARIFICATION ANSWERS
  ========================= */

  function improveWithClarifications() {
    if (!result || loading) return;

    const additionalDetails =
      result.clarifications
        .map((item, index) => {
          const answer =
            clarifications[index]?.trim();

          if (!answer) return "";

          return `${item}\nAnswer: ${answer}`;
        })
        .filter(Boolean)
        .join("\n\n");

    if (!additionalDetails) {
      setError(
        "Answer a clarification or use the current question."
      );
      return;
    }

    const updatedQuestion =
      `${question.trim()}\n\nAdditional details:\n${additionalDetails}`;

    if (updatedQuestion.length > MAX_LENGTH) {
      setError(
        "Additional details exceed the 3000 character limit."
      );
      return;
    }

    setQuestion(updatedQuestion);

    void improveQuestion(updatedQuestion);
  }

  /* =========================
     CLEAR QUESTION
  ========================= */

  function clearQuestion() {
    updateQuestion("");
  }

  /* =========================
     APPLY QUESTION
  ========================= */

  function applyQuestion() {
    if (!result || loading) return;

    onApply(result);
    setApplied(true);
    setError("");
  }

  /* =========================
     USER INTERFACE
  ========================= */

  return (
    <section className="space-y-3">

      {/* AI QUESTION INPUT */}

      <div className="rounded-xl border border-[#e8dfc5] bg-[#fffcf3] p-4 sm:p-5">

        {/* HEADER */}

        <div className="flex items-center gap-3">

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f5e8c5] text-[#9b7828]">

            <Sparkles size={22} />

          </div>

          <div className="flex-1">

            <h2 className="text-lg font-bold text-(--foreground)">
              Ask with AI
            </h2>

            <p className="text-xs text-gray-500">
              Your thoughts. Better questions.
            </p>

          </div>

          {question && !loading && (
            <button
              type="button"
              aria-label="Clear question"
              title="Clear question"
              onClick={clearQuestion}
              className="rounded-full p-2 text-gray-400 transition hover:bg-[#f5e8c5] hover:text-(--foreground)"
            >
              <X size={18} />
            </button>
          )}

        </div>

        {/* QUESTION TEXTAREA */}

        <textarea
          rows={4}
          maxLength={MAX_LENGTH}
          disabled={loading}
          value={question}
          onChange={(e) =>
            updateQuestion(e.target.value)
          }
          placeholder="Describe your problem in English, Hindi or Hinglish..."
          className="mt-3 w-full resize-y rounded-xl border border-[#e8dfc5] bg-(--surface) p-3 text-sm leading-6 text-(--foreground) outline-none transition placeholder:text-gray-400 focus:border-[#bfa15a] focus:ring-2 focus:ring-[#f5e8c5] disabled:opacity-60"
        />

        {/* FREE BROWSER VOICE INPUT */}

        <div className="mt-2">

          <VoiceInput
            disabled={loading}
            onTranscript={(text) => {
              setQuestion((previous) =>
                `${previous.trim()} ${text}`
                  .trim()
                  .slice(0, MAX_LENGTH)
              );

              setResult(null);
              setApplied(false);
              setClarifications({});
              setError("");
            }}
          />

        </div>

        {/* CHARACTER COUNT */}

        <div className="mt-2 flex items-center justify-between gap-2">

          <span className="text-[11px] text-gray-500">
            Type or speak naturally.
          </span>

          <span
            className={`text-xs ${
              question.length >= MAX_LENGTH
                ? "text-red-500"
                : "text-gray-400"
            }`}
          >
            {question.length}/{MAX_LENGTH}
          </span>

        </div>

        {/* PRIVACY NOTE */}

        <div className="mt-3 flex items-start gap-2 rounded-lg bg-[#f5f3e8] p-2.5">

          <ShieldCheck
            size={16}
            className="mt-0.5 shrink-0 text-(--accent)"
          />

          <p className="text-[11px] leading-5 text-gray-500">
            Avoid sharing phone numbers, addresses,
            account details or confidential business
            information.
          </p>

        </div>

        {/* IMPROVE BUTTON */}

        <button
          type="button"
          disabled={
            loading ||
            question.trim().length < 10
          }
          onClick={() =>
            void improveQuestion()
          }
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-(--ink) px-4 py-3 text-sm font-semibold text-white transition hover:bg-(--ink) disabled:cursor-not-allowed disabled:opacity-40"
        >

          {loading ? (
            <>
              <LoaderCircle
                size={17}
                className="animate-spin"
              />

              Improving your question...
            </>
          ) : (
            <>
              <Sparkles size={17} />

              Improve with AI
            </>
          )}

        </button>

        {/* ERROR MESSAGE */}

        {error && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
          >

            <CircleAlert
              size={16}
              className="shrink-0"
            />

            {error}

          </div>
        )}

      </div>

      {/* =========================
          AI GENERATED RESULT
      ========================= */}

      {result && (
        <div className="space-y-4 rounded-xl border border-(--border) bg-(--surface) p-4 sm:p-5">

          {/* RESULT HEADER */}

          <div className="flex items-center justify-between gap-2">

            <div className="flex items-center gap-2">

              <CheckCircle2
                size={18}
                className="text-(--accent)"
              />

              <span className="text-sm font-semibold text-(--accent)">
                AI improvement ready
              </span>

            </div>

            <span className="rounded-full bg-[#fffcf3] px-2.5 py-1 text-[10px] font-semibold text-[#9b7828]">
              AI GENERATED
            </span>

          </div>

          {/* GENERATED TITLE */}

          <div>

            <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
              Suggested title
            </p>

            <h3 className="mt-1.5 break-words text-lg font-bold leading-snug text-(--foreground)">
              {result.title}
            </h3>

          </div>

          {/* GENERATED DESCRIPTION */}

          <div>

            <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
              Improved description
            </p>

            <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-gray-600">
              {result.description}
            </p>

          </div>

          {/* PLATFORM AND TOPIC */}

          <div className="flex flex-wrap gap-2">

            <span className="rounded-full bg-(--subtle) px-3 py-1.5 text-xs font-medium text-(--accent)">
              {result.platform}
            </span>

            <span className="rounded-full bg-(--subtle) px-3 py-1.5 text-xs font-medium text-(--accent)">
              {result.topic}
            </span>

          </div>

          {/* =========================
              CLARIFICATION QUESTIONS
          ========================= */}

          {result.clarifications.length > 0 && (
            <div className="space-y-3 rounded-xl border border-[#e8dfc5] bg-[#fffcf3] p-3">

              <div className="flex items-center gap-2">

                <Lightbulb
                  size={18}
                  className="text-[#b68a28]"
                />

                <h4 className="text-sm font-bold text-[#9b7828]">
                  A few optional questions
                </h4>

              </div>

              <p className="text-xs leading-5 text-gray-500">
                Answer these to make your question
                more specific, or skip them.
              </p>

              {result.clarifications.map(
                (item, index) => (
                  <div
                    key={index}
                    className="space-y-1.5"
                  >

                    <label
                      htmlFor={`clarification-${index}`}
                      className="block text-xs font-semibold leading-5 text-(--foreground)"
                    >
                      {index + 1}. {item}
                    </label>

                    <textarea
                      id={`clarification-${index}`}
                      rows={2}
                      maxLength={500}
                      disabled={loading}
                      value={
                        clarifications[index] || ""
                      }
                      onChange={(e) =>
                        setClarifications(
                          (previous) => ({
                            ...previous,
                            [index]: e.target.value,
                          })
                        )
                      }
                      placeholder="Your answer (optional)"
                      className="w-full resize-y rounded-lg border border-[#e8dfc5] bg-(--surface) p-2.5 text-xs leading-5 text-(--foreground) outline-none focus:border-[#bfa15a]"
                    />

                  </div>
                )
              )}

              <button
                type="button"
                disabled={
                  loading ||
                  !Object.values(
                    clarifications
                  ).some((value) => value.trim())
                }
                onClick={
                  improveWithClarifications
                }
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#e8dfc5] bg-(--surface) px-3 py-2.5 text-xs font-semibold text-[#9b7828] transition hover:bg-[#f5e8c5] disabled:opacity-40"
              >

                <Sparkles size={15} />

                Improve with additional details

              </button>

            </div>
          )}

          {/* REVIEW NOTE */}

          <p className="flex items-start gap-2 text-[11px] leading-5 text-gray-500">

            <ShieldCheck
              size={15}
              className="mt-0.5 shrink-0 text-(--accent)"
            />

            Review the generated question before
            publishing. You can edit everything
            in the next section.

          </p>

          {/* ACTION BUTTONS */}

          <div className="flex flex-wrap gap-2">

            <button
              type="button"
              disabled={loading}
              onClick={() =>
                void improveQuestion()
              }
              className="flex items-center justify-center gap-2 rounded-xl border border-(--border) px-4 py-3 text-xs font-semibold text-(--foreground) transition hover:bg-(--subtle) disabled:opacity-40"
            >

              <RotateCcw size={15} />

              Regenerate

            </button>

            <button
              type="button"
              disabled={loading || applied}
              onClick={applyQuestion}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold text-white transition ${
                applied
                  ? "bg-(--accent)"
                  : "bg-(--ink) hover:bg-(--ink)"
              }`}
            >

              {applied ? (
                <>
                  <CheckCircle2 size={17} />

                  Question applied
                </>
              ) : (
                <>
                  Use this question

                  <ArrowRight size={16} />
                </>
              )}

            </button>

          </div>

        </div>
      )}

    </section>
  );
}
