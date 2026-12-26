import { useEffect, useState } from "react";
import Link from "@/lib/routing";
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

// STYLES

const cardClass =
  "rounded-xl border border-(--border) bg-(--surface)";

const buttonClass =
  "rounded-lg border border-(--border) bg-(--surface) px-3 py-2 text-xs font-semibold transition hover:bg-(--subtle) disabled:opacity-50";

const navigation = [
  { label: "Overview", href: "/admin", icon: "dashboard" },
  { label: "Seller accounts", href: "/admin/users", icon: "users" },
  { label: "Community", href: "/home", icon: "home" },
  { label: "Knowledge Library", href: "/library", icon: "book" },
];

// ICONS — NO EXTERNAL LIBRARY

function Icon({
  name,
  size = 18,
  className = "",
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const paths: Record<string, string> = {
    dashboard:
      "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    users:
      "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75",
    home:
      "M3 10l9-7 9 7v11h-6v-7H9v7H3z",
    book:
      "M12 7c-3-3-7-3-10-2v15c4-1 7-1 10 2 3-3 6-3 10-2V5c-3-1-7-1-10 2z M12 7v15",
    message:
      "M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l2-5a8.5 8.5 0 1 1 15-3.5z",
    check:
      "M22 11.1V12a10 10 0 1 1-5.9-9.1 M22 4L12 14l-3-3",
    clock:
      "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20 M12 6v6l4 2",
    vote:
      "M7 10v11H3V10z M7 10l5-8c3 0 3 3 2 7h5a2 2 0 0 1 2 2l-2 8a2 2 0 0 1-2 2H7",
    search:
      "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14 M16 16l5 5",
    refresh:
      "M20 7v5h-5 M4 17v-5h5 M5 8a8 8 0 0 1 13-3l2 3 M4 16l2 3a8 8 0 0 0 13-3",
    arrow:
      "M7 17L17 7 M7 7h10v10",
    right:
      "M5 12h14 M13 6l6 6-6 6",
    shield:
      "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z M9 12l2 2 4-4",
    menu:
      "M4 6h16 M4 12h16 M4 18h16",
    close:
      "M6 6l12 12 M18 6L6 18",
    trend:
      "M3 17l6-6 4 4 8-9 M15 6h6v6",
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={paths[name] || paths.dashboard} />
    </svg>
  );
}

// HELPERS

function formatNumber(value: number) {
  return value.toLocaleString("en-IN");
}

function safeNumber(value: unknown) {
  const number = Number(value);

  return Number.isFinite(number)
    ? Math.max(0, Math.floor(number))
    : 0;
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

  return "Unable to load dashboard.";
}

function StatusLabel({ status }: { status: string }) {
  const resolved = status === "resolved";
  const open = status === "open";

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ${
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

      {resolved ? "Resolved" : open ? "Open" : status || "Unknown"}
    </span>
  );
}

// MAIN COMPONENT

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
  const [lastUpdated, setLastUpdated] = useState("");

  // LOAD REAL DATABASE DATA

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

        // Supports object and single-row array responses.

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

        const normalized: DashboardData = {
          total_sellers: safeNumber(row.total_sellers),
          total_questions: safeNumber(row.total_questions),
          total_answers: safeNumber(row.total_answers),
          resolved_questions: safeNumber(row.resolved_questions),
          open_questions: safeNumber(row.open_questions),
          total_votes: safeNumber(row.total_votes),
          new_sellers: safeNumber(row.new_sellers),
          new_questions: safeNumber(row.new_questions),

          recent_questions: Array.isArray(row.recent_questions)
            ? row.recent_questions.filter(
                (question) =>
                  question &&
                  typeof question.id === "string" &&
                  typeof question.title === "string"
              )
            : [],
        };

        setDashboard(normalized);
        setError("");

        setLastUpdated(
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

  // COMMUNITY STATISTICS

  const totalQuestions = dashboard?.total_questions ?? 0;
  const resolvedQuestions = dashboard?.resolved_questions ?? 0;

  const resolutionRate =
    totalQuestions > 0
      ? Math.min(100, (resolvedQuestions / totalQuestions) * 100)
      : 0;

  const stats = [
    {
      label: "Registered sellers",
      value: dashboard?.total_sellers ?? 0,
      icon: "users",
    },
    {
      label: "Total questions",
      value: totalQuestions,
      icon: "message",
    },
    {
      label: "Community answers",
      value: dashboard?.total_answers ?? 0,
      icon: "message",
    },
    {
      label: "Resolved discussions",
      value: resolvedQuestions,
      icon: "check",
    },
    {
      label: "Open discussions",
      value: dashboard?.open_questions ?? 0,
      icon: "clock",
    },
    {
      label: "Helpful votes",
      value: dashboard?.total_votes ?? 0,
      icon: "vote",
    },
  ];

  // DISCUSSION FILTERS

  const questions = dashboard?.recent_questions ?? [];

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
        status === "all" || question.status === status;

      const matchesPlatform =
        platform === "all" || question.platform === platform;

      return matchesSearch && matchesStatus && matchesPlatform;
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

      {/* HEADER */}

      <header className="sticky top-0 z-40 border-b border-[#29483c] bg-(--ink) text-white">

        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">

          <div className="flex items-center gap-3">

            <button
              type="button"
              aria-label="Toggle navigation"
              aria-expanded={mobileMenu}
              onClick={() => setMobileMenu(!mobileMenu)}
              className="rounded-lg p-1.5 hover:bg-white/10 lg:hidden"
            >
              <Icon name={mobileMenu ? "close" : "menu"} />
            </button>

            <Link
              href="/admin"
              className="text-3xl font-semibold tracking-tighter"
            >
              consult
              <span className="text-(--gold)">.</span>
            </Link>

            <span className="rounded-md bg-white/10 px-2 py-1 text-[10px] font-semibold text-(--gold)">
              ADMIN
            </span>

          </div>

          <Link
            href="/home"
            className="flex items-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-xs font-medium hover:bg-white/10"
          >
            Community
            <Icon name="arrow" size={14} />
          </Link>

        </div>

        {/* MOBILE NAVIGATION */}

        {mobileMenu && (
          <nav className="space-y-1 border-t border-white/10 p-3 lg:hidden">

            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenu(false)}
                aria-current={
                  item.href === "/admin" ? "page" : undefined
                }
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                  item.href === "/admin"
                    ? "bg-white/10 text-(--gold)"
                    : "text-white/80 hover:bg-white/10"
                }`}
              >
                <Icon name={item.icon} />
                {item.label}
              </Link>
            ))}

          </nav>
        )}

      </header>

      {/* MAIN LAYOUT */}

      <div className="mx-auto grid max-w-[1440px] items-start lg:grid-cols-[200px_minmax(0,1fr)]">

        {/* SIDEBAR */}

        <aside className="sticky top-14 hidden h-[calc(100vh-56px)] flex-col border-r border-(--border) bg-(--surface) p-3 lg:flex">

          <p className="px-3 pb-3 pt-3 text-[10px] font-bold uppercase tracking-widest text-gray-400">
            Workspace
          </p>

          <nav className="space-y-1">

            {navigation.slice(0, 2).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={
                  item.href === "/admin" ? "page" : undefined
                }
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium ${
                  item.href === "/admin"
                    ? "bg-[#e8efe4] font-semibold text-(--foreground)"
                    : "text-gray-600 hover:bg-(--subtle)"
                }`}
              >
                <Icon name={item.icon} size={17} />
                {item.label}
              </Link>
            ))}

          </nav>

          <div className="my-4 border-t border-(--border)" />

          <p className="px-3 pb-3 text-[10px] font-bold uppercase tracking-widest text-gray-400">
            Community
          </p>

          <nav className="space-y-1">

            {navigation.slice(2).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium text-gray-600 hover:bg-(--subtle)"
              >
                <Icon name={item.icon} size={17} />
                {item.label}
              </Link>
            ))}

          </nav>

          <div className="mt-auto border-t border-(--border) px-3 pt-4">

            <div className="flex items-center gap-2">

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-(--subtle) text-(--accent)">
                <Icon name="shield" size={19} />
              </div>

              <div>
                <p className="text-xs font-semibold">
                  Admin console
                </p>

                <p className="mt-0.5 text-[10px] text-gray-400">
                  Consult workspace
                </p>
              </div>

            </div>

          </div>

        </aside>

        {/* MAIN CONTENT */}

        <main className="min-w-0 space-y-3 p-3 sm:p-5">

          {/* PAGE HEADING */}

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div>

              <p className="mb-1 text-[11px] text-gray-400">
                Administration / Overview
              </p>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Community overview
              </h1>

              <p className="mt-1 text-xs text-gray-500">
                Monitor community activity and performance.
              </p>

            </div>

            <div className="flex items-center gap-2">

              {lastUpdated && !loading && !error && (
                <span className="hidden text-[10px] text-gray-400 xl:inline">
                  Updated {lastUpdated}
                </span>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={refreshDashboard}
                className={`${buttonClass} flex items-center gap-2`}
              >
                <Icon
                  name="refresh"
                  size={15}
                  className={loading ? "animate-spin" : ""}
                />

                {loading ? "Loading..." : "Refresh"}
              </button>

              <Link
                href="/admin/users"
                className="flex items-center gap-2 rounded-lg bg-(--ink) px-3 py-2 text-xs font-semibold text-white hover:bg-(--ink)"
              >
                <Icon name="users" size={15} />
                Manage sellers
              </Link>

            </div>

          </div>

          {/* ERROR STATE */}

          {error && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
            >

              <p className="break-words">{error}</p>

              <button
                type="button"
                disabled={loading}
                onClick={refreshDashboard}
                className="shrink-0 font-semibold underline"
              >
                Retry
              </button>

            </div>
          )}

          {/* STATISTICS */}

          <section
            aria-label="Community statistics"
            aria-busy={loading}
            className="grid grid-cols-2 gap-2 md:grid-cols-3"
          >

            {stats.map((item) => (
              <div
                key={item.label}
                className={`${cardClass} p-3 sm:p-4`}
              >

                <div className="flex items-center justify-between gap-2">

                  <p className="text-xs font-medium text-gray-500">
                    {item.label}
                  </p>

                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-(--subtle) text-(--accent)">
                    <Icon name={item.icon} size={17} />
                  </div>

                </div>

                {loading ? (
                  <div className="mt-2 h-8 w-20 animate-pulse rounded-md bg-gray-100" />
                ) : (
                  <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
                    {error || !dashboard
                      ? "—"
                      : formatNumber(item.value)}
                  </p>
                )}

              </div>
            ))}

          </section>

          {/* COMMUNITY PERFORMANCE */}

          {!loading && !error && dashboard && (
            <>

              <div className="grid gap-2 sm:grid-cols-2">

                {/* RESOLUTION RATE */}

                <section className={`${cardClass} p-4`}>

                  <div className="flex items-center justify-between">

                    <h2 className="text-sm font-semibold">
                      Resolution rate
                    </h2>

                    <Icon
                      name="check"
                      size={18}
                      className="text-(--accent)"
                    />

                  </div>

                  <div className="mt-3 flex items-end gap-2">

                    <p className="text-3xl font-bold tracking-tight text-(--accent)">
                      {resolutionRate.toFixed(1)}%
                    </p>

                    <p className="pb-1 text-[11px] text-gray-400">
                      Questions resolved
                    </p>

                  </div>

                  <div
                    role="progressbar"
                    aria-label="Resolution rate"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={resolutionRate}
                    className="mt-3 h-2 overflow-hidden rounded-full bg-(--subtle)"
                  >

                    <div
                      className="h-full rounded-full bg-(--accent) transition-all duration-500"
                      style={{
                        width: `${resolutionRate}%`,
                      }}
                    />

                  </div>

                  <div className="mt-3 flex justify-between gap-2 text-[11px] text-gray-500">

                    <span>
                      {formatNumber(resolvedQuestions)} resolved
                    </span>

                    <span>
                      {formatNumber(totalQuestions)} total
                    </span>

                  </div>

                </section>

                {/* WEEKLY ACTIVITY */}

                <section className={`${cardClass} p-4`}>

                  <div className="flex items-center justify-between gap-2">

                    <div className="flex items-center gap-2">

                      <Icon
                        name="trend"
                        className="text-(--accent)"
                      />

                      <h2 className="text-sm font-semibold">
                        Weekly activity
                      </h2>

                    </div>

                    <span className="text-[10px] text-gray-400">
                      Last 7 days
                    </span>

                  </div>

                  <div className="mt-3 grid grid-cols-2 divide-x divide-[#dce4d8]">

                    <div className="pr-3">

                      <p className="text-xs text-gray-500">
                        New sellers
                      </p>

                      <p className="mt-2 text-3xl font-bold tabular-nums">
                        {formatNumber(dashboard.new_sellers)}
                      </p>

                      <p className="mt-2 text-[11px] text-(--accent)">
                        New registrations
                      </p>

                    </div>

                    <div className="pl-4">

                      <p className="text-xs text-gray-500">
                        New questions
                      </p>

                      <p className="mt-2 text-3xl font-bold tabular-nums">
                        {formatNumber(dashboard.new_questions)}
                      </p>

                      <p className="mt-2 text-[11px] text-(--accent)">
                        Community posts
                      </p>

                    </div>

                  </div>

                </section>

              </div>

              {/* RECENT DISCUSSIONS */}

              <section className={`${cardClass} overflow-hidden`}>

                <div className="flex items-center justify-between gap-3 p-3 sm:p-4">

                  <div>

                    <h2 className="text-sm font-bold">
                      Recent discussions
                    </h2>

                    <p className="mt-1 text-[11px] text-gray-400">
                      Monitor the latest community activity.
                    </p>

                  </div>

                  <span className="text-xs text-gray-500">
                    {questions.length} discussions
                  </span>

                </div>

                {/* SEARCH AND FILTERS */}

                <div className="flex flex-col gap-2 px-3 pb-3 sm:flex-row sm:px-4">

                  <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-(--border) bg-(--subtle) px-3 focus-within:border-(--accent)">

                    <Icon
                      name="search"
                      size={17}
                      className="shrink-0 text-gray-400"
                    />

                    <input
                      type="search"
                      value={search}
                      aria-label="Search recent discussions"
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
                        onClick={() => setSearch("")}
                        className="text-gray-400"
                      >
                        <Icon name="close" size={15} />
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

                <div className="hidden grid-cols-[minmax(0,1fr)_110px_100px_90px_25px] gap-3 border-y border-(--border) bg-(--subtle) px-4 py-2.5 text-[10px] font-medium uppercase tracking-wide text-gray-500 md:grid">

                  <span>Discussion</span>
                  <span>Platform</span>
                  <span>Status</span>
                  <span>Date</span>
                  <span />

                </div>

                {/* DISCUSSION LIST */}

                <div className="divide-y divide-[#edf0eb] border-t border-(--border) md:border-t-0">

                  {visibleQuestions.map((question) => (

                    <Link
                      key={question.id}
                      href={`/thread/${question.id}`}
                      className="group flex items-center gap-3 px-3 py-3 transition hover:bg-(--subtle) sm:px-4 md:grid md:grid-cols-[minmax(0,1fr)_110px_100px_90px_25px]"
                    >

                      <div className="flex min-w-0 flex-1 items-center gap-3">

                        <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-(--subtle) text-(--accent) sm:flex">
                          <Icon name="message" size={17} />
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

                      <span className="hidden whitespace-nowrap text-[11px] text-gray-400 md:block">
                        {formatDate(question.created_at)}
                      </span>

                      <Icon
                        name="arrow"
                        size={16}
                        className="shrink-0 text-gray-400 group-hover:text-(--accent)"
                      />

                    </Link>

                  ))}

                </div>

                {/* EMPTY STATE */}

                {filteredQuestions.length === 0 && (

                  <div className="px-4 py-10 text-center">

                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-(--subtle) text-(--accent)">
                      <Icon name="message" size={23} />
                    </div>

                    <h3 className="mt-3 text-sm font-semibold">
                      No discussions found
                    </h3>

                    <p className="mt-1 text-xs text-gray-400">
                      Try changing your search or filters.
                    </p>

                    <button
                      type="button"
                      onClick={resetFilters}
                      className={`${buttonClass} mt-3`}
                    >
                      Clear filters
                    </button>

                  </div>

                )}

                {/* LIST FOOTER */}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-(--border) px-4 py-3">

                  <p className="text-[11px] text-gray-400">
                    Showing {visibleQuestions.length} of{" "}
                    {filteredQuestions.length} discussions
                  </p>

                  {filteredQuestions.length > 5 && (

                    <button
                      type="button"
                      onClick={() => setShowAll(!showAll)}
                      className="flex items-center gap-1.5 text-xs font-semibold text-(--accent) hover:underline"
                    >

                      {showAll
                        ? "Show fewer"
                        : "View all recent discussions"}

                      <Icon name="right" size={14} />

                    </button>

                  )}

                </div>

              </section>

            </>
          )}

          {/* LOADING PLACEHOLDER */}

          {loading && (
            <div
              role="status"
              aria-label="Loading community activity"
              className={`${cardClass} space-y-4 p-4`}
            >

              <div className="h-4 w-40 animate-pulse rounded bg-gray-200" />

              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="flex animate-pulse items-center gap-3"
                >
                  <div className="h-9 w-9 rounded-lg bg-gray-100" />

                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-2/3 rounded bg-gray-100" />
                    <div className="h-2 w-1/3 rounded bg-gray-100" />
                  </div>
                </div>
              ))}

            </div>
          )}

          {/* FOOTER */}

          <footer className="flex items-center justify-between gap-3 px-1 py-2 text-[10px] text-gray-400">

            <span>Consult · Administration Console</span>

            <span className="flex items-center gap-1.5">
              <Icon name="shield" size={13} />
              Admin workspace
            </span>

          </footer>

        </main>

      </div>

    </div>
  );
}
