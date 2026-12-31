import {
  useEffect,
  useMemo,
  useState,
} from "react";

import Link from "@/lib/routing";
import { supabase } from "@/lib/supabase";

type FeedType = "to_answer" | "like_you" | "all";

type SortType =
  | "relevant"
  | "latest"
  | "discussed";

type MatchedQuestion = {
  id: string;
  title: string;
  description: string;
  platform: string;
  category: string;
  topic: string;
  status: string;
  answer_count: number;
  match_score: number;
  match_reasons: string[];
  created_at: string;
};

type Props = {
  feed: FeedType;
  discover?: boolean;
};

type FeedResult = {
  requestKey: string;
  hasMore: boolean;
  questions: MatchedQuestion[];
  error: string;
};

const sortOptions: {
  value: SortType;
  label: string;
}[] = [
  { value: "relevant", label: "Relevant" },
  { value: "discussed", label: "Most Discussed" },
  { value: "latest", label: "Latest" },
];

const PAGE_SIZE = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STORAGE_KEY = "consult-saved-questions";

function normalizeScore(value: number) {
  const score = Number(value);

  return Number.isFinite(score)
    ? Math.round(Math.max(0, Math.min(100, score)))
    : 0;
}

function answerCount(value: number) {
  const count = Number(value);

  return Number.isFinite(count)
    ? Math.max(0, Math.floor(count))
    : 0;
}

function timestamp(value: string) {
  const time = new Date(value).getTime();

  return Number.isFinite(time) ? time : 0;
}

function formatDate(value: string) {
  const time = timestamp(value);

  if (!time) return "";

  const seconds = Math.max(
    0,
    Math.floor((Date.now() - time) / 1000)
  );

  if (seconds < 60) return "Just now";

  const minutes = Math.floor(seconds / 60);

  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);

  if (days < 7) return `${days}d ago`;

  return new Date(time).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/* =========================
   NATIVE SVG ICONS
========================= */

type IconName =
  | "search"
  | "refresh"
  | "message"
  | "bookmark"
  | "share"
  | "check"
  | "users"
  | "arrow"
  | "close";

function Icon({
  name,
  size = 16,
  filled = false,
  className = "",
}: {
  name: IconName;
  size?: number;
  filled?: boolean;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {name === "search" && (
        <>
          <circle cx="11" cy="11" r="7" />
          <path d="m16 16 5 5" />
        </>
      )}

      {name === "refresh" && (
        <>
          <path d="M20 7v5h-5" />
          <path d="M4 17v-5h5" />
          <path d="M6.1 8a7 7 0 0 1 11.6-2L20 12" />
          <path d="M4 12l2.3 6A7 7 0 0 0 18 16" />
        </>
      )}

      {name === "message" && (
        <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-3.8-.9L3 21l1.9-5.7a9 9 0 0 1-.9-3.8 8.5 8.5 0 0 1 17 0Z" />
      )}

      {name === "bookmark" && (
        <path d="M6 4h12v17l-6-4-6 4V4Z" />
      )}

      {name === "share" && (
        <>
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="m8.7 10.5 6.6-4" />
          <path d="m8.7 13.5 6.6 4" />
        </>
      )}

      {name === "check" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12 3 3 5-6" />
        </>
      )}

      {name === "users" && (
        <>
          <circle cx="9" cy="7" r="3" />
          <path d="M3 20v-3a6 6 0 0 1 12 0v3" />
          <path d="M16 4a3 3 0 0 1 0 6" />
          <path d="M21 20v-3a6 6 0 0 0-4-5.7" />
        </>
      )}

      {name === "arrow" && (
        <>
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </>
      )}

      {name === "close" && (
        <>
          <path d="m6 6 12 12" />
          <path d="M18 6 6 18" />
        </>
      )}
    </svg>
  );
}

/* =========================
   MAIN COMPONENT
========================= */

export default function MatchedQuestions({
  feed,
  discover = false,
}: Props) {
  const [result, setResult] =
    useState<FeedResult | null>(null);

  const [refresh, setRefresh] = useState(0);
  const [page, setPage] = useState(0);

  const [search, setSearch] = useState("");

  const [sort, setSort] =
    useState<SortType>("relevant");

  const [saved, setSaved] =
    useState<string[]>([]);

  const [expanded, setExpanded] =
    useState<string[]>([]);

  const [showSaved, setShowSaved] =
    useState(false);

  const [notice, setNotice] = useState("");

  const isToAnswer = feed === "to_answer";

  // Home keeps the existing RPC and its "For you" ranking. Discover searches,
  // sorts and pages across the eligible dataset on the server.
  const requestKey = JSON.stringify({
    feed, refresh, discover,
    sort: discover ? sort : "relevant",
    page: discover ? page : 0,
    search: discover ? search.trim() : "",
    savedIds: discover && showSaved ? saved.filter((id) => UUID.test(id)) : null,
  });
  const currentResult = result?.requestKey === requestKey ? result : null;
  const loading = currentResult === null;
  const error = currentResult?.error || "";
  const questions = currentResult?.questions;
  const hasMore = currentResult?.hasMore ?? false;

  useEffect(() => {
    const controller = new AbortController();
    const request = JSON.parse(requestKey) as {
      feed: FeedType; discover: boolean; sort: SortType; page: number;
      search: string; savedIds: string[] | null;
    };
    async function loadQuestions() {
      try {
        const queries = request.discover
          ? [supabase.rpc("get_discover_questions", {
              p_feed: request.feed,
              p_sort: request.sort,
              p_limit: PAGE_SIZE + 1,
              p_offset: request.page * PAGE_SIZE,
              p_search: request.search,
              p_saved_ids: request.savedIds,
            })]
          : (request.feed === "all"
              ? ["to_answer", "like_you"]
              : [request.feed]
            ).map(item => supabase.rpc("get_matched_questions", {
              p_feed: item,
              p_limit: PAGE_SIZE,
            }));

        const responses = await Promise.all(
          queries.map(query => query.abortSignal(controller.signal))
        );

        if (controller.signal.aborted) return;

        const fetchError = responses.find(r => r.error)?.error;
        if (fetchError) throw fetchError;

        const rows = responses.flatMap(r =>
          Array.isArray(r.data) ? r.data as MatchedQuestion[] : []
        );
        const uniqueQuestions = Array.from(new Map(rows
          .filter((item) => item && typeof item.id === "string" && typeof item.title === "string")
          .map((item) => [item.id, item])).values());
        setResult({
          requestKey, questions: request.discover ? uniqueQuestions.slice(0, PAGE_SIZE) : uniqueQuestions,
          hasMore: request.discover && rows.length > PAGE_SIZE, error: "",
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        setResult({
          requestKey, questions: [], hasMore: false,
          error: typeof err === "object" && err !== null && "message" in err
            ? String(err.message) : "Unable to load recommendations.",
        });
      }
    }
    const timer = window.setTimeout(() => void loadQuestions(), request.discover && request.search ? 250 : 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [requestKey]);

  /* =========================
     RESTORE BOOKMARKS
  ========================= */

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored =
          localStorage.getItem(STORAGE_KEY);

        if (!stored) return;

        const parsed: unknown =
          JSON.parse(stored);

        if (Array.isArray(parsed)) {
          setSaved(
            parsed.filter(
              (item: unknown): item is string =>
                typeof item === "string"
            )
          );
        }
      } catch {
        // Ignore invalid browser storage.
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  /* =========================
     NOTIFICATION TIMER
  ========================= */

  useEffect(() => {
    if (!notice) return;

    const timer = window.setTimeout(
      () => setNotice(""),
      2500
    );

    return () => window.clearTimeout(timer);
  }, [notice]);

  /* =========================
     FILTER AND SORT
  ========================= */

  const filteredQuestions = useMemo(() => {
    if (discover) return questions || [];
    let items = [...(questions || [])];
    const query = search.trim().toLowerCase();
    if (query) {
      items = items.filter((item) =>
        [item.title, item.description, item.platform, item.category, item.topic]
          .filter(Boolean).join(" ").toLowerCase().includes(query)
      );
    }
    if (showSaved) items = items.filter((item) => saved.includes(item.id));
    return items.sort((a, b) => normalizeScore(b.match_score) - normalizeScore(a.match_score));
  }, [questions, search, showSaved, saved, discover]);

  /* =========================
     ACTIONS
  ========================= */

  function refreshFeed() {
    if (loading) return;

    setPage(0);
    setRefresh((previous) => previous + 1);
  }

  function toggleSave(id: string) {
    const alreadySaved = saved.includes(id);

    const next = alreadySaved
      ? saved.filter((item) => item !== id)
      : [...saved, id];

    setSaved(next);
    if (showSaved) setPage(0);

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(next)
      );

      setNotice(
        alreadySaved
          ? "Removed from saved discussions"
          : "Discussion saved"
      );
    } catch {
      setNotice("Bookmark updated for this session");
    }
  }

  function toggleExpanded(id: string) {
    setExpanded((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }

  async function shareQuestion(
    question: MatchedQuestion
  ) {
    const url =
      `${window.location.origin}/thread/${question.id}`;

    try {
      if (typeof navigator.share === "function") {
        await navigator.share({
          title: question.title,
          url,
        });

        return;
      }

      await navigator.clipboard.writeText(url);

      setNotice("Discussion link copied");

    } catch (err) {
      if (
        err instanceof Error &&
        err.name === "AbortError"
      ) {
        return;
      }

      setNotice("Unable to share discussion");
    }
  }

  function resetFilters() {
    setPage(0);
    setSearch("");
    setSort("relevant");
    setShowSaved(false);
  }

  /* =========================
     USER INTERFACE
  ========================= */

  return (
    <section
      aria-label="Recommended discussions"
      aria-busy={loading}
      className="space-y-3 text-(--foreground)"
    >

      {feed === "all" ? (
      <div className="flex justify-end">
        <button
          type="button"
          disabled={loading}
          onClick={refreshFeed}
          aria-label="Refresh recommendations"
          title="Refresh recommendations"
          className="rounded-lg border border-(--border) bg-(--surface) p-2 text-(--accent) hover:bg-(--subtle) disabled:opacity-50"
        >
          <Icon
            name="refresh"
            className={loading ? "animate-spin" : ""}
          />
        </button>

      </div>

      ) : (

      <div className="flex items-center gap-2">

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-(--subtle) text-(--accent)">
          <Icon
            name={isToAnswer ? "message" : "users"}
            size={19}
          />
        </div>

        <div className="min-w-0 flex-1">

          <h2 className="text-lg font-bold tracking-tight">
            {isToAnswer ? "To Answer" : "Like You"}
          </h2>

          <p className="text-[11px] text-(--muted)">
            {isToAnswer
              ? "Share your experience. Help other sellers."
              : "Discover discussions from sellers like you."}
          </p>

        </div>

        <button
          type="button"
          disabled={loading}
          onClick={refreshFeed}
          aria-label="Refresh recommendations"
          title="Refresh recommendations"
          className="rounded-lg border border-(--border) bg-(--surface) p-2 text-(--accent) hover:bg-(--subtle) disabled:opacity-50"
        >
          <Icon
            name="refresh"
            className={loading ? "animate-spin" : ""}
          />
        </button>

      </div>

      )}

      {/* Search */}

      <div className="flex items-center gap-2 rounded-xl border border-(--border) bg-(--surface) px-3 py-2 focus-within:border-(--accent)">

        <Icon
          name="search"
          className="shrink-0 text-(--muted)"
        />

        <input
          type="search"
          aria-label="Search recommended discussions"
          value={search}
          maxLength={500}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          placeholder="Search discussions..."
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-(--muted)"
        />

        {search && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => { setSearch(""); setPage(0); }}
            className="text-(--muted) hover:text-(--foreground)"
          >
            <Icon name="close" size={14} />
          </button>
        )}

        <div className="h-4 border-l border-(--border)" />

        <button
          type="button"
          aria-label="Show saved discussions"
          aria-pressed={showSaved}
          title="Saved discussions"
          onClick={() => {
            setShowSaved((previous) => !previous);
            setPage(0);
          }}
          className={`rounded-md p-1 ${
            showSaved
              ? "bg-(--subtle) text-(--accent)"
              : "text-(--muted) hover:text-(--accent)"
          }`}
        >
          <Icon
            name="bookmark"
            filled={showSaved}
          />
        </button>

      </div>

      {/* Reddit-style sorting */}

      <div className="flex items-center gap-2">

        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">

          {(discover ? sortOptions : [{ value: "relevant" as const, label: "For you" }]).map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={sort === option.value}
              onClick={() => { setSort(option.value); setPage(0); }}
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition ${
                sort === option.value
                  ? "bg-(--ink) text-white"
                  : "text-(--muted) hover:bg-(--subtle)"
              }`}
            >
              {option.label}
            </button>
          ))}

        </div>

        {!loading && !error && (
          <span className="shrink-0 text-[10px] text-(--muted)">
            {filteredQuestions.length} {discover ? "on this page" : "matches"}
          </span>
        )}

      </div>

      {/* Saved filter indicator */}

      {showSaved && (
        <div className="flex items-center justify-between rounded-lg bg-(--subtle) px-3 py-2">

          <span className="flex items-center gap-1.5 text-xs font-medium text-(--accent)">
            <Icon name="bookmark" size={13} />
            Saved recommendations
          </span>

          <button
            type="button"
            onClick={() => { setShowSaved(false); setPage(0); }}
            className="text-xs text-(--muted)"
          >
            Clear
          </button>

        </div>
      )}

      {/* Loading skeleton */}

      {loading && (
        <div role="status" className="space-y-2">

          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="animate-pulse space-y-3 rounded-xl border border-(--border) bg-(--surface) p-3"
            >

              <div className="flex items-center gap-2">

                <div className="h-8 w-8 rounded-full bg-(--subtle)" />

                <div className="space-y-1.5">
                  <div className="h-2 w-28 rounded bg-(--subtle)" />
                  <div className="h-2 w-16 rounded bg-(--subtle)" />
                </div>

              </div>

              <div className="h-4 w-4/5 rounded bg-(--subtle)" />

              <div className="h-2.5 w-full rounded bg-(--subtle)" />

              <div className="h-2.5 w-2/3 rounded bg-(--subtle)" />

              <div className="border-t border-(--border) pt-2">
                <div className="h-5 w-24 rounded-full bg-(--subtle)" />
              </div>

            </div>
          ))}

          <span className="sr-only">
            Loading recommendations
          </span>

        </div>
      )}

      {/* Error state */}

      {!loading && error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3"
        >

          <p className="text-xs text-red-700">
            {error}
          </p>

          <button
            type="button"
            onClick={refreshFeed}
            className="mt-2 text-xs font-semibold text-red-700 underline"
          >
            Try again
          </button>

        </div>
      )}

      {/* Empty state */}

      {!loading &&
        !error &&
        filteredQuestions.length === 0 && (

          <div className="rounded-xl border border-dashed border-(--border) bg-(--surface) p-6 text-center">

            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-(--subtle) text-(--accent)">
              <Icon name="search" size={20} />
            </div>

            <h3 className="mt-2 text-sm font-semibold">
              {search || showSaved
                ? "No matching results"
                : "No recommendations yet"}
            </h3>

            <p className="mt-1 text-xs leading-5 text-(--muted)">
              {search || showSaved
                ? "Try changing your search or filters."
                : "New discussions will appear as the community grows."}
            </p>

            {search || showSaved ? (

              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 rounded-full bg-(--subtle) px-4 py-2 text-xs font-semibold text-(--accent)"
              >
                Clear filters
              </button>

            ) : (

              <Link
                href="/ask"
                className="mt-3 inline-block rounded-full bg-(--ink) px-4 py-2 text-xs font-semibold text-white"
              >
                Ask a question
              </Link>

            )}

          </div>

        )}

      {/* Discussion feed */}

      {!loading &&
        !error &&
        filteredQuestions.map((question) => {
          const score = normalizeScore(
            question.match_score
          );

          const answers = answerCount(
            question.answer_count
          );

          const isSaved = saved.includes(question.id);

          const isExpanded = expanded.includes(
            question.id
          );

          const resolved =
            question.status === "resolved";

          const description =
            question.description || "";

          const reasons = Array.isArray(
            question.match_reasons
          )
            ? Array.from(
                new Set(
                  question.match_reasons.filter(
                    (item) =>
                      typeof item === "string" &&
                      item.trim().length > 0
                  )
                )
              )
            : [];

          const needsAnswer =
            isToAnswer && !resolved;

          const platform =
            question.platform || "Community";

          return (
            <article
              key={question.id}
              className="space-y-2.5 rounded-xl border border-(--border) bg-(--surface) p-3 transition-colors hover:border-[#b8cbb0]"
            >

              {/* Platform and recommendation */}

              <div className="flex items-center gap-2">

                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-(--subtle) text-sm font-bold text-(--accent)">
                  {platform.charAt(0).toUpperCase()}
                </div>

                <div className="min-w-0 flex-1">

                  <div className="flex flex-wrap items-center gap-1 text-xs">

                    <span className="font-semibold">
                      {platform}
                    </span>

                    {question.category && (
                      <>
                        <span className="text-(--muted)">
                          ·
                        </span>

                        <span className="text-(--muted)">
                          {question.category}
                        </span>
                      </>
                    )}

                  </div>

                  <p className="text-[10px] text-(--muted)">
                    {formatDate(question.created_at)}
                  </p>

                </div>

                <div
                  title="Recommendation match score"
                  className="flex shrink-0 items-center gap-1 rounded-full bg-(--subtle) px-2 py-1 text-[10px] font-semibold text-(--accent)"
                >

                  <Icon name="check" size={12} />

                  {score}% match

                </div>

              </div>

              {/* Question title */}

              <Link
                href={`/thread/${question.id}`}
                className="block break-words text-base font-semibold leading-snug tracking-tight text-(--foreground) hover:text-(--accent) hover:underline"
              >
                {question.title}
              </Link>

              {/* Question description */}

              {description && (
                <div>

                  <p
                    className={`whitespace-pre-wrap break-words text-xs leading-5 text-(--muted) ${
                      isExpanded ? "" : "line-clamp-2"
                    }`}
                  >
                    {description}
                  </p>

                  {description.length > 140 && (
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        toggleExpanded(question.id)
                      }
                      className="mt-1 text-[11px] font-semibold text-(--accent) hover:underline"
                    >
                      {isExpanded
                        ? "Show less"
                        : "Read more"}
                    </button>
                  )}

                </div>
              )}

              {/* Topic and status */}

              <div className="flex flex-wrap items-center gap-1.5">

                {question.topic && (
                  <span className="rounded-full bg-(--subtle) px-2 py-1 text-[10px] font-medium text-(--accent)">
                    {question.topic}
                  </span>
                )}

                {resolved ? (
                  <span className="flex items-center gap-1 text-[10px] font-medium text-(--accent)">
                    <Icon name="check" size={12} />
                    Resolved
                  </span>
                ) : answers === 0 ? (
                  <span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-medium text-amber-700">
                    Unanswered
                  </span>
                ) : (
                  <span className="text-[10px] text-(--muted)">
                    {question.status === "open"
                      ? "Open discussion"
                      : question.status || "Discussion"}
                  </span>
                )}

              </div>

              {/* Recommendation explanation */}

              {reasons.length > 0 && (
                <div className="flex items-start gap-1.5">

                  <Icon
                    name="check"
                    size={12}
                    className="mt-0.5 shrink-0 text-(--accent)"
                  />

                  <p className="text-[10px] leading-4 text-(--muted)">
                    {reasons.join(" · ")}
                  </p>

                </div>
              )}

              {/* Reddit-style action bar */}

              <div className="flex flex-wrap items-center gap-1 border-t border-(--border) pt-2">

                <Link
                  href={`/thread/${question.id}`}
                  className="flex items-center gap-1.5 rounded-full bg-(--subtle) px-2.5 py-1.5 text-[11px] font-medium text-(--muted) hover:bg-(--subtle)"
                >

                  <Icon name="message" size={14} />

                  {answers}{" "}
                  {answers === 1
                    ? "answer"
                    : "answers"}

                </Link>

                {/* Bookmark */}

                <button
                  type="button"
                  aria-label={
                    isSaved
                      ? "Remove bookmark"
                      : "Save discussion"
                  }
                  aria-pressed={isSaved}
                  title={isSaved ? "Saved" : "Save"}
                  onClick={() =>
                    toggleSave(question.id)
                  }
                  className={`flex items-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-medium hover:bg-(--subtle) ${
                    isSaved
                      ? "bg-(--subtle) text-(--accent)"
                      : "text-(--muted)"
                  }`}
                >

                  <Icon
                    name="bookmark"
                    size={14}
                    filled={isSaved}
                  />

                  <span className="hidden sm:inline">
                    {isSaved ? "Saved" : "Save"}
                  </span>

                </button>

                {/* Share */}

                <button
                  type="button"
                  aria-label="Share discussion"
                  title="Share discussion"
                  onClick={() =>
                    void shareQuestion(question)
                  }
                  className="flex items-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-medium text-(--muted) hover:bg-(--subtle)"
                >

                  <Icon name="share" size={14} />

                  <span className="hidden sm:inline">
                    Share
                  </span>

                </button>

                {/* Primary action */}

                <Link
                  href={`/thread/${question.id}${
                    needsAnswer ? "#write-answer" : ""
                  }`}
                  className="ml-auto flex items-center gap-1 rounded-full bg-(--ink) px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-(--ink)"
                >

                  {needsAnswer ? "Answer" : "View"}

                  <Icon name="arrow" size={13} />

                </Link>

              </div>

            </article>
          );
        })}

      {/* Pagination is server-side on Discover; Home retains its original feed. */}
      {discover && !loading && !error && (page > 0 || hasMore) && (
        <nav aria-label="Discussion pages" className="flex items-center justify-between gap-2 py-2">
          <button type="button" disabled={page === 0}
            onClick={() => setPage((value) => Math.max(0, value - 1))}
            className="rounded-full border border-(--border) px-3 py-2 text-xs font-medium disabled:opacity-40">
            Previous
          </button>
          <span className="text-xs text-(--muted)">Page {page + 1}</span>
          <button type="button" disabled={!hasMore}
            onClick={() => setPage((value) => value + 1)}
            className="rounded-full border border-(--border) px-3 py-2 text-xs font-medium disabled:opacity-40">
            Next
          </button>
        </nav>
      )}
      {!loading && !error && !hasMore && filteredQuestions.length > 0 && (
        <div className="flex items-center gap-3 py-2">
          <div className="flex-1 border-t border-(--border)" />
          <span className="text-[10px] text-(--muted)">
            {discover ? "End of results" : "You're all caught up"}
          </span>
          <div className="flex-1 border-t border-(--border)" />
        </div>
      )}

      {/* Toast notification */}

      {notice && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-full bg-(--ink) px-4 py-3 text-xs font-medium text-white"
        >

          <span>{notice}</span>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotice("")}
          >
            <Icon name="close" size={14} />
          </button>

        </div>
      )}

    </section>
  );
}
