import { useEffect, useState } from "react";
import Link from "@/lib/routing";
import { supabase } from "@/lib/supabase";

type Question = {
  id: string;
  title: string;
  description: string;
  platform: string;
  category: string;
  topic: string;
  display_name: string;
  status: string;
  answer_count: number;
  me_too_count: number;
  created_at: string;
};

type FeedTab = "all" | "answer" | "like" | "saved";

const tabs: { value: FeedTab; label: string }[] = [
  { value: "all", label: "All posts" },
  { value: "answer", label: "To answer" },
  { value: "like", label: "Like you" },
  { value: "saved", label: "Saved" },
];

function timeAgo(date: string) {
  const timestamp = new Date(date).getTime();

  if (Number.isNaN(timestamp)) return "";

  const minutes = Math.max(
    0,
    Math.floor((Date.now() - timestamp) / 60000)
  );

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) {
    return `${Math.floor(minutes / 60)}h ago`;
  }

  return `${Math.floor(minutes / 1440)}d ago`;
}

export default function QuestionFeed({
  platform,
  category,
}: {
  platform: string;
  category: string;
}) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [tab, setTab] = useState<FeedTab>("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("latest");
  const [platformFilter, setPlatformFilter] = useState("all");
  const [saved, setSaved] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [refresh, setRefresh] = useState(0);

  // Fetch questions from Supabase

  useEffect(() => {
    let active = true;

    async function loadQuestions() {
      try {
        const { data, error } =
          await supabase.rpc("get_questions");

        if (!active) return;

        if (error) {
          setMessage(error.message);
          return;
        }

        const rows = Array.isArray(data)
          ? (data as unknown as Question[])
          : [];

        setQuestions(rows);
        setMessage("");

      } catch {
        if (active) {
          setMessage("Unable to load discussions.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadQuestions();

    return () => {
      active = false;
    };
  }, [refresh]);

  // Restore saved posts

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = localStorage.getItem(
          "consult-saved-questions"
        );

        if (!stored) return;

        const parsed: unknown = JSON.parse(stored);

        if (Array.isArray(parsed)) {
          setSaved(
            parsed.filter(
              (item): item is string =>
                typeof item === "string"
            )
          );
        }
      } catch {
        // Continue without saved posts.
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  // Automatically dismiss notifications

  useEffect(() => {
    if (!notice) return;

    const timer = window.setTimeout(() => {
      setNotice("");
    }, 2500);

    return () => window.clearTimeout(timer);
  }, [notice]);

  // Refresh feed

  function refreshFeed() {
    setLoading(true);
    setMessage("");
    setRefresh((previous) => previous + 1);
  }

  // Save or remove a question

  function toggleSave(id: string) {
    const exists = saved.includes(id);

    const next = exists
      ? saved.filter((item) => item !== id)
      : [...saved, id];

    setSaved(next);

    try {
      localStorage.setItem(
        "consult-saved-questions",
        JSON.stringify(next)
      );

      setNotice(
        exists ? "Removed from saved posts" : "Question saved"
      );
    } catch {
      setNotice("Bookmark updated for this session only.");
    }
  }

  // Expand question description

  function toggleExpanded(id: string) {
    setExpanded((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }

  // Share question

  async function shareQuestion(id: string) {
    try {
      const url = `${window.location.origin}/thread/${id}`;

      await navigator.clipboard.writeText(url);

      setNotice("Discussion link copied");
    } catch {
      setNotice("Unable to copy discussion link.");
    }
  }

  // Available platforms

  const platforms = Array.from(
    new Set(
      questions
        .map((q) => q.platform)
        .filter(Boolean)
    )
  ).sort();

  // Filter questions

  const query = search.trim().toLowerCase();

  const filtered = questions.filter((q) => {
    if (tab === "answer" && q.status !== "open") {
      return false;
    }

    if (tab === "like") {
      const samePlatform =
        Boolean(platform) && q.platform === platform;

      const sameCategory =
        Boolean(category) && q.category === category;

      if (!samePlatform && !sameCategory) {
        return false;
      }
    }

    if (tab === "saved" && !saved.includes(q.id)) {
      return false;
    }

    if (
      platformFilter !== "all" &&
      q.platform !== platformFilter
    ) {
      return false;
    }

    const text = [
      q.title,
      q.description,
      q.topic,
      q.platform,
      q.category,
      q.display_name,
    ]
      .join(" ")
      .toLowerCase();

    return text.includes(query);
  });

  // Sort questions

  filtered.sort((a, b) => {
    if (sort === "popular") {
      return (b.me_too_count || 0) - (a.me_too_count || 0);
    }

    if (sort === "discussed") {
      return (b.answer_count || 0) - (a.answer_count || 0);
    }

    if (sort === "unanswered") {
      return (a.answer_count || 0) - (b.answer_count || 0);
    }

    return (
      new Date(b.created_at).getTime() -
      new Date(a.created_at).getTime()
    );
  });

  const actionClass =
    "rounded-full px-3 py-2 text-xs font-medium text-(--muted) transition-colors hover:bg-(--subtle) hover:text-(--foreground)";

  return (
    <section className="mx-auto mt-6 max-w-3xl text-(--foreground)">

      {/* Community heading */}

      <div className="mb-5 flex items-center justify-between gap-3">

        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Community
          </h2>

          <p className="mt-1 text-xs text-gray-500">
            Ask. Learn. Grow together.
          </p>
        </div>

        <Link
          href="/ask"
          className="shrink-0 rounded-full bg-(--ink) px-4 py-2.5 text-xs font-semibold text-white hover:bg-(--ink)"
        >
          + Ask question
        </Link>

      </div>

      {/* Quick composer */}

      <div className="rounded-xl border border-(--border) bg-(--surface) p-4">

        <div className="flex items-center gap-3">

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--ink) text-sm font-bold text-(--gold)">
            C.
          </div>

          <Link
            href="/ask"
            className="min-w-0 flex-1 rounded-full border border-[#e1e6df] bg-(--subtle) px-4 py-3 text-sm text-gray-500 transition-colors hover:border-green-700 hover:bg-(--surface)"
          >
            What do you need help with?
          </Link>

        </div>

        <p className="mt-3 text-center text-xs text-gray-500">
          Ask publicly or anonymously.
        </p>

      </div>

      {/* Feed tabs */}

      <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-2">

        {tabs.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={tab === item.value}
            onClick={() => setTab(item.value)}
            className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-semibold transition-colors ${
              tab === item.value
                ? "bg-(--ink) text-white"
                : "bg-[#edf1e9] text-(--muted) hover:bg-[#dce7d6]"
            }`}
          >
            {item.label}

            {item.value === "saved" &&
              saved.length > 0 && (
                <span className="ml-1">
                  {saved.length}
                </span>
              )}
          </button>
        ))}

      </div>

      {/* Search */}

      <div className="mt-3 flex items-center gap-2 rounded-full border border-(--border) bg-(--surface) px-4 py-3 focus-within:border-green-700">

        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="shrink-0 text-gray-500"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m16 16 5 5" />
        </svg>

        <input
          aria-label="Search discussions"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search discussions..."
          className="w-full min-w-0 bg-transparent text-sm outline-none"
        />

        {search && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setSearch("")}
            className="text-lg text-gray-500"
          >
            ×
          </button>
        )}

      </div>

      {/* Filters */}

      <div className="mt-3 flex flex-wrap items-center gap-2">

        <select
          aria-label="Sort discussions"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-full border border-(--border) bg-(--surface) px-3 py-2 text-xs font-medium outline-none"
        >
          <option value="latest">Latest</option>
          <option value="popular">Popular</option>
          <option value="discussed">Most discussed</option>
          <option value="unanswered">Fewest answers</option>
        </select>

        <select
          aria-label="Filter by platform"
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value)}
          className="rounded-full border border-(--border) bg-(--surface) px-3 py-2 text-xs font-medium outline-none"
        >
          <option value="all">All platforms</option>

          {platforms.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <button
          type="button"
          disabled={loading}
          onClick={refreshFeed}
          className="ml-auto rounded-full px-3 py-2 text-xs font-medium text-gray-500 hover:bg-(--subtle) disabled:opacity-40"
        >
          ↻ Refresh
        </button>

      </div>

      {/* Personalized feed */}

      {tab === "like" && (
        <div className="mt-4 rounded-xl bg-(--subtle) p-4">

          <p className="text-sm font-semibold">
            Sellers like you
          </p>

          <p className="mt-1 text-xs text-(--muted)">
            Discussions matching your platform or business category.
          </p>

        </div>
      )}

      {/* Loading skeletons */}

      {loading && (
        <div
          role="status"
          aria-label="Loading discussions"
          className="mt-5 space-y-3"
        >
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="animate-pulse rounded-xl border border-(--border) bg-(--surface) p-5"
            >

              <div className="flex items-center gap-3">

                <div className="h-10 w-10 rounded-full bg-gray-100" />

                <div className="flex-1 space-y-2">
                  <div className="h-3 w-28 rounded bg-gray-100" />
                  <div className="h-2 w-20 rounded bg-gray-100" />
                </div>

              </div>

              <div className="mt-5 h-5 w-4/5 rounded bg-gray-100" />
              <div className="mt-4 h-3 w-full rounded bg-gray-100" />
              <div className="mt-2 h-3 w-3/4 rounded bg-gray-100" />

              <div className="mt-5 flex gap-3">
                <div className="h-8 w-24 rounded-full bg-gray-100" />
                <div className="h-8 w-20 rounded-full bg-gray-100" />
              </div>

            </div>
          ))}
        </div>
      )}

      {/* Error message */}

      {!loading && message && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 p-5"
        >

          <p className="text-sm font-semibold text-red-800">
            Unable to load discussions
          </p>

          <p className="mt-2 text-xs text-red-700">
            {message}
          </p>

          <button
            type="button"
            onClick={refreshFeed}
            className="mt-4 rounded-full bg-(--surface) px-4 py-2 text-xs font-semibold text-red-700"
          >
            Try again
          </button>

        </div>
      )}

      {/* Empty state */}

      {!loading && !message && filtered.length === 0 && (
        <div className="mt-5 rounded-xl border border-(--border) bg-(--surface) px-6 py-14 text-center">

          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-(--subtle) text-xl">
            {tab === "saved" ? "☆" : "?"}
          </div>

          <h3 className="mt-4 font-bold">
            {tab === "saved"
              ? "No saved posts yet"
              : "No discussions found"}
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            {tab === "saved"
              ? "Save useful questions to revisit later."
              : "Try another search or change your filters."}
          </p>

          <button
            type="button"
            onClick={() => {
              setTab("all");
              setSearch("");
              setPlatformFilter("all");
              setSort("latest");
            }}
            className="mt-5 rounded-full bg-(--ink) px-5 py-2.5 text-xs font-semibold text-white"
          >
            Explore all posts
          </button>

        </div>
      )}

      {/* Real question feed */}

      {!loading && !message && (
        <div className="mt-5 space-y-3">

          {filtered.length > 0 && (
            <p className="px-1 text-xs text-gray-500">
              {filtered.length}{" "}
              {filtered.length === 1
                ? "discussion"
                : "discussions"}
            </p>
          )}

          {filtered.map((q) => {
            const isSaved = saved.includes(q.id);
            const isExpanded = expanded.includes(q.id);
            const name = q.display_name || "Seller";
            const description = q.description || "";

            return (
              <article
                key={q.id}
                className="rounded-xl border border-(--border) bg-(--surface) p-4 transition-colors hover:border-[#a7bba0] sm:p-5"
              >

                {/* Author */}

                <div className="flex items-center gap-3">

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e7eee2] text-sm font-bold text-(--accent)">
                    {name.charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">

                    <div className="flex flex-wrap items-center gap-2">

                      <p className="break-words text-sm font-semibold">
                        {name}
                      </p>

                      <span className="text-xs text-gray-500">
                        {timeAgo(q.created_at)}
                      </span>

                    </div>

                    <p className="mt-1 text-xs text-gray-500">
                      {[q.platform, q.category]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>

                  </div>

                  {/* Bookmark */}

                  <button
                    type="button"
                    aria-label={
                      isSaved ? "Remove bookmark" : "Save question"
                    }
                    aria-pressed={isSaved}
                    onClick={() => toggleSave(q.id)}
                    className={`rounded-full p-2 transition-colors ${
                      isSaved
                        ? "bg-(--subtle) text-(--accent)"
                        : "text-gray-400 hover:bg-gray-100"
                    }`}
                  >

                    <svg
                      width="19"
                      height="19"
                      viewBox="0 0 24 24"
                      fill={isSaved ? "currentColor" : "none"}
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M6 4h12v17l-6-4-6 4z" />
                    </svg>

                  </button>

                </div>

                {/* Topic and status */}

                <div className="mt-4 flex flex-wrap items-center gap-2">

                  {q.topic && (
                    <span className="rounded-md bg-(--subtle) px-2.5 py-1 text-xs font-medium text-(--accent)">
                      {q.topic}
                    </span>
                  )}

                  {q.status === "resolved" && (
                    <span className="text-xs font-medium text-green-700">
                      ✓ Resolved
                    </span>
                  )}

                </div>

                {/* Question title */}

                <Link
                  href={`/thread/${q.id}`}
                  className="mt-3 block"
                >
                  <h3 className="break-words text-lg font-bold leading-snug tracking-tight hover:text-(--accent) sm:text-xl">
                    {q.title}
                  </h3>
                </Link>

                {/* Question description */}

                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-(--muted)">
                  {isExpanded || description.length <= 200
                    ? description
                    : `${description.slice(0, 200)}...`}
                </p>

                {description.length > 200 && (
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleExpanded(q.id)}
                    className="mt-2 text-xs font-semibold text-(--accent) hover:underline"
                  >
                    {isExpanded ? "Show less" : "Read more"}
                  </button>
                )}

                {/* Social actions */}

                <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-(--border) pt-3">

                  <Link
                    href={`/thread/${q.id}`}
                    className="rounded-full bg-(--subtle) px-3 py-2 text-xs font-semibold hover:bg-[#dce7d6]"
                  >
                    ↑ {q.me_too_count || 0} Me too
                  </Link>

                  <Link
                    href={`/thread/${q.id}#answers`}
                    className={actionClass}
                  >
                    {q.answer_count || 0}{" "}
                    {q.answer_count === 1 ? "Answer" : "Answers"}
                  </Link>

                  <button
                    type="button"
                    onClick={() => shareQuestion(q.id)}
                    className={actionClass}
                  >
                    Share ↗
                  </button>

                  <Link
                    href={`/thread/${q.id}`}
                    className="ml-auto rounded-full border border-(--border) px-4 py-2 text-xs font-semibold transition-colors hover:border-[#102e25] hover:bg-(--ink) hover:text-white"
                  >
                    {q.status === "open" ? "Answer" : "View"} →
                  </Link>

                </div>

              </article>
            );
          })}

        </div>
      )}

      {/* End of feed */}

      {!loading && !message && filtered.length > 0 && (
        <div className="py-10 text-center">

          <p className="text-xs text-gray-500">
            You are all caught up.
          </p>

          <Link
            href="/ask"
            className="mt-3 inline-block text-xs font-semibold text-(--accent) hover:underline"
          >
            Start a new discussion →
          </Link>

        </div>
      )}

      {/* Notification */}

      {notice && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-4 rounded-xl bg-(--ink) px-5 py-3 text-sm text-white"
        >

          <span>{notice}</span>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotice("")}
            className="text-lg text-white"
          >
            ×
          </button>

        </div>
      )}

    </section>
  );
}
