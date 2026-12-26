
import { useEffect, useState } from "react";

import Link, { useRouter } from "@/lib/routing";

import { supabase } from "@/lib/supabase";

import {
  Bell,
  ArrowLeft,
  MessageSquare,
  ThumbsUp,
  CheckCircle,
  RefreshCw,
  ChevronRight,
} from "lucide-react";

type Notification = {
  id: string;
  type: string;
  title: string;
  message: string;
  question_id: string;
  answer_id: string | null;
  is_read: boolean;
  created_at: string;
};

const PAGE_SIZE = 30;

function getError(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error
  ) {
    return String(error.message);
  }

  return "Something went wrong. Try again.";
}

export default function NotificationsPage() {
  const router = useRouter();

  const [items, setItems] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [refresh, setRefresh] = useState(0);

  // LOAD NOTIFICATIONS

  useEffect(() => {
    let active = true;

    async function loadNotifications() {
      setLoading(true);
      setError("");

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (!active) return;

        if (authError) throw authError;

        if (!user) {
          router.replace("/login");
          return;
        }

        const { data, error: fetchError } =
          await supabase.rpc("get_notifications", {
            p_limit: PAGE_SIZE + 1,
            p_offset: page * PAGE_SIZE,
          });

        if (!active) return;

        if (fetchError) throw fetchError;

        const result = Array.isArray(data)
          ? data[0]
          : data;

        if (!result || typeof result !== "object") {
          throw new Error("Invalid notification response.");
        }

        const notifications: Notification[] =
          Array.isArray(result.notifications)
            ? result.notifications
            : [];

        setUnreadCount(
          Number(result.unread_count ?? 0)
        );

        setHasNext(notifications.length > PAGE_SIZE);
        setItems(notifications.slice(0, PAGE_SIZE));

      } catch (err) {
        if (active) {
          setError(getError(err));
          setItems([]);
          setHasNext(false);
        }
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

  // MARK ONE AS READ

  async function openNotification(item: Notification) {
    if (busy || loading) return;

    setBusy(true);
    setError("");

    try {
      if (!item.is_read) {
        const { data, error: readError } =
          await supabase.rpc("mark_notification_read", {
            p_notification_id: item.id,
          });

        if (readError) throw readError;

        if (data !== true) {
          throw new Error("Notification could not be updated.");
        }
      }

      router.push(
        `/thread/${encodeURIComponent(item.question_id)}`
      );

    } catch (err) {
      setError(getError(err));
    } finally {
      setBusy(false);
    }
  }

  // MARK ALL AS READ

  async function markAllRead() {
    if (busy || loading || unreadCount === 0) return;

    setBusy(true);
    setError("");

    try {
      const { data, error: readError } =
        await supabase.rpc("mark_all_notifications_read");

      if (readError) throw readError;

      if (data !== true) {
        throw new Error("Unable to update notifications.");
      }

      setItems((previous) =>
        previous.map((item) => ({
          ...item,
          is_read: true,
        }))
      );

      setUnreadCount(0);
      setRefresh((previous) => previous + 1);

    } catch (err) {
      setError(getError(err));
    } finally {
      setBusy(false);
    }
  }

  // FILTER NOTIFICATIONS

  const visibleItems = items.filter(
    (item) => filter === "all" || !item.is_read
  );

  return (
    <main className="min-h-screen bg-(--subtle) text-(--foreground)">

      {/* HEADER */}

      <header className="sticky top-0 z-30 border-b border-(--border) bg-(--surface)">

        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4">

          <Link
            href="/home"
            className="text-3xl font-semibold tracking-tight"
          >
            consult
            <span className="text-(--accent)">.</span>
          </Link>

          <div className="relative rounded-xl bg-(--subtle) p-3">

            <Bell size={22} />

            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}

          </div>

        </div>

      </header>

      {/* MAIN CONTENT */}

      <div className="mx-auto max-w-3xl space-y-5 p-4">

        <Link
          href="/home"
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-(--accent)"
        >
          <ArrowLeft size={17} />
          Back to community
        </Link>

        <div className="flex items-center justify-between gap-3">

          <div>
            <h1 className="text-3xl font-bold">
              Notifications
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Stay updated with your discussions.
            </p>
          </div>

          <button
            type="button"
            disabled={loading || busy}
            onClick={() => setRefresh((value) => value + 1)}
            className="flex items-center gap-2 rounded-xl border border-(--border) bg-(--surface) px-3 py-2 text-sm disabled:opacity-40"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

        </div>

        {/* NOTIFICATION CARD */}

        <section className="overflow-hidden rounded-xl border border-(--border) bg-(--surface)">

          {/* FILTERS */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">

            <div className="flex gap-2">

              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                  filter === "all"
                    ? "bg-(--ink) text-white"
                    : "bg-(--subtle) text-gray-600"
                }`}
              >
                All
              </button>

              <button
                type="button"
                onClick={() => setFilter("unread")}
                className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                  filter === "unread"
                    ? "bg-(--ink) text-white"
                    : "bg-(--subtle) text-gray-600"
                }`}
              >
                Unread ({unreadCount})
              </button>

            </div>

            <button
              type="button"
              onClick={() => void markAllRead()}
              disabled={busy || loading || unreadCount === 0}
              className="text-sm font-semibold text-(--accent) disabled:opacity-40"
            >
              {busy ? "Please wait..." : "Mark all as read"}
            </button>

          </div>

          {/* ERROR */}

          {error && (
            <div
              role="alert"
              className="m-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {/* LOADING */}

          {loading && (
            <div className="flex flex-col items-center py-16">

              <RefreshCw
                size={26}
                className="animate-spin text-(--accent)"
              />

              <p className="mt-3 text-sm text-gray-500">
                Loading notifications...
              </p>

            </div>
          )}

          {/* NOTIFICATION LIST */}

          {!loading &&
            visibleItems.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={busy}
                onClick={() => void openNotification(item)}
                className={`flex w-full items-start gap-4 border-b border-gray-100 p-4 text-left transition hover:bg-[#edf3e8] disabled:opacity-50 ${
                  item.is_read
                    ? "bg-(--surface)"
                    : "bg-[#f5f9f0]"
                }`}
              >

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e7f0df] text-(--accent)">

                  {item.type === "new_answer" ? (
                    <MessageSquare size={21} />
                  ) : item.type === "accepted_answer" ? (
                    <CheckCircle size={21} />
                  ) : item.type === "helpful_vote" ? (
                    <ThumbsUp size={21} />
                  ) : (
                    <Bell size={21} />
                  )}

                </div>

                <div className="min-w-0 flex-1">

                  <h2 className="text-sm font-bold">
                    {item.title}
                  </h2>

                  <p className="mt-1 break-words text-sm text-gray-600">
                    {item.message}
                  </p>

                  <p className="mt-2 text-xs text-gray-400">
                    {new Date(item.created_at).toLocaleString("en-IN")}
                  </p>

                </div>

                {!item.is_read && (
                  <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-(--accent)" />
                )}

                <ChevronRight
                  size={17}
                  className="mt-1 shrink-0 text-gray-400"
                />

              </button>
            ))}

          {/* EMPTY STATE */}

          {!loading &&
            !error &&
            visibleItems.length === 0 && (
              <div className="px-5 py-16 text-center">

                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-(--subtle)">
                  <Bell size={28} className="text-(--accent)" />
                </div>

                <h2 className="mt-4 font-bold">
                  {filter === "unread"
                    ? "No unread notifications on this page"
                    : "No notifications yet"}
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                  {filter === "unread"
                    ? "Check other pages for older notifications."
                    : "Updates from your discussions will appear here."}
                </p>

                <Link
                  href="/home"
                  className="mt-5 inline-block rounded-xl bg-(--ink) px-5 py-3 text-sm font-semibold text-white"
                >
                  Explore community
                </Link>

              </div>
            )}

          {/* PAGINATION */}

          <div className="flex items-center justify-between border-t p-4">

            <button
              type="button"
              disabled={page === 0 || loading || busy}
              onClick={() => setPage((value) => value - 1)}
              className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
            >
              Previous
            </button>

            <span className="text-sm text-gray-500">
              Page {page + 1}
            </span>

            <button
              type="button"
              disabled={!hasNext || loading || busy}
              onClick={() => setPage((value) => value + 1)}
              className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
            >
              Next
            </button>

          </div>

        </section>

        <footer className="py-5 text-center text-xs text-gray-400">
          Consult · Seller Community
        </footer>

      </div>

    </main>
  );
}
