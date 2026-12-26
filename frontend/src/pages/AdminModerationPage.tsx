import { useEffect, useState } from "react";
import Link from "@/lib/routing";

import {
  ShieldCheck,
  ShieldAlert,
  Users,
  UserCog,
  MessageSquare,
  MessagesSquare,
  CheckCircle2,
  Clock,
  ThumbsUp,
  TrendingUp,
  RefreshCw,
  ArrowUpRight,
  ArrowRight,
  LayoutDashboard,
  Search,
  BookOpen,
  Home,
  Menu,
  X,
} from "lucide-react";

import { supabase } from "@/lib/supabase";

// TYPES

type RecentQuestion = {
  id: string;
  title: string;
  platform: string | null;
  topic: string | null;
  status: string;
  created_at: string;
};

type DashboardData = {
  total_sellers: number;
  total_questions: number;
  total_answers: number;
  resolved_questions: number;
  open_questions: number;
  total_votes: number;
  new_sellers: number;
  new_questions: number;
  recent_questions: RecentQuestion[];
};

// CONSTANTS

const card =
  "rounded-xl border border-(--border) bg-(--surface)";

const button =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-(--border) bg-(--surface) px-3 py-2 text-xs font-semibold transition hover:bg-(--subtle) disabled:opacity-50";

const navigation = [
  {
    label: "Overview",
    href: "/admin",
    icon: LayoutDashboard,
  },
  {
    label: "User management",
    href: "/admin/users",
    icon: UserCog,
  },
  {
    label: "Moderation",
    href: "/admin/moderation",
    icon: ShieldAlert,
  },
  {
    label: "Community",
    href: "/home",
    icon: Home,
  },
  {
    label: "Knowledge Library",
    href: "/library",
    icon: BookOpen,
  },
];

// HELPERS

function number(value: unknown) {
  const result = Number(value);

  return Number.isFinite(result)
    ? Math.max(0, Math.floor(result))
    : 0;
}

function formatNumber(value: number) {
  return value.toLocaleString("en-IN");
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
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

  return "Unable to load the dashboard.";
}

// SIDEBAR

function Sidebar({
  onNavigate,
}: {
  onNavigate?: () => void;
}) {
  return (
    <nav className="space-y-1">

      <p className="px-3 pb-2 pt-2 text-[10px] font-bold uppercase tracking-widest text-gray-400">
        Workspace
      </p>

      {navigation.map((item, index) => {
        const Icon = item.icon;
        const active = item.href === "/admin";

        return (
          <div key={item.href}>

            {index === 3 && (
              <div className="mb-2 mt-4 border-t border-(--border) pt-3">
                <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-gray-400">
                  Community
                </p>
              </div>
            )}

            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium transition ${
                active
                  ? "bg-[#e8efe4] font-semibold text-(--foreground)"
                  : "text-gray-600 hover:bg-(--subtle)"
              }`}
            >
              <Icon size={17} />
              {item.label}
            </Link>

          </div>
        );
      })}

    </nav>
  );
}

// STATUS LABEL

function StatusLabel({
  status,
}: {
  status: string;
}) {
  const resolved = status === "resolved";
  const open = status === "open";

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${
        resolved
          ? "bg-green-50 text-green-700"
          : open
            ? "bg-amber-50 text-amber-700"
            : "bg-gray-100 text-gray-600"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          resolved
            ? "bg-green-600"
            : open
              ? "bg-amber-500"
              : "bg-gray-400"
        }`}
      />

      {resolved
        ? "Resolved"
        : open
          ? "Open"
          : status || "Unknown"}
    </span>
  );
}

// RESOLUTION CHART

function ResolutionChart({
  rate,
}: {
  rate: number;
}) {
  const circumference = 2 * Math.PI * 40;

  const offset =
    circumference - (rate / 100) * circumference;

  return (
    <div
      role="img"
      aria-label={`${rate.toFixed(1)} percent resolved`}
      className="relative h-24 w-24 shrink-0"
    >
      <svg
        viewBox="0 0 100 100"
        className="h-full w-full -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="50"
          cy="50"
          r="40"
          fill="none"
          stroke="#edf3e8"
          strokeWidth="9"
        />

        <circle
          cx="50"
          cy="50"
          r="40"
          fill="none"
          stroke="#34785a"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold tracking-tight">
          {rate.toFixed(0)}%
        </span>

        <span className="text-[9px] text-gray-400">
          Resolved
        </span>
      </div>
    </div>
  );
}

// MAIN PAGE

export default function AdminPage() {
  const [dashboard, setDashboard] =
    useState<DashboardData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [platform, setPlatform] = useState("all");

  const [mobileMenu, setMobileMenu] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [updatedAt, setUpdatedAt] = useState("");

  // FETCH DASHBOARD

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const { data, error: fetchError } =
          await supabase.rpc("get_admin_dashboard");

        if (!active) return;

        if (fetchError) {
          throw fetchError;
        }

        const result = Array.isArray(data)
          ? data[0]
          : data;

        if (
          !result ||
          typeof result !== "object" ||
          Array.isArray(result)
        ) {
          throw new Error("Invalid dashboard response.");
        }

        const row = result as unknown as DashboardData;

        setDashboard({
          total_sellers: number(row.total_sellers),
          total_questions: number(row.total_questions),
          total_answers: number(row.total_answers),
          resolved_questions: number(row.resolved_questions),
          open_questions: number(row.open_questions),
          total_votes: number(row.total_votes),
          new_sellers: number(row.new_sellers),
          new_questions: number(row.new_questions),

          recent_questions: Array.isArray(row.recent_questions)
            ? row.recent_questions.filter(
                (item) =>
                  item &&
                  typeof item.id === "string" &&
                  typeof item.title === "string"
              )
            : [],
        });

        setError("");

        setUpdatedAt(
          new Date().toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
          })
        );

      } catch (err) {
        if (!active) return;

        setDashboard(null);
        setError(getErrorMessage(err));

      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadDashboard();

    return () => {
      active = false;
    };
  }, [refresh]);

  function refreshDashboard() {
    if (loading) return;

    setLoading(true);
    setError("");
    setRefresh((previous) => previous + 1);
  }

  // STATISTICS

  const totalQuestions =
    dashboard?.total_questions ?? 0;

  const resolvedQuestions =
    dashboard?.resolved_questions ?? 0;

  const resolutionRate =
    totalQuestions > 0
      ? Math.min(
          100,
          (resolvedQuestions / totalQuestions) * 100
        )
      : 0;

  const stats = [
    {
      label: "Registered sellers",
      value: dashboard?.total_sellers ?? 0,
      icon: Users,
    },
    {
      label: "Questions",
      value: totalQuestions,
      icon: MessageSquare,
    },
    {
      label: "Answers",
      value: dashboard?.total_answers ?? 0,
      icon: MessagesSquare,
    },
    {
      label: "Resolved",
      value: resolvedQuestions,
      icon: CheckCircle2,
    },
    {
      label: "Open discussions",
      value: dashboard?.open_questions ?? 0,
      icon: Clock,
    },
    {
      label: "Helpful votes",
      value: dashboard?.total_votes ?? 0,
      icon: ThumbsUp,
    },
  ];

  // FILTER QUESTIONS

  const questions =
    dashboard?.recent_questions ?? [];

  const platforms = Array.from(
    new Set(
      questions
        .map((question) => question.platform)
        .filter(
          (value): value is string =>
            typeof value === "string" &&
            value.trim().length > 0
        )
    )
  ).sort();

  const query = search.trim().toLowerCase();

  const filteredQuestions = questions
    .filter((question) => {
      const matchesSearch = [
        question.title,
        question.platform,
        question.topic,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);

      const matchesStatus =
        status === "all" ||
        question.status === status;

      const matchesPlatform =
        platform === "all" ||
        question.platform === platform;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPlatform
      );
    })
    .sort(
      (a, b) =>
        (new Date(b.created_at).getTime() || 0) -
        (new Date(a.created_at).getTime() || 0)
    );

  const visibleQuestions = showAll
    ? filteredQuestions
    : filteredQuestions.slice(0, 5);

  function resetFilters() {
    setSearch("");
    setStatus("all");
    setPlatform("all");
    setShowAll(false);
  }

  // INTERFACE

  return (
    <div className="min-h-screen bg-(--subtle) text-(--foreground)">

      {/* TOP NAVIGATION */}

      <header className="sticky top-0 z-40 border-b border-white/10 bg-(--ink) text-white">

        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">

          <div className="flex items-center gap-3">

            <button
              type="button"
              aria-label="Toggle navigation"
              aria-expanded={mobileMenu}
              onClick={() =>
                setMobileMenu((previous) => !previous)
              }
              className="rounded-lg p-1.5 hover:bg-white/10 lg:hidden"
            >
              {mobileMenu
                ? <X size={20} />
                : <Menu size={20} />}
            </button>

            <Link
              href="/admin"
              className="text-3xl font-semibold tracking-tighter"
            >
              consult
              <span className="text-(--gold)">.</span>
            </Link>

            <span className="hidden border-l border-white/20 pl-3 text-xs text-white/60 sm:block">
              Admin console
            </span>

          </div>

          <div className="flex items-center gap-3">

            <Link
              href="/home"
              className="hidden items-center gap-1.5 text-xs text-white/70 hover:text-white sm:flex"
            >
              Community
              <ArrowUpRight size={14} />
            </Link>

            <div className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-[11px] font-medium">

              <ShieldCheck
                size={15}
                className="text-(--gold)"
              />

              Admin

            </div>

          </div>

        </div>

        {/* MOBILE MENU */}

        {mobileMenu && (
          <div className="border-t border-(--border) bg-(--surface) p-3 text-(--foreground) lg:hidden">
            <Sidebar
              onNavigate={() => setMobileMenu(false)}
            />
          </div>
        )}

      </header>

      {/* MAIN LAYOUT */}

      <div className="mx-auto grid max-w-[1440px] items-start lg:grid-cols-[210px_minmax(0,1fr)]">

        {/* DESKTOP SIDEBAR */}

        <aside className="sticky top-14 hidden h-[calc(100vh-56px)] flex-col border-r border-(--border) bg-(--surface) p-3 lg:flex">

          <Sidebar />

          <div className="mt-auto border-t border-(--border) px-2 pt-4">

            <div className="flex items-center gap-2">

              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-(--subtle) text-(--accent)">
                <ShieldCheck size={20} />
              </div>

              <div>
                <p className="text-xs font-semibold">
                  Consult Admin
                </p>

                <p className="text-[10px] text-gray-400">
                  Management workspace
                </p>
              </div>

            </div>

          </div>

        </aside>

        {/* MAIN DASHBOARD */}

        <main className="min-w-0 space-y-3 p-3 sm:p-5">

          {/* PAGE TITLE */}

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div>

              <p className="mb-1 text-[10px] font-medium uppercase tracking-wider text-gray-400">
                Administration
              </p>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Overview
              </h1>

              <p className="mt-1 text-xs text-gray-500">
                Monitor and manage your seller community.
              </p>

            </div>

            <div className="flex items-center gap-3">

              {updatedAt && !loading && !error && (
                <span className="hidden text-[10px] text-gray-400 md:inline">
                  Updated {updatedAt}
                </span>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={refreshDashboard}
                className={button}
              >
                <RefreshCw
                  size={15}
                  className={loading ? "animate-spin" : ""}
                />

                {loading ? "Loading..." : "Refresh"}
              </button>

            </div>

          </div>

          {/* ERROR */}

          {error && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
            >
              <p className="break-words">{error}</p>

              <button
                type="button"
                onClick={refreshDashboard}
                disabled={loading}
                className="shrink-0 font-semibold underline"
              >
                Retry
              </button>
            </div>
          )}

          {/* UNIFIED STATISTICS PANEL */}

          <section
            aria-label="Community statistics"
            aria-busy={loading}
            className={`${card} overflow-hidden`}
          >

            <div className="flex items-center justify-between border-b border-(--border) px-4 py-3">

              <h2 className="text-sm font-bold">
                Community statistics
              </h2>

              <span className="text-[10px] text-gray-400">
                All time
              </span>

            </div>

            <div className="grid grid-cols-2 gap-px bg-(--subtle) md:grid-cols-3 2xl:grid-cols-6">

              {stats.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="min-w-0 bg-(--surface) p-3 sm:p-4"
                  >

                    <div className="flex items-center gap-2">

                      <Icon
                        size={16}
                        className="shrink-0 text-(--accent)"
                      />

                      <p className="text-[11px] font-medium text-gray-500">
                        {item.label}
                      </p>

                    </div>

                    {loading ? (
                      <div className="mt-3 h-8 w-20 animate-pulse rounded bg-gray-100" />
                    ) : (
                      <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
                        {dashboard && !error
                          ? formatNumber(item.value)
                          : "—"}
                      </p>
                    )}

                  </div>
                );
              })}

            </div>

          </section>

          {/* PERFORMANCE */}

          <div className="grid gap-3 md:grid-cols-2">

            {/* RESOLUTION */}

            <section className={`${card} p-4`}>

              <div className="flex items-center justify-between">

                <h2 className="text-sm font-bold">
                  Resolution rate
                </h2>

                <CheckCircle2
                  size={17}
                  className="text-(--accent)"
                />

              </div>

              {loading ? (
                <div className="mt-3 h-24 animate-pulse rounded-lg bg-gray-100" />
              ) : dashboard && !error ? (

                <div className="mt-3 flex items-center gap-4">

                  <ResolutionChart rate={resolutionRate} />

                  <div className="min-w-0 flex-1 space-y-3">

                    <div className="flex items-center justify-between gap-2">

                      <div className="flex items-center gap-2 text-xs text-gray-500">

                        <span className="h-2 w-2 rounded-full bg-(--accent)" />

                        Resolved

                      </div>

                      <span className="text-sm font-bold">
                        {formatNumber(resolvedQuestions)}
                      </span>

                    </div>

                    <div className="flex items-center justify-between gap-2">

                      <div className="flex items-center gap-2 text-xs text-gray-500">

                        <span className="h-2 w-2 rounded-full bg-[#dce4d8]" />

                        Not resolved

                      </div>

                      <span className="text-sm font-bold">
                        {formatNumber(
                          Math.max(
                            0,
                            totalQuestions - resolvedQuestions
                          )
                        )}
                      </span>

                    </div>

                    <div className="flex justify-between border-t border-(--border) pt-2 text-xs">

                      <span className="text-gray-500">
                        Total questions
                      </span>

                      <span className="font-semibold">
                        {formatNumber(totalQuestions)}
                      </span>

                    </div>

                  </div>

                </div>

              ) : (
                <p className="py-10 text-center text-xs text-gray-400">
                  Statistics unavailable
                </p>
              )}

            </section>

            {/* WEEKLY ACTIVITY */}

            <section className={`${card} p-4`}>

              <div className="flex items-center justify-between gap-2">

                <div className="flex items-center gap-2">

                  <TrendingUp
                    size={17}
                    className="text-(--accent)"
                  />

                  <h2 className="text-sm font-bold">
                    Weekly activity
                  </h2>

                </div>

                <span className="text-[10px] text-gray-400">
                  Last 7 days
                </span>

              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">

                {[
                  {
                    label: "New sellers",
                    value: dashboard?.new_sellers ?? 0,
                    icon: Users,
                  },
                  {
                    label: "New questions",
                    value: dashboard?.new_questions ?? 0,
                    icon: MessageSquare,
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.label}
                      className="rounded-lg bg-(--subtle) p-3"
                    >

                      <Icon
                        size={17}
                        className="text-(--accent)"
                      />

                      <p className="mt-2 text-2xl font-bold tabular-nums">
                        {loading
                          ? "..."
                          : dashboard && !error
                            ? formatNumber(item.value)
                            : "—"}
                      </p>

                      <p className="mt-1 text-[11px] text-gray-500">
                        {item.label}
                      </p>

                    </div>
                  );
                })}

              </div>

            </section>

          </div>

          {/* QUICK MANAGEMENT */}

          <div className="grid gap-2 sm:grid-cols-2">

            {[
              {
                title: "Manage sellers",
                description: "Manage accounts and posting access",
                href: "/admin/users",
                icon: UserCog,
              },
              {
                title: "Moderate content",
                description: "Review questions and answers",
                href: "/admin/moderation",
                icon: ShieldAlert,
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-center gap-3 rounded-xl border border-(--border) bg-(--subtle) p-3 transition hover:border-(--accent)"
                >

                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-(--surface) text-(--accent)">
                    <Icon size={19} />
                  </div>

                  <div className="min-w-0 flex-1">

                    <h2 className="text-xs font-bold">
                      {item.title}
                    </h2>

                    <p className="mt-1 text-[10px] text-gray-500">
                      {item.description}
                    </p>

                  </div>

                  <ArrowRight
                    size={16}
                    className="shrink-0 text-(--accent) transition group-"
                  />

                </Link>
              );
            })}

          </div>

          {/* RECENT DISCUSSIONS */}

          <section className={`${card} overflow-hidden`}>

            <div className="flex items-center justify-between gap-3 px-4 py-3">

              <div>

                <h2 className="text-sm font-bold">
                  Recent discussions
                </h2>

                <p className="mt-1 text-[11px] text-gray-400">
                  Latest community activity
                </p>

              </div>

              <Link
                href="/admin/moderation"
                className="inline-flex items-center gap-1.5 rounded-lg bg-(--subtle) px-3 py-2 text-xs font-semibold text-(--accent) hover:bg-[#dce8d8]"
              >
                <ShieldAlert size={14} />
                Moderate
              </Link>

            </div>

            {/* SEARCH AND FILTERS */}

            <div className="flex flex-col gap-2 px-4 pb-3 sm:flex-row">

              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-(--border) bg-(--subtle) px-3 focus-within:border-(--accent)">

                <Search
                  size={16}
                  className="shrink-0 text-gray-400"
                />

                <input
                  type="search"
                  value={search}
                  aria-label="Search discussions"
                  placeholder="Search discussions..."
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setShowAll(false);
                  }}
                  className="min-w-0 flex-1 bg-transparent py-2.5 text-xs outline-none"
                />

                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearch("");
                      setShowAll(false);
                    }}
                    className="text-gray-400 hover:text-(--foreground)"
                  >
                    <X size={15} />
                  </button>
                )}

              </div>

              <div className="grid grid-cols-2 gap-2">

                <select
                  value={platform}
                  aria-label="Filter platform"
                  onChange={(event) => {
                    setPlatform(event.target.value);
                    setShowAll(false);
                  }}
                  className="min-w-0 rounded-lg border border-(--border) bg-(--surface) px-3 py-2 text-xs outline-none focus:border-(--accent)"
                >
                  <option value="all">
                    All platforms
                  </option>

                  {platforms.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}

                </select>

                <select
                  value={status}
                  aria-label="Filter status"
                  onChange={(event) => {
                    setStatus(event.target.value);
                    setShowAll(false);
                  }}
                  className="min-w-0 rounded-lg border border-(--border) bg-(--surface) px-3 py-2 text-xs outline-none focus:border-(--accent)"
                >
                  <option value="all">
                    All statuses
                  </option>

                  <option value="open">
                    Open
                  </option>

                  <option value="resolved">
                    Resolved
                  </option>

                </select>

              </div>

            </div>

            {/* LIST HEADER */}

            <div className="hidden grid-cols-[minmax(0,1fr)_100px_100px_90px_20px] gap-3 border-y border-(--border) bg-(--subtle) px-4 py-2 text-[10px] font-semibold uppercase tracking-wide text-gray-400 md:grid">

              <span>Discussion</span>
              <span>Platform</span>
              <span>Status</span>
              <span>Date</span>
              <span />

            </div>

            {/* LOADING */}

            {loading && (
              <div
                role="status"
                aria-label="Loading discussions"
                className="divide-y divide-[#edf0eb]"
              >

                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="flex animate-pulse items-center gap-3 p-4"
                  >
                    <div className="h-9 w-9 rounded-lg bg-gray-100" />

                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-2/3 rounded bg-gray-200" />
                      <div className="h-2 w-1/3 rounded bg-gray-100" />
                    </div>

                    <div className="h-5 w-16 rounded-full bg-gray-100" />
                  </div>
                ))}

              </div>
            )}

            {/* DISCUSSIONS */}

            {!loading && !error && dashboard && (

              <div className="divide-y divide-[#edf0eb] border-t border-(--border) md:border-t-0">

                {visibleQuestions.map((question) => (

                  <Link
                    key={question.id}
                    href={`/thread/${question.id}`}
                    className="group flex items-center gap-3 px-4 py-3 transition hover:bg-(--subtle) md:grid md:grid-cols-[minmax(0,1fr)_100px_100px_90px_20px]"
                  >

                    <div className="flex min-w-0 flex-1 items-center gap-3">

                      <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-(--subtle) text-sm font-bold text-(--accent) sm:flex">
                        {(question.platform || "O")
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <div className="min-w-0">

                        <h3 className="line-clamp-2 break-words text-xs font-semibold leading-5 group-hover:text-(--accent) sm:text-sm">
                          {question.title}
                        </h3>

                        <p className="mt-0.5 text-[10px] text-gray-400">

                          <span className="md:hidden">
                            {question.platform || "Other"} ·{" "}
                          </span>

                          {question.topic || "General"}

                        </p>

                      </div>

                    </div>

                    <span className="hidden truncate text-xs text-gray-500 md:block">
                      {question.platform || "Other"}
                    </span>

                    <div className="shrink-0">
                      <StatusLabel status={question.status} />
                    </div>

                    <span className="hidden whitespace-nowrap text-[10px] text-gray-400 md:block">
                      {formatDate(question.created_at)}
                    </span>

                    <ArrowUpRight
                      size={16}
                      className="shrink-0 text-gray-400 group-hover:text-(--accent)"
                    />

                  </Link>

                ))}

                {/* EMPTY STATE */}

                {filteredQuestions.length === 0 && (

                  <div className="px-4 py-10 text-center">

                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-(--subtle) text-(--accent)">
                      <MessageSquare size={22} />
                    </div>

                    <h3 className="mt-3 text-sm font-bold">
                      No discussions found
                    </h3>

                    <p className="mt-1 text-xs text-gray-500">
                      Try changing your search or filters.
                    </p>

                    <button
                      type="button"
                      onClick={resetFilters}
                      className={`${button} mt-3`}
                    >
                      Clear filters
                    </button>

                  </div>

                )}

              </div>

            )}

            {!loading && error && (
              <p className="border-t border-(--border) py-8 text-center text-xs text-gray-400">
                Discussions unavailable. Refresh to try again.
              </p>
            )}

            {/* LIST FOOTER */}

            {!loading && !error && dashboard && (

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-(--border) px-4 py-3">

                <p className="text-[11px] text-gray-400">
                  Showing {visibleQuestions.length} of{" "}
                  {filteredQuestions.length} discussions
                </p>

                {filteredQuestions.length > 5 && (

                  <button
                    type="button"
                    onClick={() =>
                      setShowAll((previous) => !previous)
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-(--accent) hover:underline"
                  >
                    {showAll
                      ? "Show fewer"
                      : "View all discussions"}

                    <ArrowRight size={14} />
                  </button>

                )}

              </div>

            )}

          </section>

          {/* FOOTER */}

          <footer className="flex flex-wrap items-center justify-between gap-2 px-1 py-2 text-[10px] text-gray-400">

            <span>
              Consult · Administration Console
            </span>

            <Link
              href="/home"
              className="inline-flex items-center gap-1 text-(--accent)"
            >
              Return to community
              <ArrowUpRight size={12} />
            </Link>

          </footer>

        </main>

      </div>

    </div>
  );
}
