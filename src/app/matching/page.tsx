
"use client";

import { useState } from "react";
import Link from "next/link";
import MatchedQuestions from "@/components/MatchedQuestions";

type Feed = "to_answer" | "like_you";

const tabs: {
  value: Feed;
  label: string;
  description: string;
}[] = [
  {
    value: "to_answer",
    label: "To Answer",
    description: "Help other sellers",
  },
  {
    value: "like_you",
    label: "Like You",
    description: "Connect with similar sellers",
  },
];

type IconName =
  | "arrow"
  | "message"
  | "users"
  | "home"
  | "plus"
  | "library";

function Icon({
  name,
  size = 18,
  className = "",
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {name === "arrow" && (
        <>
          <path d="m12 19-7-7 7-7" />
          <path d="M5 12h14" />
        </>
      )}

      {name === "message" && (
        <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-3.8-.9L3 21l1.9-5.7a9 9 0 0 1-.9-3.8 8.5 8.5 0 0 1 17 0Z" />
      )}

      {name === "users" && (
        <>
          <circle cx="9" cy="7" r="3" />
          <path d="M3 20v-3a6 6 0 0 1 12 0v3" />
          <path d="M16 4a3 3 0 0 1 0 6" />
          <path d="M21 20v-3a6 6 0 0 0-4-5.7" />
        </>
      )}

      {name === "home" && (
        <>
          <path d="m3 10 9-7 9 7v10H3Z" />
          <path d="M9 20v-7h6v7" />
        </>
      )}

      {name === "plus" && (
        <>
          <path d="M12 5v14" />
          <path d="M5 12h14" />
        </>
      )}

      {name === "library" && (
        <>
          <path d="M4 4h5v16H4z" />
          <path d="M9 4h5v16H9z" />
          <path d="m15 5 4-1 4 15-4 1z" />
        </>
      )}
    </svg>
  );
}

export default function MatchingPage() {
  const [feed, setFeed] =
    useState<Feed>("to_answer");

  return (
    <div className="min-h-screen bg-[#f7f8f4] text-[#102e25]">

      {/* =========================
          TOP NAVIGATION
      ========================= */}

      <header className="sticky top-0 z-40 border-b border-[#dce4d8] bg-white/95 backdrop-blur-md">

        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">

          {/* Brand */}

          <Link
            href="/home"
            aria-label="Consult home"
            className="shrink-0 text-2xl font-black tracking-[-0.07em] text-[#102e25]"
          >
            consult
            <span className="text-[#80a94a]">
              .
            </span>
          </Link>

          {/* Desktop navigation */}

          <nav
            aria-label="Main navigation"
            className="ml-6 hidden items-center gap-1 md:flex"
          >

            <Link
              href="/home"
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-[#64756a] hover:bg-[#f0f3ed] hover:text-[#102e25]"
            >
              <Icon name="home" size={15} />
              Community
            </Link>

            <span
              aria-current="page"
              className="flex items-center gap-1.5 rounded-lg bg-[#edf3e8] px-3 py-2 text-xs font-semibold text-[#34785a]"
            >
              <Icon name="users" size={15} />
              Recommended
            </span>

            <Link
              href="/library"
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-[#64756a] hover:bg-[#f0f3ed] hover:text-[#102e25]"
            >
              <Icon name="library" size={15} />
              Library
            </Link>

          </nav>

          <div className="ml-auto flex items-center gap-2">

            <Link
              href="/ask"
              className="flex shrink-0 items-center gap-1 rounded-full bg-[#102e25] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#285b47] sm:px-4"
            >
              <Icon name="plus" size={15} />
              Ask question
            </Link>

          </div>

        </div>

      </header>

      {/* =========================
          MAIN CONTENT
      ========================= */}

      <main className="mx-auto w-full max-w-3xl px-3 pb-8 pt-4 sm:px-5">

        {/* Breadcrumb */}

        <div className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px]">

          <Link
            href="/home"
            className="flex items-center gap-1 text-[#64756a] transition-colors hover:text-[#102e25]"
          >
            <Icon name="arrow" size={13} />
            Community
          </Link>

          <span className="text-[#a5afa7]">
            /
          </span>

          <span className="font-medium text-[#102e25]">
            Recommended
          </span>

        </div>

        {/* Page heading */}

        <div className="mb-3">

          <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">
            Recommended for you
          </h1>

          <p className="mt-1 text-xs leading-5 text-[#64756a]">
            Relevant conversations. Real seller experiences.
          </p>

        </div>

        {/* =========================
            FEED SWITCHER
        ========================= */}

        <div
          role="group"
          aria-label="Recommendation feed"
          className="mb-3 grid grid-cols-2 overflow-hidden rounded-xl border border-[#dce4d8] bg-white"
        >

          {tabs.map((tab) => {
            const active = feed === tab.value;

            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={active}
                onClick={() => setFeed(tab.value)}
                className={`relative flex min-w-0 items-center justify-center gap-2 px-2 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#34785a] ${
                  active
                    ? "bg-[#f5f8f2] text-[#102e25]"
                    : "text-[#879389] hover:bg-[#fafbf9] hover:text-[#102e25]"
                }`}
              >

                <Icon
                  name={
                    tab.value === "to_answer"
                      ? "message"
                      : "users"
                  }
                  size={18}
                  className="shrink-0"
                />

                <span className="min-w-0 text-left">

                  <span className="block text-xs font-semibold sm:text-sm">
                    {tab.label}
                  </span>

                  <span className="mt-0.5 hidden text-[10px] font-normal text-[#64756a] sm:block">
                    {tab.description}
                  </span>

                </span>

                {/* Active underline */}

                <span
                  className={`absolute inset-x-0 bottom-0 h-0.5 transition-colors ${
                    active
                      ? "bg-[#34785a]"
                      : "bg-transparent"
                  }`}
                />

              </button>
            );
          })}

        </div>

        {/* =========================
            PERSONALIZED FEED
        ========================= */}

        <div className="min-w-0">

          <MatchedQuestions
            key={feed}
            feed={feed}
          />

        </div>

        {/* Minimal footer */}

        <footer className="mt-5 border-t border-[#dce4d8] pt-3">

          <div className="flex flex-wrap items-center justify-between gap-2">

            <Link
              href="/home"
              className="text-sm font-black tracking-tight text-[#102e25]"
            >
              consult
              <span className="text-[#80a94a]">
                .
              </span>
            </Link>

            <div className="flex flex-wrap items-center gap-3 text-[10px] text-[#879389]">

              <Link
                href="/home"
                className="hover:text-[#34785a]"
              >
                Community
              </Link>

              <Link
                href="/library"
                className="hover:text-[#34785a]"
              >
                Knowledge library
              </Link>

              <Link
                href="/ask"
                className="hover:text-[#34785a]"
              >
                Ask a question
              </Link>

            </div>

          </div>

          <p className="mt-2 text-[10px] text-[#879389]">
            Built for sellers. Powered by community.
          </p>

        </footer>

      </main>

    </div>
  );
}
