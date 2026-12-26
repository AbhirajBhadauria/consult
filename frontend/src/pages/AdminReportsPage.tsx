import { useCallback, useEffect, useState } from "react";
import Link from "@/lib/routing";

import {
  Flag,
  ShieldCheck,
  ArrowLeft,
  ArrowUpRight,
  Search,
  RefreshCw,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

import { supabase } from "@/lib/supabase";

type ReportStatus = "pending" | "reviewed" | "dismissed";
type FilterStatus = "all" | ReportStatus;
type ReviewAction = "reviewed" | "dismissed";

type Report = {
  id: string;
  content_type: "question" | "answer";
  question_id: string;
  answer_id: string | null;
  title: string;
  content: string;
  platform: string | null;
  reason: string;
  details: string | null;
  status: ReportStatus;
  created_at: string;
  reviewed_at: string | null;
  is_hidden: boolean;
};

type ReportData = {
  pending_count: number;
  reviewed_count: number;
  dismissed_count: number;
  reports: Report[];
};

const PAGE_SIZE = 50;

const cardClass =
  "rounded-xl border border-(--border) bg-(--surface) p-4";

function getErrorMessage(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error
  ) {
    return String(error.message);
  }

  return "Something went wrong. Please try again.";
}

function formatDate(value: string | null): string {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AdminReportsPage() {
  const [data, setData] = useState<ReportData | null>(null);

  const [filter, setFilter] =
    useState<FilterStatus>("pending");

  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");

  const [selected, setSelected] =
    useState<Report | null>(null);

  const [action, setAction] =
    useState<ReviewAction>("reviewed");

  const [reason, setReason] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // SEARCH DEBOUNCE

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(0);
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  // FETCH REPORTS

  const fetchReports = useCallback(async () => {
    const { data: result, error: fetchError } =
      await supabase.rpc("get_admin_reports", {
        p_status: filter,
        p_search: query,
        p_offset: page * PAGE_SIZE,
      });

    if (fetchError) {
      throw fetchError;
    }

    const raw = Array.isArray(result)
      ? result[0]
      : result;

    if (!raw || typeof raw !== "object") {
      throw new Error("Invalid reports response.");
    }

    const response = raw as ReportData;

    return {
      pending_count: Number(response.pending_count || 0),
      reviewed_count: Number(response.reviewed_count || 0),
      dismissed_count: Number(response.dismissed_count || 0),
      reports: Array.isArray(response.reports)
        ? response.reports
        : [],
    };
  }, [filter, query, page]);

  // LOAD REPORTS SAFELY

  useEffect(() => {
    let active = true;

    async function loadReports() {
      setLoading(true);
      setError("");

      try {
        const result = await fetchReports();

        if (active) {
          setData(result);
        }
      } catch (err) {
        if (active) {
          setData(null);
          setError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadReports();

    return () => {
      active = false;
    };
  }, [fetchReports, refreshKey]);

  function refreshReports() {
    setRefreshKey((previous) => previous + 1);
  }

  function changeFilter(value: FilterStatus) {
    setFilter(value);
    setPage(0);
    setSuccess("");
  }

  // OPEN REVIEW MODAL

  function openReview(
    report: Report,
    reviewAction: ReviewAction
  ) {
    setSelected(report);
    setAction(reviewAction);
    setReason("");
    setActionError("");
    setSuccess("");
  }

  // CLOSE MODAL

  function closeReview() {
    if (saving) return;

    setSelected(null);
    setReason("");
    setActionError("");
  }

  // REVIEW REPORT

  async function reviewReport() {
    if (!selected || saving) return;

    const reviewReason = reason.trim();

    if (
      reviewReason.length < 5 ||
      reviewReason.length > 500
    ) {
      setActionError(
        "Enter a reason between 5 and 500 characters."
      );
      return;
    }

    setSaving(true);
    setActionError("");

    try {
      const { data: result, error: reviewError } =
        await supabase.rpc("admin_review_report", {
          p_report_id: selected.id,
          p_status: action,
          p_reason: reviewReason,
        });

      if (reviewError) {
        throw reviewError;
      }

      if (result !== true) {
        throw new Error("Unable to review report.");
      }

      setSuccess(
        action === "dismissed"
          ? "Report dismissed successfully."
          : "Report marked as reviewed."
      );

      setSelected(null);
      setReason("");
      setPage(0);
      refreshReports();

    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const reports = data?.reports || [];

  const visibleReports = reports.slice(0, PAGE_SIZE);

  const hasNext = reports.length > PAGE_SIZE;

  const statistics = [
    {
      label: "Pending",
      value: data?.pending_count || 0,
      icon: Clock,
      color: "bg-amber-50 text-amber-600",
      status: "pending" as const,
    },
    {
      label: "Reviewed",
      value: data?.reviewed_count || 0,
      icon: CheckCircle,
      color: "bg-green-50 text-green-700",
      status: "reviewed" as const,
    },
    {
      label: "Dismissed",
      value: data?.dismissed_count || 0,
      icon: XCircle,
      color: "bg-gray-100 text-gray-600",
      status: "dismissed" as const,
    },
  ];

  return (
    <div className="min-h-screen bg-(--subtle) text-(--foreground)">

      {/* HEADER */}

      <header className="sticky top-0 z-30 border-b border-(--border) bg-(--surface)">

        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">

          <Link
            href="/admin"
            className="text-3xl font-semibold tracking-tight"
          >
            consult
            <span className="text-(--accent)">.</span>
          </Link>

          <div className="flex items-center gap-2 rounded-full bg-(--subtle) px-3 py-2 text-xs font-semibold text-(--accent)">

            <ShieldCheck size={16} />

            Admin Console

          </div>

        </div>

      </header>

      {/* MAIN CONTENT */}

      <main className="mx-auto max-w-6xl space-y-4 px-4 py-5">

        <Link
          href="/admin"
          className="inline-flex items-center gap-2 text-xs text-gray-500 hover:text-(--accent)"
        >
          <ArrowLeft size={16} />

          Back to dashboard
        </Link>

        {/* PAGE HEADING */}

        <div className="flex items-center justify-between gap-3">

          <div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Reported Content
            </h1>

            <p className="mt-1 text-xs text-gray-500">
              Review and manage community reports.
            </p>

          </div>

          <button
            type="button"
            disabled={loading || saving}
            onClick={refreshReports}
            className="flex items-center gap-2 rounded-lg border border-(--border) bg-(--surface) px-3 py-2.5 text-xs font-semibold disabled:opacity-50"
          >

            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />

            Refresh

          </button>

        </div>

        {/* STATISTICS */}

        {data && !error && (
          <div className="grid grid-cols-3 gap-2 sm:gap-3">

            {statistics.map((stat) => {
              const Icon = stat.icon;

              return (
                <button
                  type="button"
                  key={stat.label}
                  disabled={saving}
                  onClick={() =>
                    changeFilter(stat.status)
                  }
                  className={`${cardClass} text-left transition ${
                    filter === stat.status
                      ? "ring-1 ring-(--accent)"
                      : "hover:border-(--accent)"
                  }`}
                >

                  <div
                    className={`inline-flex rounded-lg p-2 ${stat.color}`}
                  >
                    <Icon size={20} />
                  </div>

                  <p className="mt-3 text-xs text-gray-500">
                    {stat.label}
                  </p>

                  <p className="mt-1 text-2xl font-bold">
                    {stat.value}
                  </p>

                </button>
              );
            })}

          </div>
        )}

        {/* SEARCH AND FILTER */}

        <section className={cardClass}>

          <div className="flex flex-col gap-3 sm:flex-row">

            <div className="flex flex-1 items-center gap-2 rounded-lg border border-(--border) px-3">

              <Search
                size={17}
                className="shrink-0 text-gray-400"
              />

              <input
                type="text"
                value={search}
                disabled={saving}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search reports..."
                aria-label="Search reports"
                className="w-full min-w-0 bg-transparent py-3 text-sm outline-none"
              />

              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  disabled={saving}
                  onClick={() => setSearch("")}
                  className="text-gray-400 hover:text-gray-700"
                >
                  <X size={16} />
                </button>
              )}

            </div>

            <select
              value={filter}
              disabled={saving}
              aria-label="Filter reports"
              onChange={(event) =>
                changeFilter(
                  event.target.value as FilterStatus
                )
              }
              className="rounded-lg border border-(--border) bg-(--surface) px-3 py-3 text-xs outline-none"
            >

              <option value="all">
                All reports
              </option>

              <option value="pending">
                Pending
              </option>

              <option value="reviewed">
                Reviewed
              </option>

              <option value="dismissed">
                Dismissed
              </option>

            </select>

          </div>

        </section>

        {/* SUCCESS MESSAGE */}

        {success && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-xs text-green-700"
          >

            <CheckCircle size={18} />

            {success}

          </div>
        )}

        {/* ERROR MESSAGE */}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >

            <div className="flex items-center gap-2">

              <AlertCircle
                size={18}
                className="shrink-0"
              />

              {error}

            </div>

            <button
              type="button"
              onClick={refreshReports}
              className="mt-3 text-xs font-semibold underline"
            >
              Try again
            </button>

          </div>
        )}

        {/* LOADING */}

        {loading && (
          <div className={`${cardClass} flex items-center justify-center gap-2 py-12 text-sm text-gray-500`}>

            <Loader2
              size={22}
              className="animate-spin text-(--accent)"
            />

            Loading reports...

          </div>
        )}

        {/* REPORT LIST */}

        {!loading && !error && (
          <section className="space-y-3">

            {visibleReports.map((report) => (
              <article
                key={report.id}
                className={cardClass}
              >

                {/* REPORT LABELS */}

                <div className="flex flex-wrap items-center gap-2">

                  <span className="rounded-full bg-(--subtle) px-2.5 py-1 text-[10px] font-semibold capitalize text-(--accent)">
                    {report.content_type}
                  </span>

                  <span className="rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-semibold text-red-700">
                    {report.reason}
                  </span>

                  <span className="text-[10px] text-gray-400">
                    {formatDate(report.created_at)}
                  </span>

                  <span
                    className={`ml-auto rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${
                      report.status === "pending"
                        ? "bg-amber-50 text-amber-700"
                        : report.status === "reviewed"
                        ? "bg-green-50 text-green-700"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {report.status}
                  </span>

                </div>

                {/* REPORTED CONTENT */}

                <h2 className="mt-3 break-words text-base font-bold">
                  {report.title || "Untitled discussion"}
                </h2>

                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-gray-600">
                  {report.content || "Content unavailable."}
                </p>

                {/* REPORT DETAILS */}

                <div className="mt-3 rounded-lg border border-(--border) bg-(--subtle) p-3">

                  <div className="flex items-center gap-2 text-xs font-bold">

                    <Flag size={14} />

                    Report details

                  </div>

                  <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-5 text-gray-500">

                    {report.details ||
                      "No additional details provided."}

                  </p>

                </div>

                {/* CONTENT INFORMATION */}

                <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-gray-500">

                  <span>
                    Platform: {report.platform || "Other"}
                  </span>

                  <span>·</span>

                  <span
                    className={
                      report.is_hidden
                        ? "font-semibold text-red-600"
                        : "text-green-700"
                    }
                  >

                    {report.is_hidden
                      ? "Content marked hidden"
                      : "Not marked hidden"}

                  </span>

                  {report.reviewed_at && (
                    <span>
                      · Reviewed{" "}
                      {formatDate(report.reviewed_at)}
                    </span>
                  )}

                </div>

                {/* REPORT ACTIONS */}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-(--border) pt-3">

                  {report.question_id && (
                    <Link
                      href={`/thread/${report.question_id}`}
                      className="flex items-center gap-1.5 rounded-lg border border-(--border) px-3 py-2 text-xs font-semibold text-(--accent) hover:bg-(--subtle)"
                    >

                      View discussion

                      <ArrowUpRight size={14} />

                    </Link>
                  )}

                  <Link
                    href="/admin/moderation"
                    className="flex items-center gap-1.5 rounded-lg border border-(--border) px-3 py-2 text-xs font-semibold text-(--accent) hover:bg-(--subtle)"
                  >

                    <ShieldCheck size={15} />

                    Moderate

                  </Link>

                  {report.status === "pending" && (
                    <div className="flex flex-wrap gap-2 sm:ml-auto">

                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          openReview(
                            report,
                            "dismissed"
                          )
                        }
                        className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                      >
                        Dismiss
                      </button>

                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          openReview(
                            report,
                            "reviewed"
                          )
                        }
                        className="flex items-center gap-2 rounded-lg bg-(--ink) px-3 py-2 text-xs font-semibold text-white hover:bg-[#28584c] disabled:opacity-50"
                      >

                        <CheckCircle size={15} />

                        Mark reviewed

                      </button>

                    </div>
                  )}

                </div>

              </article>
            ))}

            {/* EMPTY STATE */}

            {visibleReports.length === 0 && (
              <div className={`${cardClass} py-12 text-center`}>

                <Flag
                  size={36}
                  className="mx-auto text-gray-300"
                />

                <h3 className="mt-3 text-sm font-bold">
                  No reports found
                </h3>

                <p className="mt-1 text-xs text-gray-500">
                  No reports match your current filters.
                </p>

              </div>
            )}

            {/* PAGINATION */}

            <div className="flex items-center justify-between rounded-xl border border-(--border) bg-(--surface) p-3">

              <button
                type="button"
                disabled={page === 0 || saving}
                onClick={() =>
                  setPage((previous) =>
                    Math.max(0, previous - 1)
                  )
                }
                className="flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-40"
              >

                <ChevronLeft size={16} />

                Previous

              </button>

              <span className="text-xs text-gray-500">
                Page {page + 1}
              </span>

              <button
                type="button"
                disabled={!hasNext || saving}
                onClick={() =>
                  setPage((previous) => previous + 1)
                }
                className="flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-40"
              >

                Next

                <ChevronRight size={16} />

              </button>

            </div>

          </section>
        )}

        <footer className="py-4 text-center text-[11px] text-gray-400">

          Consult · Community Reports

        </footer>

      </main>

      {/* REVIEW MODAL */}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">

          <section
            role="dialog"
            aria-modal="true"
            aria-label="Review report"
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-(--surface) p-5"
          >

            <div className="flex items-center justify-between gap-3">

              <h2 className="text-lg font-bold">

                {action === "dismissed"
                  ? "Dismiss report"
                  : "Mark report reviewed"}

              </h2>

              <button
                type="button"
                disabled={saving}
                onClick={closeReview}
                aria-label="Close review dialog"
                className="rounded-lg p-2 hover:bg-gray-100 disabled:opacity-50"
              >

                <X size={20} />

              </button>

            </div>

            <div className="mt-3 rounded-lg bg-(--subtle) p-3">

              <p className="line-clamp-2 text-xs font-bold">
                {selected.title}
              </p>

              <p className="mt-1 text-xs text-gray-500">
                Reason: {selected.reason}
              </p>

            </div>

            <label
              htmlFor="review-reason"
              className="mt-4 block text-xs font-bold"
            >
              Reason for your decision
            </label>

            <textarea
              id="review-reason"
              value={reason}
              disabled={saving}
              onChange={(event) =>
                setReason(event.target.value)
              }
              maxLength={500}
              rows={4}
              placeholder="Explain your review decision..."
              className="mt-2 w-full resize-none rounded-xl border border-(--border) p-3 text-sm outline-none focus:border-(--accent)"
            />

            <p className="mt-1 text-right text-[10px] text-gray-400">
              {reason.length}/500
            </p>

            <p className="mt-2 text-xs leading-5 text-gray-500">

              This changes the report status only.
              Use Content Moderation to manage visibility.

            </p>

            {actionError && (
              <div
                role="alert"
                className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700"
              >

                {actionError}

              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2">

              <button
                type="button"
                disabled={saving}
                onClick={closeReview}
                className="rounded-lg border py-3 text-xs font-semibold disabled:opacity-50"
              >

                Cancel

              </button>

              <button
                type="button"
                disabled={
                  saving ||
                  reason.trim().length < 5
                }
                onClick={reviewReport}
                className="flex items-center justify-center gap-2 rounded-lg bg-(--ink) py-3 text-xs font-semibold text-white disabled:opacity-50"
              >

                {saving && (
                  <Loader2
                    size={16}
                    className="animate-spin"
                  />
                )}

                {saving ? "Saving..." : "Confirm"}

              </button>

            </div>

          </section>

        </div>
      )}

    </div>
  );
}
