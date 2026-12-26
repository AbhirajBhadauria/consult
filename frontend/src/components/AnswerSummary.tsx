import { apiFetch } from "@/lib/api";



import { useState } from "react";

import {
  Sparkles,
  LoaderCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  MessageSquare,
  CircleAlert,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";

type Recommendation = {
  text: string;
  answerIds: string[];
};

type Summary = {
  overview: string;
  recommendations: Recommendation[];
  disagreements: string;
  answerCount: number;
  totalAnswers: number;
  generatedAt: string;
};

type Props = {
  questionId: string;
  answerCount: number;
};

export default function AnswerSummary({
  questionId,
  answerCount,
}: Props) {
  const [summary, setSummary] =
    useState<Summary | null>(null);

  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [error, setError] = useState("");

  const requiredAnswers = 3;

  const remaining = Math.max(
    0,
    requiredAnswers - answerCount
  );

  const outdated =
    summary !== null &&
    summary.totalAnswers !== answerCount;

  /* GENERATE SUMMARY */

  async function generateSummary() {
    if (loading || answerCount < requiredAnswers) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await apiFetch(
        "/api/ai/summary",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            questionId,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Summary generation failed."
        );
      }

      setSummary(data);
      setExpanded(true);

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

  /* SCROLL TO ORIGINAL ANSWER */

  function openAnswer(id: string) {
    const element = document.getElementById(
      `answer-${id}`
    );

    if (!element) {
      setError("The referenced answer is not visible.");
      return;
    }

    setError("");

    element.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }

  /* MAIN INTERFACE */

  return (
    <section className="overflow-hidden rounded-xl border border-[#e8dfc5] bg-[#fffcf3]">

      {/* HEADER */}

      <div className="flex items-center gap-3 p-4">

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f5e8c5] text-[#9b7828]">
          <Sparkles size={22} />
        </div>

        <div className="flex-1">

          <h2 className="text-sm font-bold text-(--foreground)">
            AI community summary
          </h2>

          <p className="mt-0.5 text-xs text-gray-500">
            Insights from community answers
          </p>

        </div>

        {summary && remaining === 0 && (
          <button
            type="button"
            aria-label="Toggle summary"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
            className="rounded-full p-2 text-[#9b7828] hover:bg-[#f5e8c5]"
          >
            {expanded ? (
              <ChevronUp size={18} />
            ) : (
              <ChevronDown size={18} />
            )}
          </button>
        )}

      </div>

      {/* NOT ENOUGH ANSWERS */}

      {remaining > 0 ? (
        <div className="space-y-3 px-4 pb-4">

          <p className="text-xs leading-5 text-gray-500">
            A community summary becomes available
            after at least three answers.
          </p>

          <div className="h-1.5 overflow-hidden rounded-full bg-[#e8dfc5]">

            <div
              className="h-full rounded-full bg-[#b68a28] transition-all"
              style={{
                width: `${Math.min(
                  100,
                  (answerCount / 3) * 100
                )}%`,
              }}
            />

          </div>

          <div className="flex items-center justify-between text-xs text-gray-500">

            <span className="flex items-center gap-1.5">
              <MessageSquare size={14} />
              {answerCount}/3 answers
            </span>

            <span>
              {remaining} more needed
            </span>

          </div>

        </div>
      ) : (
        <>
          {/* GENERATE BUTTON */}

          {!summary && (
            <div className="px-4 pb-4">

              <p className="mb-3 text-xs leading-5 text-gray-500">
                Get the main recommendations from
                this discussion without reading
                every answer.
              </p>

              <button
                type="button"
                disabled={loading}
                onClick={generateSummary}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-(--ink) px-4 py-3 text-xs font-semibold text-white hover:bg-(--ink) disabled:opacity-50"
              >

                {loading ? (
                  <>
                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                    />
                    Summarizing answers...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    Generate community summary
                  </>
                )}

              </button>

            </div>
          )}

          {/* GENERATED SUMMARY */}

          {summary && expanded && (
            <div className="space-y-4 border-t border-[#e8dfc5] p-4">

              <p className="text-xs font-medium text-[#9b7828]">
                Based on {summary.answerCount} of{" "}
                {summary.totalAnswers} community answers
              </p>

              {outdated && (
                <p className="rounded-lg bg-[#f5e8c5] p-2.5 text-xs text-[#9b7828]">
                  The answer count has changed.
                  Refresh to update this summary.
                </p>
              )}

              {/* OVERVIEW */}

              <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">
                {summary.overview}
              </p>

              {/* RECOMMENDATIONS */}

              <div className="space-y-3">

                <h3 className="text-sm font-bold text-(--foreground)">
                  Key recommendations
                </h3>

                {summary.recommendations.map(
                  (item, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-2.5"
                    >

                      <CheckCircle2
                        size={17}
                        className="mt-0.5 shrink-0 text-(--accent)"
                      />

                      <div className="min-w-0 flex-1">

                        <p className="break-words text-sm leading-6 text-gray-700">
                          {item.text}
                        </p>

                        <div className="mt-1.5 flex flex-wrap gap-1.5">

                          {[...new Set(item.answerIds)].map(
                            (id, referenceIndex) => (
                              <button
                                key={id}
                                type="button"
                                onClick={() => openAnswer(id)}
                                className="flex items-center gap-1 rounded-full border border-[#e8dfc5] bg-(--surface) px-2.5 py-1 text-[10px] font-medium text-[#9b7828] hover:bg-[#f5e8c5]"
                              >
                                Source {referenceIndex + 1}
                                <ExternalLink size={10} />
                              </button>
                            )
                          )}

                        </div>

                      </div>

                    </div>
                  )
                )}

              </div>

              {/* CONFLICTING ADVICE */}

              {summary.disagreements.trim() && (
                <div className="rounded-xl border border-[#e8dfc5] bg-(--surface) p-3">

                  <h3 className="flex items-center gap-2 text-xs font-bold text-[#9b7828]">
                    <CircleAlert size={15} />
                    Different opinions
                  </h3>

                  <p className="mt-2 text-xs leading-5 text-gray-600">
                    {summary.disagreements}
                  </p>

                </div>
              )}

              {/* REFRESH */}

              <button
                type="button"
                disabled={loading}
                onClick={generateSummary}
                className="flex items-center gap-2 text-xs font-semibold text-[#9b7828] disabled:opacity-50"
              >

                <RefreshCw
                  size={14}
                  className={
                    loading ? "animate-spin" : ""
                  }
                />

                {loading
                  ? "Updating summary..."
                  : "Refresh summary"}

              </button>

              {/* DISCLAIMER */}

              <div className="flex items-start gap-2 border-t border-[#e8dfc5] pt-3">

                <ShieldCheck
                  size={15}
                  className="shrink-0 text-(--accent)"
                />

                <p className="text-[11px] leading-5 text-gray-500">
                  AI-generated from community answers.
                  Verify the original recommendations
                  before making business decisions.
                </p>

              </div>

            </div>
          )}

        </>
      )}

      {/* ERROR */}

      {error && (
        <div
          role="alert"
          className="mx-4 mb-4 rounded-lg bg-red-50 p-3 text-xs text-red-700"
        >
          {error}
        </div>
      )}

    </section>
  );
}
