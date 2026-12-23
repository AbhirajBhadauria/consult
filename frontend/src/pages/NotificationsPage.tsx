import {
  useEffect,
  useState,
  useRef,
} from "react";

import Link from "@/lib/routing";
import { useRouter } from "@/lib/routing";
import { supabase } from "@/lib/supabase";
import NotificationBell from "@/components/NotificationBell";

// TYPES

type NotificationType =
  | "new_answer"
  | "accepted_answer"
  | "helpful_vote"
  | "matched_question"
  | "outcome_reminder";

type Notification = {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  question_id: string;
  answer_id: string | null;
  is_read: boolean;
  created_at: string;
};

type NotificationData = {
  unread_count: number;
  notifications: Notification[];
};

type Filter = "all" | "unread";

type Category = "all" | NotificationType;

const PAGE_SIZE = 30;

const card =
  "rounded-xl border border-[#dce4d8] bg-white";

const button =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-[#dce4d8] bg-white px-3 py-2 text-xs font-semibold transition hover:bg-[#f7f8f4] disabled:cursor-not-allowed disabled:opacity-40";

// HELPERS

function getError(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error
  ) {
    return String(error.message);
  }

  return "Something went wrong. Please try again.";
}

function formatTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function normalizeResponse(
  data: unknown
): NotificationData {
  const result: unknown = Array.isArray(data)
    ? data[0]
    : data;

  if (
    !result ||
    typeof result !== "object" ||
    Array.isArray(result)
  ) {
    throw new Error(
      "Invalid notification response."
    );
  }

  const row = result as NotificationData;

  const count = Number(row.unread_count ?? 0);

  return {
    unread_count: Number.isFinite(count)
      ? Math.max(0, Math.floor(count))
      : 0,

    notifications: Array.isArray(row.notifications)
      ? row.notifications.filter(
          (item) =>
            item &&
            typeof item.id === "string" &&
            typeof item.question_id === "string"
        )
      : [],
  };
}

function updateBell() {
  window.dispatchEvent(
    new Event("consult:notifications-updated")
  );
}

// NATIVE SVG ICONS

function Icon({
  name,
  size = 20,
  className = "",
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const paths: Record<string, string> = {
    bell:
      "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21a2 2 0 0 0 4 0",

    message:
      "M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.5 8.5 0 0 1 12.5 3h.5a8.5 8.5 0 0 1 8 8v.5z",

    check:
      "M22 11.1V12a10 10 0 1 1-5.9-9.1 M22 4 12 14l-3-3",

    vote:
      "M7 10v11H3V10z M7 19c3 2 6 2 10 2h1a2 2 0 0 0 2-2l2-7a2 2 0 0 0-2-2h-6l1-5a3 3 0 0 0-3-3L7 10",

    refresh:
      "M20 7v5h-5 M4 17v-5h5 M6 7a8 8 0 0 1 13-1l1 6 M4 12l1 6a8 8 0 0 0 13-1",

    left:
      "m12 19-7-7 7-7 M5 12h14",

    right:
      "m9 18 6-6-6-6",

    shield:
      "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11 M9 12l2 2 4-4",

    close:
      "m18 6-12 12 M6 6l12 12",
  };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={paths[name] || paths.bell} />
    </svg>
  );
}

// NOTIFICATION APPEARANCE

function getNotificationStyle(
  type: NotificationType
) {
  switch (type) {
    case "new_answer":
      return {
        icon: "message",
        label: "New answer",
        color: "bg-[#e7f0df] text-[#34785a]",
      };

    case "accepted_answer":
      return {
        icon: "check",
        label: "Accepted solution",
        color: "bg-green-100 text-green-700",
      };

    case "helpful_vote":
      return {
        icon: "vote",
        label: "Helpful vote",
        color: "bg-blue-50 text-blue-700",
      };

    case "matched_question":return {icon:"message",label:"Matched question",color:"bg-green-100 text-green-700"};
    case "outcome_reminder":return {icon:"check",label:"30-day outcome",color:"bg-amber-100 text-amber-700"};
    default:
      return {
        icon: "bell",
        label: "Notification",
        color: "bg-gray-100 text-gray-600",
      };
  }
}

// MAIN PAGE

export default function NotificationsPage() {
  const router = useRouter();

  const [items, setItems] =
    useState<Notification[]>([]);

  const [unreadCount, setUnreadCount] =
    useState(0);

  const [filter, setFilter] =
    useState<Filter>("all");

  const [category, setCategory] =
    useState<Category>("all");

  const [page, setPage] = useState(0);

  const [hasNext, setHasNext] =
    useState(false);

  const [refresh, setRefresh] =
    useState(0);

  const [loading, setLoading] =
    useState(true);

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const actionLock = useRef(false);

  // LOAD NOTIFICATIONS

  useEffect(() => {
    let active = true;

    async function loadNotifications() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (!active) return;

        if (!user) {
          router.replace("/login");
          return;
        }

        if (authError) {
          throw authError;
        }

        const { data, error: fetchError } =
          await supabase.rpc(
            "get_notifications",
            {
              p_limit: PAGE_SIZE + 1,
              p_offset: page * PAGE_SIZE,
            }
          );

        if (!active) return;

        if (fetchError) {
          throw fetchError;
        }

        const result = normalizeResponse(data);

        setUnreadCount(result.unread_count);

        setHasNext(
          result.notifications.length > PAGE_SIZE
        );

        setItems(
          result.notifications.slice(0, PAGE_SIZE)
        );

        setError("");

      } catch (err) {
        if (!active) return;

        setError(getError(err));
        setItems([]);
        setHasNext(false);

      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadNotifications();

    return () => {
      active = false;
    };
  }, [page, refresh, router]);

  // SUCCESS MESSAGE

  useEffect(() => {
    if (!success) return;

    const timer = window.setTimeout(() => {
      setSuccess("");
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [success]);

  // REFRESH

  function refreshNotifications() {
    setLoading(true);
    setError("");
    setRefresh((previous) => previous + 1);
  }

  // PAGINATION

  function changePage(nextPage: number) {
    if (
      nextPage < 0 ||
      loading ||
      busy
    ) {
      return;
    }

    setLoading(true);
    setError("");
    setPage(nextPage);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // MARK ONE NOTIFICATION AS READ

  async function markRead(
    item: Notification
  ) {
    if (item.is_read) return;

    const { data, error: readError } =
      await supabase.rpc(
        "mark_notification_read",
        {
          p_notification_id: item.id,
        }
      );

    if (readError) {
      throw readError;
    }

    if (data !== true) {
      throw new Error(
        "Unable to update notification."
      );
    }

    setItems((previous) =>
      previous.map((notification) =>
        notification.id === item.id
          ? {
              ...notification,
              is_read: true,
            }
          : notification
      )
    );

    setUnreadCount((previous) =>
      Math.max(0, previous - 1)
    );

    updateBell();
  }

  // OPEN NOTIFICATION

  async function openNotification(
    item: Notification
  ) {
    if (
      actionLock.current ||
      loading
    ) {
      return;
    }

    actionLock.current = true;

    setBusy(true);
    setError("");

    try {
      await markRead(item);

      router.push(
        `/thread/${encodeURIComponent(
          item.question_id
        )}`
      );

    } catch (err) {
      setError(getError(err));

    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  // MARK SINGLE AS READ WITHOUT OPENING

  async function markSingleRead(
    item: Notification
  ) {
    if (
      actionLock.current ||
      loading ||
      item.is_read
    ) {
      return;
    }

    actionLock.current = true;

    setBusy(true);
    setError("");

    try {
      await markRead(item);
      setSuccess("Notification marked as read.");

    } catch (err) {
      setError(getError(err));

    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  // MARK ALL AS READ

  async function markAllRead() {
    if (
      actionLock.current ||
      loading ||
      unreadCount === 0
    ) {
      return;
    }

    actionLock.current = true;

    setBusy(true);
    setError("");

    try {
      const { data, error: readError } =
        await supabase.rpc(
          "mark_all_notifications_read"
        );

      if (readError) {
        throw readError;
      }

      if (data !== true) {
        throw new Error(
          "Unable to update notifications."
        );
      }

      setItems((previous) =>
        previous.map((item) => ({
          ...item,
          is_read: true,
        }))
      );

      setUnreadCount(0);

      updateBell();

      setSuccess(
        "All notifications marked as read."
      );

      refreshNotifications();

    } catch (err) {
      setError(getError(err));

    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  // FILTER NOTIFICATIONS

  const visibleItems = items.filter((item) => {
    const matchesReadStatus =
      filter === "all" || !item.is_read;

    const matchesCategory =
      category === "all" ||
      item.type === category;

    return (
      matchesReadStatus &&
      matchesCategory
    );
  });

  const categories: {
    value: Category;
    label: string;
  }[] = [
    {
      value: "all",
      label: "All activity",
    },
    {
      value: "new_answer",
      label: "Answers",
    },
    {
      value: "accepted_answer",
      label: "Solutions",
    },
    {
      value: "helpful_vote",
      label: "Helpful votes",
    },
  ];

  // INTERFACE

  return (
    <div className="min-h-screen bg-[#f7f8f4] text-[#102e25]">

      {/* HEADER */}

      <header className="sticky top-0 z-30 border-b border-[#dce4d8] bg-white">

        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">

          <Link
            href="/home"
            className="text-3xl font-black tracking-tighter"
          >
            consult
            <span className="text-[#80a94a]">
              .
            </span>
          </Link>

          <nav className="hidden items-center gap-6 sm:flex">

            <Link
              href="/home"
              className="text-xs font-medium text-gray-500 hover:text-[#102e25]"
            >
              Community
            </Link>

            <Link
              href="/matching"
              className="text-xs font-medium text-gray-500 hover:text-[#102e25]"
            >
              Discover
            </Link>

            <Link
              href="/library"
              className="text-xs font-medium text-gray-500 hover:text-[#102e25]"
            >
              Library
            </Link>

          </nav>

          <div className="flex items-center gap-2">

            <NotificationBell />

            <Link
              href="/onboarding"
              aria-label="My profile"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#edf3e8] text-xs font-bold text-[#34785a]"
            >
              Me
            </Link>

          </div>

        </div>

      </header>

      {/* MAIN */}

      <main className="mx-auto max-w-3xl space-y-3 px-3 py-4 sm:px-5">

        {/* BACK LINK */}

        <Link
          href="/home"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-[#34785a]"
        >
          <Icon name="left" size={15} />
          Back to community
        </Link>

        {/* PAGE HEADING */}

        <div className="flex items-center justify-between gap-3">

          <div>

            <div className="flex flex-wrap items-center gap-2">

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Notifications
              </h1>

              {unreadCount > 0 && (
                <span className="rounded-full bg-[#d6f77b] px-2.5 py-1 text-[10px] font-bold">
                  {unreadCount} new
                </span>
              )}

            </div>

            <p className="mt-1 text-xs text-gray-500">
              Stay connected to your discussions.
            </p>

          </div>

          <button
            type="button"
            disabled={loading || busy}
            onClick={refreshNotifications}
            aria-label="Refresh notifications"
            className={button}
          >
            <Icon
              name="refresh"
              size={15}
              className={
                loading ? "animate-spin" : ""
              }
            />

            <span className="hidden sm:inline">
              Refresh
            </span>

          </button>

        </div>

        {/* NOTIFICATION INBOX */}

        <section className={`${card} overflow-hidden`}>

          {/* FILTER TABS */}

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#edf0eb] px-3">

            <div className="flex items-center gap-5">

              <button
                type="button"
                aria-pressed={filter === "all"}
                onClick={() => setFilter("all")}
                className={`border-b-2 py-3.5 text-xs font-semibold ${
                  filter === "all"
                    ? "border-[#34785a] text-[#102e25]"
                    : "border-transparent text-gray-500"
                }`}
              >
                All
              </button>

              <button
                type="button"
                aria-pressed={filter === "unread"}
                onClick={() => setFilter("unread")}
                className={`flex items-center gap-1.5 border-b-2 py-3.5 text-xs font-semibold ${
                  filter === "unread"
                    ? "border-[#34785a] text-[#102e25]"
                    : "border-transparent text-gray-500"
                }`}
              >
                Unread

                <span className="rounded-full bg-[#edf3e8] px-2 py-0.5 text-[10px] text-[#34785a]">
                  {unreadCount}
                </span>

              </button>

            </div>

            <button
              type="button"
              disabled={
                loading ||
                busy ||
                unreadCount === 0
              }
              onClick={() => void markAllRead()}
              className="flex items-center gap-1.5 text-[11px] font-semibold text-[#34785a] hover:underline disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Icon name="check" size={14} />

              Mark all as read

            </button>

          </div>

          {/* CATEGORY FILTERS */}

          <div className="flex gap-2 overflow-x-auto border-b border-[#edf0eb] p-3">

            {categories.map((item) => (

              <button
                key={item.value}
                type="button"
                aria-pressed={
                  category === item.value
                }
                onClick={() =>
                  setCategory(item.value)
                }
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
                  category === item.value
                    ? "bg-[#102e25] text-white"
                    : "bg-[#f3f5f1] text-gray-600 hover:bg-[#e7f0df]"
                }`}
              >
                {item.label}
              </button>

            ))}

          </div>

          {/* ERROR */}

          {error && (
            <div
              role="alert"
              className="m-3 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
            >

              <div>

                <p>{error}</p>

                <button
                  type="button"
                  disabled={busy || loading}
                  onClick={refreshNotifications}
                  className="mt-2 font-bold underline"
                >
                  Try again
                </button>

              </div>

              <button
                type="button"
                aria-label="Dismiss error"
                onClick={() => setError("")}
              >
                <Icon name="close" size={16} />
              </button>

            </div>
          )}

          {/* LOADING SKELETON */}

          {loading && (
            <div
              role="status"
              aria-label="Loading notifications"
              className="divide-y divide-[#edf0eb]"
            >

              {[1, 2, 3, 4].map((item) => (

                <div
                  key={item}
                  className="flex animate-pulse items-start gap-3 p-4"
                >

                  <div className="h-10 w-10 shrink-0 rounded-full bg-gray-100" />

                  <div className="flex-1 space-y-2">

                    <div className="h-3 w-2/3 rounded bg-gray-200" />

                    <div className="h-2.5 w-full rounded bg-gray-100" />

                    <div className="h-2 w-20 rounded bg-gray-100" />

                  </div>

                </div>

              ))}

            </div>
          )}

          {/* NOTIFICATION LIST */}

          {!loading && (
            <div className="divide-y divide-[#edf0eb]">

              {visibleItems.map((item) => {
                const style =
                  getNotificationStyle(item.type);

                return (
                  <article
                    key={item.id}
                    className={`group flex items-start gap-1 transition hover:bg-[#f0f5ec] ${
                      item.is_read
                        ? "bg-white"
                        : "bg-[#f5f9f0]"
                    }`}
                  >

                    {/* MAIN NOTIFICATION BUTTON */}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void openNotification(item)
                      }
                      className="flex min-w-0 flex-1 items-start gap-3 p-3.5 text-left disabled:opacity-60"
                    >

                      {/* TYPE ICON */}

                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${style.color}`}
                      >
                        <Icon
                          name={style.icon}
                          size={19}
                        />
                      </div>

                      {/* NOTIFICATION TEXT */}

                      <div className="min-w-0 flex-1">

                        <div className="flex items-center gap-2">

                          <span className="text-[10px] font-medium text-gray-400">
                            {style.label}
                          </span>

                          {!item.is_read && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[#34785a]" />
                          )}

                        </div>

                        <h2
                          className={`mt-1 break-words text-sm leading-5 ${
                            item.is_read
                              ? "font-medium"
                              : "font-bold"
                          }`}
                        >
                          {item.title}
                        </h2>

                        <p className="mt-1 break-words text-xs leading-5 text-gray-600">
                          {item.message}
                        </p>

                        <p className="mt-1.5 text-[10px] text-gray-400">
                          {formatTime(
                            item.created_at
                          )}
                        </p>

                      </div>

                      <Icon
                        name="right"
                        size={16}
                        className="mt-3 shrink-0 text-gray-400"
                      />

                    </button>

                    {/* MARK SINGLE AS READ */}

                    {!item.is_read && (
                      <button
                        type="button"
                        disabled={busy}
                        aria-label="Mark notification as read"
                        title="Mark as read"
                        onClick={() =>
                          void markSingleRead(item)
                        }
                        className="mr-2 mt-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#34785a] hover:bg-[#dce8d8] disabled:opacity-40"
                      >
                        <Icon
                          name="check"
                          size={17}
                        />
                      </button>
                    )}

                  </article>
                );
              })}

            </div>
          )}

          {/* EMPTY STATE */}

          {!loading &&
            !error &&
            visibleItems.length === 0 && (

              <div className="px-5 py-14 text-center">

                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#edf3e8] text-[#34785a]">

                  <Icon
                    name={
                      filter === "unread" &&
                      unreadCount === 0
                        ? "check"
                        : "bell"
                    }
                    size={26}
                  />

                </div>

                <h3 className="mt-4 text-base font-bold">

                  {filter === "unread" &&
                  unreadCount === 0
                    ? "You're all caught up"
                    : "No notifications to show"}

                </h3>

                <p className="mx-auto mt-2 max-w-xs text-xs leading-5 text-gray-500">

                  {filter === "unread" &&
                  unreadCount === 0
                    ? "You have read all your notifications."
                    : items.length > 0
                      ? "No notifications match these filters on this page."
                      : "Updates from your discussions will appear here."}

                </p>

                {filter !== "all" ||
                category !== "all" ? (

                  <button
                    type="button"
                    onClick={() => {
                      setFilter("all");
                      setCategory("all");
                    }}
                    className="mt-4 rounded-full bg-[#edf3e8] px-4 py-2.5 text-xs font-semibold text-[#34785a]"
                  >
                    View all activity
                  </button>

                ) : (

                  <Link
                    href="/home"
                    className="mt-4 inline-block rounded-full bg-[#102e25] px-4 py-2.5 text-xs font-semibold text-white"
                  >
                    Explore community
                  </Link>

                )}

              </div>

            )}

          {/* PAGINATION */}

          {!loading && (page > 0 || hasNext) && (

            <div className="flex items-center justify-between gap-3 border-t border-[#edf0eb] p-3">

              <button
                type="button"
                disabled={
                  page === 0 ||
                  loading ||
                  busy
                }
                onClick={() =>
                  changePage(page - 1)
                }
                className={button}
              >
                <Icon name="left" size={14} />
                Previous
              </button>

              <span className="text-xs text-gray-500">
                Page {page + 1}
              </span>

              <button
                type="button"
                disabled={
                  !hasNext ||
                  loading ||
                  busy
                }
                onClick={() =>
                  changePage(page + 1)
                }
                className={button}
              >
                Next
                <Icon name="right" size={14} />
              </button>

            </div>

          )}

        </section>

        {/* PRIVACY INFORMATION */}

        <section className="flex items-start gap-3 rounded-xl border border-[#dce4d8] bg-white p-3.5">

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#edf3e8] text-[#34785a]">
            <Icon name="shield" size={19} />
          </div>

          <div>

            <h2 className="text-xs font-bold">
              Your personal inbox
            </h2>

            <p className="mt-1 text-[11px] leading-5 text-gray-500">
              Keep track of answers, accepted
              solutions and helpful votes from
              your discussions.
            </p>

          </div>

        </section>

        {/* FOOTER */}

        <footer className="flex flex-wrap items-center justify-center gap-3 py-3 text-[10px] text-gray-400">

          <span>Consult</span>

          <span>·</span>

          <Link
            href="/home"
            className="hover:text-[#34785a]"
          >
            Community
          </Link>

          <span>·</span>

          <Link
            href="/library"
            className="hover:text-[#34785a]"
          >
            Knowledge Library
          </Link>

        </footer>

      </main>

      {/* SUCCESS TOAST */}

      {success && (
        <div
          role="status"
          className="fixed bottom-4 left-4 right-4 z-50 flex items-center gap-3 rounded-xl bg-[#102e25] px-4 py-3 text-white shadow-lg sm:left-auto sm:max-w-sm"
        >

          <Icon
            name="check"
            size={18}
            className="shrink-0 text-[#d6f77b]"
          />

          <p className="flex-1 text-xs font-medium">
            {success}
          </p>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setSuccess("")}
          >
            <Icon name="close" size={16} />
          </button>

        </div>
      )}

    </div>
  );
}
