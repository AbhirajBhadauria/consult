
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function NotificationBell() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadCount() {
      try {
        const { data, error } =
          await supabase.rpc("get_notifications", {
            p_limit: 1,
            p_offset: 0,
          });

        if (!active) return;

        if (error) {
          setCount(0);
          return;
        }

        const result = Array.isArray(data)
          ? data[0]
          : data;

        setCount(
          Number(result?.unread_count || 0)
        );

      } catch {
        if (active) {
          setCount(0);
        }
      }
    }

    void loadCount();

    const timer = window.setInterval(() => {
      void loadCount();
    }, 30000);

    window.addEventListener("focus", loadCount);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event) => {
        if (event === "SIGNED_OUT") {
          setCount(0);
        }
      }
    );

    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", loadCount);
      subscription.unsubscribe();
    };
  }, []);

  return (
    <Link
      href="/notifications"
      aria-label={`${count} unread notifications`}
      title="Notifications"
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#dce4d8] bg-white text-[#183c35] transition hover:bg-[#edf3e8]"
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
