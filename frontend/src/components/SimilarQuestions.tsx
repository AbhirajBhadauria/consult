import { useRef, useState } from "react";
import Link from "@/lib/routing";
import { supabase } from "@/lib/supabase";

type SimilarQuestion = {
  id: string;
  title: string;
  platform: string;
  topic: string;
  status: string;
  answer_count: number;
  similarity_score: number;
};

type Props = {
  title: string;
  description: string;
  platform: string;
  topic: string;
  platforms?: string[];
  topics?: string[];
};

type SearchResult = {
  key: string;
  questions: SimilarQuestion[];
  error: string;
};

function normalizeScore(value: number): number {
  const score = Number(value);

  if (!Number.isFinite(score)) return 0;

  return Math.round(
    Math.max(0, Math.min(100, score))
  );
}

function SearchIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m16 16 5 5" />
    </svg>
  );
}

function MessageIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" />
    </svg>
  );
}

export default function SimilarQuestions({
  title,
  description,
  platform,
  topic,
  platforms,
  topics,
}: Props) {
  const selectedPlatforms =
    platforms ?? (platform ? [platform] : []);

  const selectedTopics =
    topics ?? (topic ? [topic] : []);

  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [sort, setSort] = useState("relevant");

  const [result, setResult] =
    useState<SearchResult | null>(null);

  const requestLock = useRef(false);

  // Track the current question

  const currentKey = JSON.stringify({
    title: title.trim(),
    description: description.trim(),
    platforms: selectedPlatforms,
    topics: selectedTopics,
  });

  const validQuestion =
    title.trim().length >= 5 &&
    title.trim().length <= 150 &&
    description.trim().length >= 10 &&
    description.trim().length <= 5000;

  const searched =
    result !== null &&
    result.key === currentKey;

  const stale =
    result !== null &&
    result.key !== currentKey;

  const error = searched
    ? result.error
    : "";

  const questions = searched
    ? result.questions
    : [];

  // Search existing discussions

  async function searchQuestions() {
    if (
      requestLock.current ||
      !validQuestion
    ) {
      return;
    }

    requestLock.current = true;

    setLoading(true);
    setResult(null);
    setExpanded(false);

    const requestKey = currentKey;

    try {
      const { data, error: searchError } =
        await supabase.rpc(
          "find_similar_questions",
          {
            p_title: title.trim(),
            p_description: description.trim(),
            p_platforms: selectedPlatforms,
            p_topics: selectedTopics,
          }
        );

      if (searchError) {
        setResult({
          key: requestKey,
          questions: [],
          error: searchError.message,
        });

        return;
      }

      const rows = Array.isArray(data)
        ? (data as unknown as SimilarQuestion[])
        : [];

      const uniqueQuestions = Array.from(
        new Map(
          rows
            .filter(
              (item) =>
                item &&
                typeof item.id === "string" &&
                typeof item.title === "string"
            )
            .map((item) => [item.id, item])
        ).values()
      );

      setResult({
        key: requestKey,
        questions: uniqueQuestions,
        error: "",
      });

    } catch {
      setResult({
        key: requestKey,
        questions: [],
        error:
          "Unable to search discussions. Please try again.",
      });

    } finally {
      requestLock.current = false;
      setLoading(false);
    }
  }

  // Sort discussions

  const sortedQuestions = [...questions].sort(
    (a, b) => {
      if (sort === "answers") {
        return (
          Number(b.answer_count || 0) -
          Number(a.answer_count || 0)
        );
      }

      if (sort === "resolved") {
        const resolvedDifference =
          Number(b.status === "resolved") -
          Number(a.status === "resolved");

        if (resolvedDifference !== 0) {
          return resolvedDifference;
        }
      }

      return (
        normalizeScore(b.similarity_score) -
        normalizeScore(a.similarity_score)
      );
    }
  );

  // Keep the default layout compact

  const visibleQuestions = expanded
    ? sortedQuestions
    : sortedQuestions.slice(0, 3);

  return (
    <section
      aria-label="Related discussions"
      aria-busy={loading}
      className="overflow-hidden rounded-xl border border-(--border) bg-(--surface) text-(--foreground)"
    >

      {/* Compact header */}

      <div className="flex flex-wrap items-center gap-2 p-3">

        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-(--subtle) text-(--accent)">
          <SearchIcon />
        </div>

        <div className="min-w-0 flex-1">

          <h2 className="text-sm font-semibold">
            Related discussions
          </h2>

          <p className="text-[11px] text-(--muted)">
            Find answers before you post.
          </p>

        </div>

        <button
          type="button"
          disabled={loading || !validQuestion}
          onClick={searchQuestions}
          className="flex shrink-0 items-center gap-1.5 rounded-full bg-(--subtle) px-3 py-2 text-xs font-semibold text-(--foreground) transition hover:bg-[#dfe9d9] disabled:cursor-not-allowed disabled:opacity-40"
        >

          {loading ? (
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-(--accent)/30 border-t-[#34785a]" />
          ) : (
            <SearchIcon />
          )}

          {loading
            ? "Searching..."
            : searched
              ? "Search again"
              : "Find similar"}

        </button>

      </div>

      {/* Initial instruction */}

      {!validQuestion && !loading && (
        <p className="px-3 pb-3 text-[11px] text-(--muted)">
          Add a title and description to find
          similar questions.
        </p>
      )}

      {/* Loading skeleton */}

      {loading && (
        <div
          role="status"
          className="divide-y divide-[#e5e9e2] border-t border-(--border)"
        >

          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="flex animate-pulse gap-3 p-3"
            >

              <div className="h-14 w-11 shrink-0 rounded-lg bg-(--subtle)" />

              <div className="flex-1 space-y-2">
                <div className="h-2 w-24 rounded bg-(--subtle)" />
                <div className="h-3 w-full rounded bg-(--subtle)" />
                <div className="h-2 w-32 rounded bg-(--subtle)" />
              </div>

            </div>
          ))}

          <span className="sr-only">
            Searching related discussions
          </span>

        </div>
      )}

      {/* Changed question */}

      {!loading && stale && (
        <div className="mx-3 mb-3 rounded-lg bg-(--subtle) p-2 text-xs text-(--muted)">
          Your question has changed.
          Search again for updated matches.
        </div>
      )}

      {/* Error */}

      {!loading && error && (
        <div
          role="alert"
          className="mx-3 mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-red-50 p-2.5"
        >

          <p className="text-xs text-red-700">
            {error}
          </p>

          <button
            type="button"
            onClick={searchQuestions}
            disabled={!validQuestion}
            className="text-xs font-semibold text-red-700 underline disabled:opacity-40"
          >
            Retry
          </button>

        </div>
      )}

      {/* No matches */}

      {!loading &&
        searched &&
        !error &&
        questions.length === 0 && (

          <div className="border-t border-(--border) px-3 py-4 text-center">

            <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-(--subtle) text-sm font-semibold text-(--accent)">
              ✓
            </div>

            <h3 className="mt-2 text-sm font-semibold">
              No related discussions found
            </h3>

            <p className="mt-1 text-xs text-(--muted)">
              You can continue posting your question.
            </p>

          </div>

        )}

      {/* Discussion results */}

      {!loading &&
        searched &&
        !error &&
        questions.length > 0 && (

          <>

            {/* Results toolbar */}

            <div className="flex flex-wrap items-center justify-between gap-2 border-y border-(--border) bg-(--subtle) px-3 py-2">

              <span className="text-[11px] font-medium text-(--muted)">
                {questions.length} related{" "}
                {questions.length === 1
                  ? "discussion"
                  : "discussions"}
              </span>

              <select
                aria-label="Sort related discussions"
                value={sort}
                onChange={(e) =>
                  setSort(e.target.value)
                }
                className="cursor-pointer rounded-md border border-(--border) bg-(--surface) px-2 py-1 text-[11px] font-medium outline-none focus:border-(--accent)"
              >
                <option value="relevant">
                  Most relevant
                </option>

                <option value="answers">
                  Most answered
                </option>

                <option value="resolved">
                  Resolved first
                </option>
              </select>

            </div>

            {/* Reddit-style discussion list */}

            <div className="divide-y divide-[#e5e9e2]">

              {visibleQuestions.map((item) => {
                const score = normalizeScore(
                  item.similarity_score
                );

                const answers = Math.max(
                  0,
                  Math.floor(
                    Number(item.answer_count) || 0
                  )
                );

                const resolved =
                  item.status === "resolved";

                return (
                  <Link
                    key={item.id}
                    href={`/thread/${item.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start gap-3 px-3 py-3 transition-colors hover:bg-(--subtle) focus-visible:bg-(--subtle) focus-visible:outline-none"
                  >

                    {/* Answer counter */}

                    <div className="flex w-11 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg bg-[#f3f5f1] px-1 py-2 text-(--muted)">

                      <MessageIcon />

                      <span className="text-sm font-bold tabular-nums text-(--foreground)">
                        {answers}
                      </span>

                      <span className="text-[9px]">
                        {answers === 1
                          ? "answer"
                          : "answers"}
                      </span>

                    </div>

                    {/* Discussion information */}

                    <div className="min-w-0 flex-1">

                      <div className="flex flex-wrap items-center gap-1 text-[10px]">

                        <span className="font-semibold text-(--accent)">
                          {item.platform || "Community"}
                        </span>

                        {item.topic && (
                          <>
                            <span className="text-(--muted)">
                              ·
                            </span>

                            <span className="text-(--muted)">
                              {item.topic}
                            </span>
                          </>
                        )}

                      </div>

                      <h3 className="mt-1 break-words text-sm font-semibold leading-5 text-(--foreground) group-hover:text-(--accent) group-hover:underline">
                        {item.title}
                      </h3>

                      {/* Metadata */}

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">

                        {resolved ? (
                          <span className="flex items-center gap-1 text-[11px] font-medium text-(--accent)">
                            <span aria-hidden="true">
                              ✓
                            </span>
                            Resolved
                          </span>
                        ) : (
                          <span className="text-[11px] text-(--muted)">
                            {item.status === "open"
                              ? "Open discussion"
                              : item.status || "Discussion"}
                          </span>
                        )}

                        <span className="ml-auto flex items-center gap-1.5 text-[10px] text-(--muted)">

                          <span className="h-1 w-10 overflow-hidden rounded-full bg-[#e5e9e2]">

                            <span
                              className="block h-full rounded-full bg-(--accent)"
                              style={{
                                width: `${score}%`,
                              }}
                            />

                          </span>

                          {score}% match

                        </span>

                      </div>

                    </div>

                    {/* External navigation indicator */}

                    <span
                      aria-hidden="true"
                      className="shrink-0 text-base text-(--muted) transition group-.5 group-.5 group-hover:text-(--accent)"
                    >
                      ↗
                    </span>

                  </Link>
                );
              })}

            </div>

            {/* Expand results */}

            {questions.length > 3 && (

              <button
                type="button"
                aria-expanded={expanded}
                onClick={() =>
                  setExpanded((previous) => !previous)
                }
                className="w-full border-t border-(--border) py-2.5 text-xs font-semibold text-(--accent) hover:bg-(--subtle)"
              >

                {expanded
                  ? "Show fewer discussions ↑"
                  : `View all ${questions.length} discussions ↓`}

              </button>

            )}

            {/* Footer */}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-(--border) bg-(--subtle) px-3 py-2.5">

              <span className="text-[11px] text-(--muted)">
                Didn&apos;t find your answer?
              </span>

              <span className="text-[11px] font-medium text-(--accent)">
                Continue writing your question
              </span>

            </div>

          </>

        )}

    </section>
  );
}
