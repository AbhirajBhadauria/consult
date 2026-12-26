import ThemeToggle from "../components/ThemeToggle";
import "./LibraryTheme.css";
import { useEffect, useState } from "react";
import Link from "@/lib/routing";
import { useRouter } from "@/lib/routing";

import {
  BookOpen,
  Search,
  Plus,
  Home,
  Users,
  UserRound,
  MessageSquare,
  ThumbsUp,
  CheckCircle2,
  ArrowRight,
  ArrowUpRight,
  RefreshCw,
  SlidersHorizontal,
  Clock,
  X,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Menu,
  CircleAlert,
  Share2,
  Lightbulb,
} from "lucide-react";

import { supabase } from "@/lib/supabase";

/* =========================
   TYPES
========================= */

type Question = {
  id: string;
  title: string;
  description: string;
  platform: string | null;
  category: string | null;
  topic: string | null;
  status: string;
  answer_count: number;
  helpful_count: number;
  accepted_solution: string | null;
  created_at: string;
  solution_date: string | null;
};

type Status = "all" | "open" | "resolved";
type Sort = "latest" | "popular" | "discussed";

/* =========================
   CONSTANTS
========================= */

const PAGE_SIZE = 12;

const platforms = [
  "Meesho",
  "Amazon",
  "Flipkart",
  "Shopify",
  "Other",
];

const topics = [
  "Shipping",
  "Returns and RTO",
  "Payments",
  "GST and Tax",
  "Product Listing",
  "Marketing",
  "Account Issues",
  "Other",
];

const navigation = [
  {
    label: "Community",
    href: "/home",
    icon: Home,
  },
  {
    label: "Discover",
    href: "/matching",
    icon: Users,
  },
  {
    label: "Knowledge Library",
    href: "/library",
    icon: BookOpen,
  },
  {
    label: "My Profile",
    href: "/onboarding",
    icon: UserRound,
  },
];

const statusTabs: {
  value: Status;
  label: string;
}[] = [
  {
    value: "all",
    label: "All discussions",
  },
  {
    value: "resolved",
    label: "Resolved",
  },
  {
    value: "open",
    label: "Open",
  },
];

const selectClass =
  "min-w-0 rounded-lg border border-(--border) bg-(--surface) px-3 py-2 text-xs font-medium text-(--foreground) outline-none focus:border-(--accent)";

const cardClass =
  "rounded-xl border border-(--border) bg-(--surface)";

const actionClass =
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-(--muted) transition hover:bg-(--subtle) hover:text-(--foreground)";

/* =========================
   HELPERS
========================= */

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getFreshness(value: string | null) {
  if (!value) return null;

  const time = new Date(value).getTime();

  if (Number.isNaN(time)) return null;

  const days = Math.max(
    0,
    Math.floor((Date.now() - time) / 86400000)
  );

  if (days <= 30) {
    return {
      label: "Recent solution",
      style: "text-green-700",
    };
  }

  if (days <= 90) {
    return {
      label: "31–90 days old",
      style: "text-amber-700",
    };
  }

  return {
    label: "Older solution · verify details",
    style: "text-gray-500",
  };
}

function getErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Unable to load discussions. Please try again.";
}

/* =========================
   LOADING SKELETON
========================= */

function QuestionSkeleton() {
  return (
    <div
      aria-hidden="true"
      className={`${cardClass} animate-pulse space-y-3 p-4`}
    >
      <div className="flex gap-2">
        <div className="h-3 w-16 rounded bg-gray-200" />
        <div className="h-3 w-24 rounded bg-gray-100" />
      </div>

      <div className="h-5 w-4/5 rounded bg-gray-200" />

      <div className="space-y-2">
        <div className="h-3 w-full rounded bg-gray-100" />
        <div className="h-3 w-3/4 rounded bg-gray-100" />
      </div>

      <div className="flex gap-3 border-t border-gray-100 pt-3">
        <div className="h-7 w-20 rounded-full bg-gray-100" />
        <div className="h-7 w-24 rounded-full bg-gray-100" />
      </div>
    </div>
  );
}

/* =========================
   QUESTION CARD
========================= */

function QuestionCard({
  question,
  saved,
  onSave,
  onShare,
}: {
  question: Question;
  saved: boolean;
  onSave: () => void;
  onShare: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const resolved = question.status === "resolved";

  const freshness = getFreshness(
    question.solution_date
  );

  const description = question.description || "";

  const solution = question.accepted_solution || "";

  const href = `/thread/${question.id}`;

  return (
    <article
      className={`${cardClass} overflow-hidden transition-colors hover:border-[#b8c9b0]`}
    >

      <div className="space-y-2.5 p-3 sm:p-4">

        {/* QUESTION METADATA */}

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">

          <span className="font-semibold text-(--accent)">
            {question.platform || "Community"}
          </span>

          {question.topic && (
            <>
              <span className="text-gray-300">·</span>

              <span className="text-(--muted)">
                {question.topic}
              </span>
            </>
          )}

          <span className="text-gray-300">·</span>

          <span className="text-(--muted)">
            {formatDate(question.created_at)}
          </span>

          <span
            className={`ml-auto inline-flex items-center gap-1 font-medium ${
              resolved
                ? "text-green-700"
                : "text-amber-700"
            }`}
          >
            {resolved && (
              <CheckCircle2 size={13} />
            )}

            {resolved ? "Resolved" : "Open"}
          </span>

        </div>

        {/* QUESTION TITLE */}

        <Link
          href={href}
          className="group flex items-start justify-between gap-2"
        >
          <h2 className="min-w-0 break-words text-[17px] font-semibold leading-snug tracking-tight text-(--foreground) group-hover:text-(--accent) sm:text-lg">
            {question.title}
          </h2>

          <ArrowUpRight
            size={17}
            className="mt-0.5 shrink-0 text-(--muted) group-hover:text-(--accent)"
          />
        </Link>

        {/* QUESTION DESCRIPTION */}

        {description && (
          <div>
            <p
              className={`whitespace-pre-wrap break-words text-[13px] leading-6 text-[#64756a] ${
                expanded ? "" : "line-clamp-2"
              }`}
            >
              {description}
            </p>

            {description.length > 160 && (
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() =>
                  setExpanded((previous) => !previous)
                }
                className="mt-1 text-xs font-medium text-(--accent) hover:underline"
              >
                {expanded ? "Show less" : "Read more"}
              </button>
            )}
          </div>
        )}

        {/* ACCEPTED SOLUTION */}

        {solution && (
          <div className="rounded-r-lg border-l-[3px] border-(--accent) bg-(--subtle) px-3 py-2.5">

            <div className="flex flex-wrap items-center gap-2">

              <span className="flex items-center gap-1.5 text-xs font-semibold text-(--accent)">
                <CheckCircle2 size={15} />
                Accepted answer
              </span>

              {freshness && (
                <span
                  className={`text-[10px] ${freshness.style}`}
                >
                  · {freshness.label}
                </span>
              )}

            </div>

            <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap break-words text-[13px] leading-6 text-(--muted)">
              {solution}
            </p>

            <Link
              href={href}
              className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-(--accent) hover:underline"
            >
              Read full answer
              <ArrowRight size={13} />
            </Link>

          </div>
        )}

      </div>

      {/* REDDIT-STYLE ACTION BAR */}

      <div className="flex flex-wrap items-center gap-1 border-t border-(--border) px-2 py-2 sm:px-3">

        <Link
          href={href}
          className={actionClass}
          title="View helpful votes in discussion"
        >
          <ThumbsUp size={15} />
          {question.helpful_count ?? 0}
          <span className="hidden sm:inline">
            helpful
          </span>
        </Link>

        <Link
          href={href}
          className={actionClass}
        >
          <MessageSquare size={15} />

          {question.answer_count ?? 0}

          <span>
            {question.answer_count === 1
              ? "answer"
              : "answers"}
          </span>
        </Link>

        <button
          type="button"
          onClick={onShare}
          className={actionClass}
          aria-label="Share discussion"
        >
          <Share2 size={15} />

          <span className="hidden sm:inline">
            Share
          </span>
        </button>

        <button
          type="button"
          onClick={onSave}
          aria-pressed={saved}
          aria-label={
            saved
              ? "Remove saved discussion"
              : "Save discussion"
          }
          className={`${actionClass} ${
            saved ? "text-(--accent)" : ""
          }`}
        >
          <Bookmark
            size={16}
            fill={saved ? "currentColor" : "none"}
          />
        </button>

        <Link
          href={href}
          className="ml-auto rounded-full bg-(--subtle) px-3 py-1.5 text-xs font-semibold text-(--foreground) transition hover:bg-(--subtle)"
        >
          {resolved ? "View" : "Answer"}
        </Link>

      </div>

    </article>
  );
}

/* =========================
   MAIN LIBRARY PAGE
========================= */

export default function LibraryPage() {
  const router = useRouter();

  const [questions, setQuestions] =
    useState<Question[]>([]);

  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");

  const [platform, setPlatform] = useState("all");
  const [topic, setTopic] = useState("all");

  const [status, setStatus] =
    useState<Status>("all");

  const [sort, setSort] =
    useState<Sort>("latest");

  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showFilters, setShowFilters] =
    useState(false);

  const [mobileMenu, setMobileMenu] =
    useState(false);

  const [saved, setSaved] = useState<string[]>([]);
  const [storageKey, setStorageKey] = useState("");
  const [notice, setNotice] = useState("");

  /* =========================
     DEBOUNCED SEARCH
  ========================= */

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(search.trim());
      setPage(0);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [search]);

  /* =========================
     LOAD DATABASE QUESTIONS
  ========================= */

  useEffect(() => {
    let active = true;

    async function loadLibrary() {
      setLoading(true);
      setError("");

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (!active) return;

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        setStorageKey(
          `consult-library-saved-${user.id}`
        );

        const { data, error: fetchError } =
          await supabase.rpc(
            "get_library_questions",
            {
              p_search: query,
              p_platform: platform,
              p_topic: topic,
              p_status: status,
              p_sort: sort,
              p_limit: PAGE_SIZE + 1,
              p_offset: page * PAGE_SIZE,
            }
          );

        if (!active) return;

        if (fetchError) {
          throw fetchError;
        }

        const rows = Array.isArray(data)
          ? (data as unknown as Question[])
          : [];

        setQuestions(rows.slice(0, PAGE_SIZE));

        setHasMore(rows.length > PAGE_SIZE);

        setLoading(false);

      } catch (err) {
        if (!active) return;

        setQuestions([]);
        setHasMore(false);
        setError(getErrorMessage(err));
        setLoading(false);
      }
    }

    void loadLibrary();

    return () => {
      active = false;
    };

  }, [
    query,
    platform,
    topic,
    status,
    sort,
    page,
    refresh,
    router,
  ]);

  /* =========================
     RESTORE SAVED DISCUSSIONS
  ========================= */

  useEffect(() => {
    if (!storageKey) return;

    const timer = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem(storageKey);

        const parsed: unknown = raw
          ? JSON.parse(raw)
          : [];

        setSaved(
          Array.isArray(parsed)
            ? parsed.filter(
                (item): item is string =>
                  typeof item === "string"
              )
            : []
        );

      } catch {
        setSaved([]);
      }
    }, 0);

    return () => window.clearTimeout(timer);

  }, [storageKey]);

  /* =========================
     NOTIFICATION TIMER
  ========================= */

  useEffect(() => {
    if (!notice) return;

    const timer = window.setTimeout(() => {
      setNotice("");
    }, 2500);

    return () => window.clearTimeout(timer);

  }, [notice]);

  /* =========================
     BOOKMARK DISCUSSION
  ========================= */

  function toggleSave(id: string) {
    const exists = saved.includes(id);

    const next = exists
      ? saved.filter((item) => item !== id)
      : [...saved, id];

    setSaved(next);

    try {
      if (storageKey) {
        localStorage.setItem(
          storageKey,
          JSON.stringify(next)
        );
      }

      setNotice(
        exists
          ? "Discussion removed from saved items."
          : "Discussion saved on this device."
      );

    } catch {
      setNotice("Saved for this session only.");
    }
  }

  /* =========================
     SHARE DISCUSSION
  ========================= */

  async function shareQuestion(id: string) {
    const url =
      `${window.location.origin}/thread/${id}`;

    try {
      await navigator.clipboard.writeText(url);

      setNotice("Discussion link copied.");

    } catch {
      setNotice("Unable to copy the link.");
    }
  }

  /* =========================
     FILTERS
  ========================= */

  function clearFilters() {
    setSearch("");
    setQuery("");
    setPlatform("all");
    setTopic("all");
    setStatus("all");
    setSort("latest");
    setPage(0);
  }

  function chooseTopic(value: string) {
    setTopic(value);
    setPage(0);
    setMobileMenu(false);
  }

  function changePage(nextPage: number) {
    setPage(Math.max(0, nextPage));

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  const hasFilters =
    search.trim().length > 0 ||
    platform !== "all" ||
    topic !== "all" ||
    status !== "all" ||
    sort !== "latest";

  const filterCount =
    Number(platform !== "all") +
    Number(topic !== "all") +
    Number(sort !== "latest");

  const searching = search.trim() !== query;

  /* =========================
     MAIN INTERFACE
  ========================= */

  return (
    <div className="consult-library min-h-screen bg-(--subtle) text-(--foreground)">

      {/* GLOBAL HEADER */}

      <header className="sticky top-0 z-40 border-b border-(--border) bg-(--background) backdrop-blur-md">

        <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-3 px-3 sm:px-5">

          <button
            type="button"
            aria-label="Toggle navigation"
            aria-expanded={mobileMenu}
            onClick={() =>
              setMobileMenu((previous) => !previous)
            }
            className="rounded-lg p-1.5 text-(--muted) hover:bg-(--subtle) lg:hidden"
          >
            {mobileMenu ? (
              <X size={21} />
            ) : (
              <Menu size={21} />
            )}
          </button>

          <Link
            href="/home"
            className="shrink-0 text-[27px] font-semibold leading-none tracking-[-0.07em]"
          >
            consult
            <span className="text-(--accent)">.</span>
          </Link>

          <nav
            aria-label="Main navigation"
            className="ml-5 hidden items-center gap-1 md:flex"
          >

            {navigation.slice(0, 3).map((item) => {
              const Icon = item.icon;

              const active =
                item.href === "/library";

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={
                    active ? "page" : undefined
                  }
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium ${
                    active
                      ? "bg-(--subtle) text-(--accent)"
                      : "text-(--muted) hover:bg-(--subtle)"
                  }`}
                >
                  <Icon size={16} />

                  {item.href === "/library"
                    ? "Library"
                    : item.label}
                </Link>
              );
            })}

          </nav>

          <div className="ml-auto flex items-center gap-2">
              <ThemeToggle />


            <Link
              href="/ask"
              className="flex items-center gap-1 rounded-full bg-(--ink) px-3 py-2 text-xs font-semibold text-white hover:bg-(--ink) sm:px-4"
            >
              <Plus size={16} />

              <span className="hidden sm:inline">
                Ask question
              </span>

              <span className="sm:hidden">
                Ask
              </span>
            </Link>

            <Link
              href="/onboarding"
              aria-label="My profile"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-(--subtle) text-(--accent)"
            >
              <UserRound size={18} />
            </Link>

          </div>

        </div>

        {/* MOBILE MENU */}

        {mobileMenu && (
          <nav
            aria-label="Mobile navigation"
            className="space-y-1 border-t border-(--border) bg-(--surface) p-3 lg:hidden"
          >
            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenu(false)}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm ${
                    item.href === "/library"
                      ? "bg-(--subtle) font-semibold text-(--accent)"
                      : "text-(--muted) hover:bg-(--subtle)"
                  }`}
                >
                  <Icon size={17} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}

      </header>

      {/* =========================
          RESPONSIVE PAGE GRID
      ========================= */}

      <div className="mx-auto grid max-w-[1440px] items-start gap-4 px-3 py-3 sm:px-5 lg:grid-cols-[195px_minmax(0,1fr)] xl:grid-cols-[205px_minmax(0,1fr)_245px]">

        {/* =========================
            LEFT SIDEBAR
        ========================= */}

        <aside className="hidden lg:sticky lg:top-[68px] lg:block">

          <div className="border-r border-(--border) pr-3">

            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-(--muted)">
              Workspace
            </p>

            <nav
              aria-label="Workspace"
              className="space-y-1"
            >
              {navigation.map((item) => {
                const Icon = item.icon;

                const active =
                  item.href === "/library";

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={
                      active ? "page" : undefined
                    }
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium ${
                      active
                        ? "bg-(--subtle) font-semibold text-(--foreground)"
                        : "text-(--muted) hover:bg-(--subtle)"
                    }`}
                  >
                    <Icon
                      size={17}
                      className="shrink-0"
                    />

                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="my-3 border-t border-(--border)" />

            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-(--muted)">
              Explore topics
            </p>

            <div className="space-y-0.5">

              {["all", ...topics].map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={topic === item}
                  onClick={() => chooseTopic(item)}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs ${
                    topic === item
                      ? "bg-(--subtle) font-semibold text-(--foreground)"
                      : "text-(--muted) hover:bg-(--subtle)"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      topic === item
                        ? "bg-(--accent)"
                        : "bg-[#c7d2c4]"
                    }`}
                  />

                  {item === "all"
                    ? "All topics"
                    : item}
                </button>
              ))}

            </div>

            <div className="my-3 border-t border-(--border)" />

            <p className="px-3 text-[10px] leading-5 text-(--muted)">
              Consult · Seller Community
            </p>

          </div>

        </aside>

        {/* =========================
            CENTER FEED
        ========================= */}

        <main className="mx-auto w-full min-w-0 max-w-3xl space-y-3">

          {/* COMPACT PAGE HEADING */}

          <div className="flex items-center justify-between gap-3">

            <div>

              <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">
                Knowledge Library
              </h1>

              <p className="mt-1 text-xs leading-5 text-(--muted)">
                Real questions. Practical answers.
              </p>

            </div>

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-(--subtle) text-(--accent)">
              <BookOpen size={22} />
            </div>

          </div>

          {/* SEARCH BAR */}

          <div className="flex items-center gap-2">

            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-(--border) bg-(--surface) px-3 transition focus-within:border-(--accent)">

              <Search
                size={18}
                className="shrink-0 text-(--muted)"
              />

              <input
                type="search"
                value={search}
                maxLength={200}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                aria-label="Search questions and solutions"
                placeholder="Search questions and solutions..."
                className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
              />

              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearch("");
                    setQuery("");
                    setPage(0);
                  }}
                  className="rounded-full p-1 text-(--muted) hover:bg-(--subtle)"
                >
                  <X size={15} />
                </button>
              )}

            </div>

            <button
              type="button"
              aria-expanded={showFilters}
              onClick={() =>
                setShowFilters((previous) => !previous)
              }
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2.5 text-xs font-medium ${
                showFilters || filterCount > 0
                  ? "border-(--accent) bg-(--subtle) text-(--accent)"
                  : "border-(--border) bg-(--surface) text-(--muted)"
              }`}
            >
              <SlidersHorizontal size={16} />

              <span className="hidden sm:inline">
                Filters
              </span>

              {filterCount > 0 && (
                <span>{filterCount}</span>
              )}
            </button>

          </div>

          {/* COLLAPSIBLE FILTER PANEL */}

          {showFilters && (
            <section className={`${cardClass} p-3`}>

              <div className="mb-2 flex items-center justify-between">

                <h2 className="text-xs font-semibold">
                  Filter discussions
                </h2>

                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-medium text-(--accent) hover:underline"
                >
                  Reset all
                </button>

              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">

                <select
                  value={platform}
                  aria-label="Marketplace"
                  onChange={(event) => {
                    setPlatform(event.target.value);
                    setPage(0);
                  }}
                  className={selectClass}
                >
                  <option value="all">
                    All marketplaces
                  </option>

                  {platforms.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>

                <select
                  value={topic}
                  aria-label="Topic"
                  onChange={(event) =>
                    chooseTopic(event.target.value)
                  }
                  className={selectClass}
                >
                  <option value="all">
                    All topics
                  </option>

                  {topics.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>

                <select
                  value={sort}
                  aria-label="Sort discussions"
                  onChange={(event) => {
                    setSort(event.target.value as Sort);
                    setPage(0);
                  }}
                  className={`${selectClass} col-span-2 sm:col-span-1`}
                >
                  <option value="latest">
                    Latest
                  </option>

                  <option value="popular">
                    Most helpful
                  </option>

                  <option value="discussed">
                    Most discussed
                  </option>
                </select>

              </div>

            </section>
          )}

          {/* ACTIVE FILTER CHIPS */}

          {(platform !== "all" || topic !== "all") && (
            <div className="flex flex-wrap items-center gap-1.5">

              {platform !== "all" && (
                <button
                  type="button"
                  onClick={() => {
                    setPlatform("all");
                    setPage(0);
                  }}
                  className="flex items-center gap-1 rounded-full bg-(--subtle) px-2.5 py-1 text-[11px] text-(--accent)"
                >
                  {platform}
                  <X size={12} />
                </button>
              )}

              {topic !== "all" && (
                <button
                  type="button"
                  onClick={() => chooseTopic("all")}
                  className="flex items-center gap-1 rounded-full bg-(--subtle) px-2.5 py-1 text-[11px] text-(--accent)"
                >
                  {topic}
                  <X size={12} />
                </button>
              )}

            </div>
          )}

          {/* UNDERLINE STATUS TABS */}

          <div
            role="group"
            aria-label="Discussion status"
            className="flex items-center gap-3 border-b border-(--border) sm:gap-5"
          >

            {statusTabs.map((tab) => (
              <button
                key={tab.value}
                type="button"
                aria-pressed={status === tab.value}
                onClick={() => {
                  setStatus(tab.value);
                  setPage(0);
                }}
                className={`relative whitespace-nowrap px-0.5 py-2.5 text-xs font-semibold sm:text-sm ${
                  status === tab.value
                    ? "text-(--foreground)"
                    : "text-(--muted) hover:text-(--accent)"
                }`}
              >
                {tab.label}

                <span
                  className={`absolute inset-x-0 bottom-0 h-0.5 rounded-full ${
                    status === tab.value
                      ? "bg-(--accent)"
                      : "bg-transparent"
                  }`}
                />
              </button>
            ))}

            <button
              type="button"
              aria-label="Refresh library"
              disabled={loading || searching}
              onClick={() =>
                setRefresh((previous) => previous + 1)
              }
              className="ml-auto rounded-lg p-2 text-(--muted) hover:bg-(--subtle) disabled:opacity-40"
            >
              <RefreshCw
                size={16}
                className={
                  loading ? "animate-spin" : ""
                }
              />
            </button>

          </div>

          {/* RESULTS INFORMATION */}

          {!loading && !searching && !error && (
            <div className="flex items-center justify-between gap-2 px-0.5">

              <p className="text-[11px] text-(--muted)">
                {questions.length}{" "}
                {questions.length === 1
                  ? "discussion"
                  : "discussions"}{" "}
                on this page
              </p>

              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-[11px] font-medium text-(--accent) hover:underline"
                >
                  Clear filters
                </button>
              )}

            </div>
          )}

          {/* LOADING STATE */}

          {(loading || searching) && (
            <div
              role="status"
              aria-label="Loading discussions"
              className="space-y-2"
            >
              {[0, 1, 2].map((item) => (
                <QuestionSkeleton key={item} />
              ))}
            </div>
          )}

          {/* ERROR STATE */}

          {!loading && !searching && error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4"
            >
              <div className="flex items-start gap-2 text-sm text-red-700">

                <CircleAlert
                  size={18}
                  className="shrink-0"
                />

                <p className="break-words">
                  {error}
                </p>

              </div>

              <button
                type="button"
                onClick={() =>
                  setRefresh((previous) => previous + 1)
                }
                className="mt-3 text-xs font-semibold text-red-700 underline"
              >
                Try again
              </button>
            </div>
          )}

          {/* EMPTY STATE */}

          {!loading &&
            !searching &&
            !error &&
            questions.length === 0 && (

              <section className={`${cardClass} p-8 text-center`}>

                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-(--subtle) text-(--accent)">
                  <Search size={24} />
                </div>

                <h2 className="mt-3 text-base font-semibold">
                  No discussions found
                </h2>

                <p className="mt-1 text-xs leading-5 text-(--muted)">
                  Try different keywords or explore
                  another topic.
                </p>

                <div className="mt-4 flex flex-wrap justify-center gap-2">

                  <button
                    type="button"
                    onClick={clearFilters}
                    className="rounded-full border border-(--border) px-4 py-2 text-xs font-semibold"
                  >
                    Clear filters
                  </button>

                  <Link
                    href="/ask"
                    className="rounded-full bg-(--ink) px-4 py-2 text-xs font-semibold text-white"
                  >
                    Ask a question
                  </Link>

                </div>

              </section>
            )}

          {/* REAL QUESTION FEED */}

          {!loading && !searching && !error && (
            <div className="space-y-2">

              {questions.map((question) => (
                <QuestionCard
                  key={question.id}
                  question={question}
                  saved={saved.includes(question.id)}
                  onSave={() =>
                    toggleSave(question.id)
                  }
                  onShare={() =>
                    void shareQuestion(question.id)
                  }
                />
              ))}

            </div>
          )}

          {/* PAGINATION */}

          {!loading &&
            !searching &&
            !error &&
            (page > 0 || hasMore) && (

              <div className="flex items-center justify-between gap-2 py-2">

                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => changePage(page - 1)}
                  className="flex items-center gap-1 rounded-full border border-(--border) bg-(--surface) px-3 py-2 text-xs font-medium hover:bg-(--subtle) disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={15} />
                  Previous
                </button>

                <span className="text-xs font-medium text-(--muted)">
                  Page {page + 1}
                </span>

                <button
                  type="button"
                  disabled={!hasMore}
                  onClick={() => changePage(page + 1)}
                  className="flex items-center gap-1 rounded-full border border-(--border) bg-(--surface) px-3 py-2 text-xs font-medium hover:bg-(--subtle) disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={15} />
                </button>

              </div>
            )}

          {/* MOBILE TOPIC EXPLORER */}

          <section className={`${cardClass} p-3 lg:hidden`}>

            <h2 className="mb-2 text-xs font-semibold">
              Explore topics
            </h2>

            <div className="flex flex-wrap gap-1.5">

              {topics.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={topic === item}
                  onClick={() =>
                    chooseTopic(
                      topic === item ? "all" : item
                    )
                  }
                  className={`rounded-full border px-2.5 py-1.5 text-[11px] ${
                    topic === item
                      ? "border-(--accent) bg-(--subtle) text-(--accent)"
                      : "border-(--border) text-(--muted)"
                  }`}
                >
                  {item}
                </button>
              ))}

            </div>

          </section>

          <footer className="border-t border-(--border) py-3 text-center text-[10px] text-(--muted)">
            Consult · Built for sellers.
          </footer>

        </main>

        {/* =========================
            RIGHT SIDEBAR
        ========================= */}

        <aside className="hidden space-y-3 xl:sticky xl:top-[68px] xl:block">

          {/* ABOUT LIBRARY */}

          <section className={`${cardClass} overflow-hidden`}>

            <div className="flex items-center gap-2 border-b border-(--border) bg-(--subtle) px-3 py-3">

              <BookOpen
                size={18}
                className="text-(--accent)"
              />

              <h2 className="text-sm font-semibold">
                About the library
              </h2>

            </div>

            <div className="space-y-3 p-3">

              <p className="text-xs leading-5 text-(--muted)">
                Explore real questions and practical
                solutions shared by online sellers.
              </p>

              <div className="border-t border-(--border)" />

              <button
                type="button"
                onClick={() => {
                  setStatus("resolved");
                  setPage(0);
                }}
                className="flex w-full items-center gap-2 text-left text-xs font-medium text-(--accent) hover:underline"
              >
                <CheckCircle2 size={16} />

                <span className="flex-1">
                  Browse resolved questions
                </span>

                <ArrowRight size={13} />
              </button>

              <button
                type="button"
                onClick={() => {
                  setStatus("open");
                  setPage(0);
                }}
                className="flex w-full items-center gap-2 text-left text-xs font-medium text-(--muted) hover:text-(--accent)"
              >
                <MessageSquare size={16} />

                <span className="flex-1">
                  Help other sellers
                </span>

                <ArrowRight size={13} />
              </button>

            </div>

          </section>

          {/* SOLUTION FRESHNESS */}

          <section className={`${cardClass} p-3`}>

            <div className="flex items-center gap-2">

              <Clock
                size={17}
                className="text-(--accent)"
              />

              <h2 className="text-xs font-semibold">
                Solution freshness
              </h2>

            </div>

            <div className="mt-3 space-y-2.5">

              {[
                {
                  title: "Recent",
                  description: "Within 30 days",
                  color: "bg-green-600",
                },
                {
                  title: "Older",
                  description: "31–90 days ago",
                  color: "bg-amber-500",
                },
                {
                  title: "Verify details",
                  description: "More than 90 days old",
                  color: "bg-gray-400",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-2"
                >

                  <span
                    className={`mt-1 h-2 w-2 shrink-0 rounded-full ${item.color}`}
                  />

                  <div>

                    <p className="text-xs font-medium">
                      {item.title}
                    </p>

                    <p className="mt-0.5 text-[11px] text-(--muted)">
                      {item.description}
                    </p>

                  </div>

                </div>
              ))}

            </div>

            <p className="mt-3 border-t border-(--border) pt-3 text-[11px] leading-5 text-(--muted)">
              Marketplace policies can change.
              Verify important information before
              applying older solutions.
            </p>

          </section>

          {/* ASK COMMUNITY */}

          <section className="rounded-xl bg-(--ink) p-4 text-white">

            <Lightbulb
              size={22}
              className="text-(--gold)"
            />

            <h2 className="mt-2 text-base font-semibold">
              Can&apos;t find an answer?
            </h2>

            <p className="mt-1 text-xs leading-5 text-green-100">
              Get practical advice from the seller
              community.
            </p>

            <Link
              href="/ask"
              className="mt-3 flex items-center justify-center gap-2 rounded-full bg-(--subtle) px-3 py-2.5 text-xs font-semibold text-(--foreground) hover:bg-(--subtle)"
            >
              Ask a question
              <ArrowRight size={14} />
            </Link>

          </section>

          <div className="px-1 text-[10px] leading-5 text-(--muted)">
            Built for sellers.
            <br />
            Powered by community.
          </div>

        </aside>

      </div>

      {/* TOAST NOTIFICATION */}

      {notice && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 flex w-max max-w-[calc(100%-24px)] -translate-x-1/2 items-center gap-2 rounded-xl bg-(--ink) px-4 py-3 text-xs text-white"
        >

          <span>{notice}</span>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotice("")}
          >
            <X size={15} />
          </button>

        </div>
      )}

    </div>
  );
}
