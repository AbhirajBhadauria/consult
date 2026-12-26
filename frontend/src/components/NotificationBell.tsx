import { useEffect, useState } from "react";
import Link from "@/lib/routing";
import { Bell } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function NotificationBell() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadNotifications() {
      try {
        const { data, error } = await supabase.rpc(
          "get_notifications",
          {
            p_limit: 1,
            p_offset: 0,
          }
        );

        if (!active) return;

        if (error) {
          console.error("Notification error:", error.message);
          return;
        }

        const result = Array.isArray(data)
          ? data[0]
          : data;

        setCount(Number(result?.unread_count ?? 0));

      } catch (error) {
        console.error("Notification fetch failed:", error);
      }
    }

    void loadNotifications();

    const timer = window.setInterval(() => {
      void loadNotifications();
    }, 30000);

    const handleFocus = () => {
      void loadNotifications();
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  return (
    <Link
      href="/notifications"
      title="Notifications"
      aria-label={`${count} unread notifications`}
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-(--border) bg-(--surface) text-(--foreground) transition hover:bg-(--subtle)"
    >
      <Bell size={21} />

      {count > 0 && (
        <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-red-600 px-1 text-[10px] font-bold text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}