import { useEffect, useState } from "react";
import Link from "@/lib/routing";
import { supabase } from "@/lib/supabase";

import {
  ShieldCheck,
  Users,
  Flag,
  MessageSquare,
  CheckCircle,
  Clock,
  ThumbsUp,
  RefreshCw,
  ArrowUpRight,
  LayoutDashboard,
  Home,
  BookOpen,
  Search,
  Menu,
  X,
} from "lucide-react";

type Question = {
  id: string;
  title: string;
  platform: string | null;
  topic: string | null;
  status: string;
  created_at: string;
};

type Dashboard = {
  total_sellers: number;
  total_questions: number;
  total_answers: number;
  resolved_questions: number;
  open_questions: number;
  total_votes: number;
  new_sellers: number;
  new_questions: number;
  recent_questions: Question[];
};

type ReportCounts = {
  pending_count: number;
  reviewed_count: number;
  dismissed_count: number;
};

const card =
  "rounded-xl border border-[#dce4d8] bg-white p-4";

const navClass =
  "flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-gray-600 transition hover:bg-[#edf3e8] hover:text-[#183c35]";

function getMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error
  ) {
    return String(error.message);
  }

  return "Something went wrong.";
}

export default function AdminPage() {
  const [dashboard, setDashboard] =
    useState<Dashboard | null>(null);

  const [reports, setReports] =
    useState<ReportCounts | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reportError, setReportError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [menuOpen, setMenuOpen] = useState(false);
  const [refresh, setRefresh] = useState(0);

  // FETCH DASHBOARD

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");
      setReportError("");

      try {
        const { data, error: fetchError } =
          await supabase.rpc("get_admin_dashboard");

        if (fetchError) throw fetchError;

        if (!data || typeof data !== "object") {
          throw new Error("Invalid dashboard response.");
        }

        const result = (
          Array.isArray(data) ? data[0] : data
        ) as Dashboard | undefined;

        if (!result) {
          throw new Error("Dashboard data unavailable.");
        }

        if (active) {
          setDashboard(result);
        }

        // FETCH REPORT COUNTS

        const {
          data: reportData,
          error: reportsError,
        } = await supabase.rpc("get_admin_reports", {
          p_status: "pending",
          p_search: "",
          p_offset: 0,
        });

        if (!active) return;

        if (reportsError) {
          setReports(null);
          setReportError(reportsError.message);
        } else {
          const result = Array.isArray(reportData)
            ? reportData[0]
            : reportData;

          if (result && typeof result === "object") {
            setReports(result as ReportCounts);
          } else {
            setReports(null);
            setReportError("Report statistics unavailable.");
          }
        }
      } catch (err) {
        if (active) {
          setError(getMessage(err));
          setDashboard(null);
          setReports(null);
        }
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

  // FILTER QUESTIONS

  const questions = Array.isArray(
    dashboard?.recent_questions
  )
    ? dashboard.recent_questions
    : [];

  const filteredQuestions = questions.filter(
    (question) => {
      const text = search.trim().toLowerCase();

      const matchesSearch = [
        question.title,
        question.platform,
        question.topic,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(text)
      );

      const matchesStatus =
        status === "all" ||
        question.status === status;

      return matchesSearch && matchesStatus;
    }
  );

  const totalQuestions = Number(
    dashboard?.total_questions || 0
  );

  const resolvedQuestions = Number(
    dashboard?.resolved_questions || 0
  );

  const resolutionRate =
    totalQuestions > 0
      ? Math.round(
          (resolvedQuestions / totalQuestions) * 100
        )
      : 0;

  const pendingReports = Number(
    reports?.pending_count || 0
  );

  return (
    <div className="min-h-screen bg-[#f5f7f3] text-[#183c35]">

      {/* HEADER */}

      <header className="sticky top-0 z-30 border-b border-[#dce4d8] bg-white">

        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-4">

          <div className="flex items-center gap-3">

            <button
              type="button"
              aria-label="Toggle menu"
              onClick={() =>
                setMenuOpen((previous) => !previous)
              }
              className="rounded-lg p-2 hover:bg-gray-100 lg:hidden"
            >
              {menuOpen ? (
                <X size={22} />
              ) : (
                <Menu size={22} />
              )}
            </button>

            <Link
              href="/admin"
              className="text-3xl font-black tracking-tight"
            >
              consult
              <span className="text-[#80a94a]">.</span>
            </Link>

          </div>

          <div className="flex items-center gap-3">

            <Link href="/admin/tools" className="rounded-lg border px-3 py-2 text-sm font-semibold">Verification & moderation tools</Link>
            <Link
              href="/admin/reports"
              aria-label="Reported content"
              className="relative rounded-lg border border-[#dce4d8] p-2"
            >
              <Flag size={18} />

              {pendingReports > 0 && (
                <span className="absolute -right-2 -top-2 rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {pendingReports > 99
                    ? "99+"
                    : pendingReports}
                </span>
              )}

            </Link>

            <div className="flex items-center gap-2 rounded-full bg-[#edf3e8] px-3 py-2 text-xs font-semibold text-[#34785a]">

              <ShieldCheck size={16} />

              Admin Console

            </div>

          </div>

        </div>

      </header>

      {/* MAIN LAYOUT */}

      <div className="mx-auto grid max-w-[1440px] items-start gap-4 px-3 py-4 lg:grid-cols-[220px_minmax(0,1fr)]">

        {/* SIDEBAR */}

        <aside
          className={`space-y-3 lg:sticky lg:top-20 lg:block ${
            menuOpen ? "block" : "hidden"
          }`}
        >

          <nav className={card}>

            <p className="mb-3 px-2 text-[10px] font-bold uppercase tracking-widest text-gray-400">
              Administration
            </p>

            <Link
              href="/admin"
              className="flex items-center gap-3 rounded-lg bg-[#183c35] px-3 py-3 text-sm text-white"
            >
              <LayoutDashboard size={17} />
              Overview
            </Link>

            <Link
              href="/admin/users"
              className={navClass}
            >
              <Users size={17} />
              User Management
            </Link>

            <Link
              href="/admin/moderation"
              className={navClass}
            >
              <ShieldCheck size={17} />
              Content Moderation
            </Link>

            <Link
              href="/admin/reports"
              className={navClass}
            >
              <Flag size={17} />
              Reported Content

              {pendingReports > 0 && (
                <span className="ml-auto rounded-full bg-red-50 px-2 py-1 text-[10px] font-bold text-red-600">
                  {pendingReports}
                </span>
              )}
            </Link>

            <Link
              href="/home"
              className={navClass}
            >
              <Home size={17} />
              Community
            </Link>

            <Link
              href="/library"
              className={navClass}
            >
              <BookOpen size={17} />
              Knowledge Library
            </Link>

          </nav>

          <div className="rounded-xl bg-[#183c35] p-4 text-white">

            <ShieldCheck
              size={26}
              className="text-[#d6f77b]"
            />

            <h2 className="mt-3 text-sm font-bold">
              Administrator Access
            </h2>

            <p className="mt-2 text-xs leading-6 text-green-100">
              Manage your community and review
              moderation activities.
            </p>

          </div>

        </aside>

        {/* DASHBOARD */}

        <main className="min-w-0 space-y-4">

          <div className="flex items-center justify-between gap-3">

            <div>

              <p className="text-xs text-[#34785a]">
                Administration / Overview
              </p>

              <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
                Admin Dashboard
              </h1>

              <p className="mt-1 text-xs text-gray-500">
                Monitor and manage your seller community.
              </p>

            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() =>
                setRefresh((previous) => previous + 1)
              }
              className="flex items-center gap-2 rounded-lg border border-[#dce4d8] bg-white px-3 py-2.5 text-xs font-semibold disabled:opacity-50"
            >

              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />

              Refresh

            </button>

          </div>

          {/* LOADING */}

          {loading && (
            <div className={`${card} py-12 text-center`}>

              <RefreshCw
                size={24}
                className="mx-auto animate-spin text-[#34785a]"
              />

              <p className="mt-3 text-sm text-gray-500">
                Loading dashboard...
              </p>

            </div>
          )}

          {/* ERROR */}

          {!loading && error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >

              {error}

              <button
                type="button"
                onClick={() =>
                  setRefresh((previous) => previous + 1)
                }
                className="mt-3 block text-xs font-semibold underline"
              >
                Try again
              </button>

            </div>
          )}

          {!loading && !error && dashboard && (
            <>

              {/* PENDING REPORTS */}

              {pendingReports > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">

                  <div className="flex items-center gap-3">

                    <Flag
                      size={23}
                      className="text-amber-700"
                    />

                    <div>

                      <p className="text-sm font-bold text-amber-800">
                        {pendingReports} pending reports
                      </p>

                      <p className="mt-1 text-xs text-amber-700">
                        Community reports require review.
                      </p>

                    </div>

                  </div>

                  <Link
                    href="/admin/reports"
                    className="rounded-lg bg-[#183c35] px-4 py-2.5 text-xs font-semibold text-white"
                  >
                    Review reports
                  </Link>

                </div>
              )}

              {reportError && (
                <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                  Report statistics unavailable: {reportError}
                </p>
              )}

              {/* MANAGEMENT TOOLS */}

              <h2 className="text-sm font-bold">
                Management tools
              </h2>

              <div className="grid gap-3 md:grid-cols-3">

                <Link
                  href="/admin/users"
                  className={`${card} transition hover:border-[#80a94a]`}
                >

                  <div className="flex items-center justify-between">
                    <Users
                      size={25}
                      className="text-[#34785a]"
                    />
                    <ArrowUpRight
                      size={17}
                      className="text-gray-400"
                    />
                  </div>

                  <h3 className="mt-3 text-sm font-bold">
                    User Management
                  </h3>

                  <p className="mt-2 text-xs leading-5 text-gray-500">
                    Manage, suspend and restore seller accounts.
                  </p>

                </Link>

                <Link
                  href="/admin/moderation"
                  className={`${card} transition hover:border-[#80a94a]`}
                >

                  <div className="flex items-center justify-between">
                    <ShieldCheck
                      size={25}
                      className="text-[#34785a]"
                    />
                    <ArrowUpRight
                      size={17}
                      className="text-gray-400"
                    />
                  </div>

                  <h3 className="mt-3 text-sm font-bold">
                    Content Moderation
                  </h3>

                  <p className="mt-2 text-xs leading-5 text-gray-500">
                    Manage questions and answers.
                  </p>

                </Link>

                <Link
                  href="/admin/reports"
                  className={`${card} transition hover:border-[#80a94a]`}
                >

                  <div className="flex items-center justify-between">
                    <Flag
                      size={25}
                      className="text-[#34785a]"
                    />
                    <ArrowUpRight
                      size={17}
                      className="text-gray-400"
                    />
                  </div>

                  <h3 className="mt-3 text-sm font-bold">
                    Reported Content
                  </h3>

                  <p className="mt-2 text-xs leading-5 text-gray-500">
                    Review and dismiss community reports.
                  </p>

                  {reports && (
                    <p className="mt-3 text-xs font-semibold text-[#34785a]">
                      {pendingReports} pending reports
                    </p>
                  )}

                </Link>

              </div>

              {/* COMMUNITY STATISTICS */}

              <h2 className="text-sm font-bold">
                Community overview
              </h2>

              <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">

                <div className={card}>
                  <Users
                    size={22}
                    className="text-[#34785a]"
                  />
                  <p className="mt-3 text-xs text-gray-500">
                    Total Sellers
                  </p>
                  <p className="mt-1 text-3xl font-bold">
                    {dashboard.total_sellers || 0}
                  </p>
                </div>

                <div className={card}>
                  <MessageSquare
                    size={22}
                    className="text-blue-600"
                  />
                  <p className="mt-3 text-xs text-gray-500">
                    Total Questions
                  </p>
                  <p className="mt-1 text-3xl font-bold">
                    {dashboard.total_questions || 0}
                  </p>
                </div>

                <div className={card}>
                  <MessageSquare
                    size={22}
                    className="text-purple-600"
                  />
                  <p className="mt-3 text-xs text-gray-500">
                    Total Answers
                  </p>
                  <p className="mt-1 text-3xl font-bold">
                    {dashboard.total_answers || 0}
                  </p>
                </div>

                <div className={card}>
                  <CheckCircle
                    size={22}
                    className="text-green-600"
                  />
                  <p className="mt-3 text-xs text-gray-500">
                    Resolved Questions
                  </p>
                  <p className="mt-1 text-3xl font-bold">
                    {dashboard.resolved_questions || 0}
                  </p>
                </div>

                <div className={card}>
                  <Clock
                    size={22}
                    className="text-amber-600"
                  />
                  <p className="mt-3 text-xs text-gray-500">
                    Open Questions
                  </p>
                  <p className="mt-1 text-3xl font-bold">
                    {dashboard.open_questions || 0}
                  </p>
                </div>

                <div className={card}>
                  <ThumbsUp
                    size={22}
                    className="text-[#34785a]"
                  />
                  <p className="mt-3 text-xs text-gray-500">
                    Helpful Votes
                  </p>
                  <p className="mt-1 text-3xl font-bold">
                    {dashboard.total_votes || 0}
                  </p>
                </div>

              </div>

              {/* GROWTH */}

              <div className="grid gap-3 md:grid-cols-2">

                <section className={card}>

                  <h2 className="text-sm font-bold">
                    Last 7 days
                  </h2>

                  <div className="mt-4 grid grid-cols-2 gap-3">

                    <div className="rounded-lg bg-[#f5f7f3] p-3">

                      <p className="text-xs text-gray-500">
                        New sellers
                      </p>

                      <p className="mt-2 text-2xl font-bold">
                        {dashboard.new_sellers || 0}
                      </p>

                    </div>

                    <div className="rounded-lg bg-[#f5f7f3] p-3">

                      <p className="text-xs text-gray-500">
                        New questions
                      </p>

                      <p className="mt-2 text-2xl font-bold">
                        {dashboard.new_questions || 0}
                      </p>

                    </div>

                  </div>

                </section>

                <section className={card}>

                  <h2 className="text-sm font-bold">
                    Resolution rate
                  </h2>

                  <p className="mt-3 text-3xl font-bold">
                    {resolutionRate}%
                  </p>

                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">

                    <div
                      className="h-full rounded-full bg-[#34785a]"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, resolutionRate)
                        )}%`,
                      }}
                    />

                  </div>

                  <p className="mt-3 text-xs text-gray-500">
                    {resolvedQuestions} of {totalQuestions} questions resolved.
                  </p>

                </section>

              </div>

              {/* REPORT STATISTICS */}

              {reports && (
                <section className={card}>

                  <div className="flex items-center justify-between">

                    <h2 className="text-sm font-bold">
                      Community reports
                    </h2>

                    <Link
                      href="/admin/reports"
                      className="text-xs font-semibold text-[#34785a]"
                    >
                      View all
                    </Link>

                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2">

                    <div className="rounded-lg bg-amber-50 p-3">
                      <p className="text-xs text-amber-700">
                        Pending
                      </p>
                      <p className="mt-2 text-2xl font-bold text-amber-800">
                        {reports.pending_count || 0}
                      </p>
                    </div>

                    <div className="rounded-lg bg-green-50 p-3">
                      <p className="text-xs text-green-700">
                        Reviewed
                      </p>
                      <p className="mt-2 text-2xl font-bold text-green-800">
                        {reports.reviewed_count || 0}
                      </p>
                    </div>

                    <div className="rounded-lg bg-gray-100 p-3">
                      <p className="text-xs text-gray-600">
                        Dismissed
                      </p>
                      <p className="mt-2 text-2xl font-bold text-gray-700">
                        {reports.dismissed_count || 0}
                      </p>
                    </div>

                  </div>

                </section>
              )}

              {/* RECENT QUESTIONS */}

              <section className={card}>

                <h2 className="text-sm font-bold">
                  Recent questions
                </h2>

                <div className="mt-4 flex flex-col gap-2 sm:flex-row">

                  <div className="flex flex-1 items-center gap-2 rounded-lg border border-[#dce4d8] px-3">

                    <Search
                      size={17}
                      className="text-gray-400"
                    />

                    <input
                      type="text"
                      value={search}
                      onChange={(event) =>
                        setSearch(event.target.value)
                      }
                      placeholder="Search questions..."
                      aria-label="Search questions"
                      className="w-full min-w-0 bg-transparent py-3 text-xs outline-none"
                    />

                  </div>

                  <select
                    value={status}
                    aria-label="Question status"
                    onChange={(event) =>
                      setStatus(event.target.value)
                    }
                    className="rounded-lg border border-[#dce4d8] bg-white px-3 py-2 text-xs"
                  >
                    <option value="all">All statuses</option>
                    <option value="open">Open</option>
                    <option value="resolved">Resolved</option>
                  </select>

                </div>

                <div className="mt-4 overflow-x-auto">

                  <table className="w-full min-w-[600px] text-left text-xs">

                    <thead className="bg-[#f5f7f3] text-gray-500">

                      <tr>
                        <th className="p-3">Question</th>
                        <th className="p-3">Platform</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Date</th>
                        <th className="p-3">Action</th>
                      </tr>

                    </thead>

                    <tbody>

                      {filteredQuestions.map((question) => (
                        <tr
                          key={question.id}
                          className="border-b border-[#edf0eb]"
                        >

                          <td className="max-w-[300px] p-3">

                            <p className="font-semibold">
                              {question.title}
                            </p>

                            <p className="mt-1 text-[10px] text-gray-400">
                              {question.topic || "General"}
                            </p>

                          </td>

                          <td className="p-3 text-gray-500">
                            {question.platform || "Other"}
                          </td>

                          <td className="p-3">

                            <span
                              className={`rounded-full px-2 py-1 text-[10px] font-semibold ${
                                question.status === "resolved"
                                  ? "bg-green-50 text-green-700"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {question.status === "resolved"
                                ? "Resolved"
                                : "Open"}
                            </span>

                          </td>

                          <td className="whitespace-nowrap p-3 text-gray-500">

                            {question.created_at
                              ? new Date(
                                  question.created_at
                                ).toLocaleDateString("en-IN")
                              : "-"}

                          </td>

                          <td className="p-3">

                            <Link
                              href={`/thread/${question.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#dce4d8] px-3 py-2 font-semibold text-[#34785a]"
                            >

                              View
                              <ArrowUpRight size={13} />

                            </Link>

                          </td>

                        </tr>
                      ))}

                    </tbody>

                  </table>

                  {filteredQuestions.length === 0 && (
                    <div className="py-10 text-center">

                      <MessageSquare
                        size={30}
                        className="mx-auto text-gray-300"
                      />

                      <p className="mt-3 text-sm font-semibold">
                        No questions found
                      </p>

                    </div>
                  )}

                </div>

              </section>

            </>
          )}

          <footer className="py-4 text-center text-xs text-gray-400">
            Consult · Administration Console
          </footer>

        </main>

      </div>

    </div>
  );
}
