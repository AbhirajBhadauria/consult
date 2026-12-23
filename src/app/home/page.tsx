"use client";
import NotificationBell from "@/components/NotificationBell";


import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Home,
  BookOpen,
  Users,
  UserRound,
  MessageSquare,
  ArrowRight,
  Plus,
  LogOut,
  LoaderCircle,
  CircleAlert,
  ShieldCheck,
  Settings,
  Menu,
  X,
  Lightbulb,
} from "lucide-react";

import { supabase } from "@/lib/supabase";
import MatchedQuestions from "@/components/MatchedQuestions";

type Feed = "to_answer" | "like_you";

type Profile = {
  full_name: string | null;
  public_name: string | null;
  anonymous_name: string | null;
  default_identity: string | null;
  business_name: string | null;
  platform: string | null;
  category: string | null;
  monthly_orders: string | null;
};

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

const tabs = [
  {
    value: "to_answer" as const,
    label: "To Answer",
    icon: MessageSquare,
  },
  {
    value: "like_you" as const,
    label: "Like You",
    icon: Users,
  },
];

const cardClass =
  "rounded-xl border border-[#dce4d8] bg-white p-3";

function getErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return fallback;
}

/* =========================
   SIDEBAR NAVIGATION
========================= */

function SidebarNavigation({
  loggingOut,
  onLogout,
  onNavigate,
}: {
  loggingOut: boolean;
  onLogout: () => void;
  onNavigate?: () => void;
}) {
  return (
    <nav
      aria-label="Workspace navigation"
      className="space-y-1"
    >
      <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-[#879389]">
        Workspace
      </p>

      {navigation.map((item) => {
        const Icon = item.icon;
        const active = item.href === "/home";

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium transition-colors ${
              active
                ? "bg-[#e6eddf] font-semibold text-[#102e25]"
                : "text-[#64756a] hover:bg-[#edf3e8] hover:text-[#102e25]"
            }`}
          >
            <Icon size={17} className="shrink-0" />

            {item.label}
          </Link>
        );
      })}

      <div className="my-3 border-t border-[#dce4d8]" />

      <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-[#879389]">
        Quick access
      </p>

      <Link
        href="/ask"
        onClick={onNavigate}
        className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs text-[#64756a] hover:bg-[#edf3e8]"
      >
        <Plus size={17} />
        Ask a question
      </Link>

      <Link
        href="/matching"
        onClick={onNavigate}
        className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs text-[#64756a] hover:bg-[#edf3e8]"
      >
        <MessageSquare size={17} />
        Find discussions
      </Link>

      <div className="my-3 border-t border-[#dce4d8]" />

      <button
        type="button"
        disabled={loggingOut}
        onClick={onLogout}
        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs text-[#64756a] transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
      >
        {loggingOut ? (
          <LoaderCircle
            size={17}
            className="animate-spin"
          />
        ) : (
          <LogOut size={17} />
        )}

        {loggingOut ? "Logging out..." : "Log out"}
      </button>
    </nav>
  );
}

/* =========================
   MAIN HOME PAGE
========================= */

export default function HomePage() {
  const router = useRouter();

  const [profile, setProfile] =
    useState<Profile | null>(null);

  const [feed, setFeed] =
    useState<Feed>("to_answer");

  const [loading, setLoading] = useState(true);

  const [loggingOut, setLoggingOut] =
    useState(false);

  const [mobileMenu, setMobileMenu] =
    useState(false);

  const [error, setError] = useState("");

  const [retry, setRetry] = useState(0);

  /* =========================
     LOAD AUTHENTICATED PROFILE
  ========================= */

  useEffect(() => {
    let active = true;

    async function loadProfile() {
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

        const { data, error: profileError } =
          await supabase
            .from("profiles")
            .select(
              "full_name,public_name,anonymous_name,default_identity,business_name,platform,category,monthly_orders"
            )
            .eq("id", user.id)
            .maybeSingle();

        if (!active) return;

        if (profileError) {
          throw profileError;
        }

        if (!data) {
          router.replace("/onboarding");
          return;
        }

        setProfile(data as Profile);
        setError("");
        setLoading(false);

      } catch (err) {
        if (!active) return;

        setError(
          getErrorMessage(
            err,
            "Unable to load your seller profile."
          )
        );

        setLoading(false);
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [router, retry]);

  /* =========================
     LOGOUT
  ========================= */

  async function logout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setError("");

    try {
      const { error: logoutError } =
        await supabase.auth.signOut();

      if (logoutError) {
        throw logoutError;
      }

      setProfile(null);
      setLoading(true);

      router.replace("/login");
      router.refresh();

    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to log out. Please try again."
        )
      );

      setLoggingOut(false);
    }
  }

  function retryProfile() {
    setLoading(true);
    setError("");
    setRetry((previous) => previous + 1);
  }

  /* =========================
     LOADING SCREEN
  ========================= */

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f8f4]">
        <div role="status" className="text-center">

          <h1 className="text-4xl font-black tracking-[-0.07em] text-[#102e25]">
            consult
            <span className="text-[#80a94a]">.</span>
          </h1>

          <LoaderCircle
            size={22}
            className="mx-auto mt-5 animate-spin text-[#34785a]"
          />

          <p className="mt-2 text-xs text-[#64756a]">
            Loading your community...
          </p>

        </div>
      </div>
    );
  }

  /* =========================
     PROFILE ERROR SCREEN
  ========================= */

  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f8f4] p-4">

        <div className="w-full max-w-sm rounded-xl border border-[#dce4d8] bg-white p-6 text-center">

          <CircleAlert
            size={28}
            className="mx-auto text-red-500"
          />

          <h1 className="mt-3 text-lg font-bold text-[#102e25]">
            Unable to load your profile
          </h1>

          <p
            role="alert"
            className="mt-2 text-xs leading-5 text-[#64756a]"
          >
            {error || "Please sign in to continue."}
          </p>

          <div className="mt-4 flex justify-center gap-2">

            <Link
              href="/login"
              className="rounded-full border border-[#dce4d8] px-4 py-2 text-xs font-medium text-[#64756a]"
            >
              Sign in
            </Link>

            <button
              type="button"
              onClick={retryProfile}
              className="rounded-full bg-[#102e25] px-4 py-2 text-xs font-semibold text-white"
            >
              Try again
            </button>

          </div>

        </div>

      </div>
    );
  }

  /* =========================
     PROFILE INFORMATION
  ========================= */

  const firstName =
    profile.full_name?.trim().split(/\s+/)[0] ||
    profile.public_name ||
    "Seller";

  const isAnonymous =
    profile.default_identity !== "public";

  const displayName = isAnonymous
    ? profile.anonymous_name || "Anonymous Seller"
    : profile.public_name || "Seller";

  const initials = (
    profile.public_name?.trim() || firstName
  )
    .charAt(0)
    .toUpperCase();

  const sellerDetails = [
    {
      label: "Marketplace",
      value: profile.platform || "Not specified",
    },
    {
      label: "Product category",
      value: profile.category || "Not specified",
    },
    {
      label: "Monthly orders",
      value: profile.monthly_orders || "Not specified",
    },
  ];

  /* =========================
     DASHBOARD
  ========================= */

  return (
    <div className="min-h-screen bg-[#f7f8f4] text-[#102e25]">

      {/* GLOBAL NAVIGATION */}

      <header className="sticky top-0 z-40 border-b border-[#dce4d8] bg-white/95 backdrop-blur-md">

        <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-3 px-3 sm:px-5">

          <button
            type="button"
            aria-label={
              mobileMenu
                ? "Close navigation"
                : "Open navigation"
            }
            aria-expanded={mobileMenu}
            aria-controls="mobile-navigation"
            onClick={() =>
              setMobileMenu((previous) => !previous)
            }
            className="rounded-lg p-1.5 text-[#64756a] hover:bg-[#edf3e8] lg:hidden"
          >
            {mobileMenu ? (
              <X size={21} />
            ) : (
              <Menu size={21} />
            )}
          </button>

          <Link
            href="/home"
            aria-label="Consult home"
            className="shrink-0 text-[27px] font-black leading-none tracking-[-0.07em]"
          >
            consult
            <span className="text-[#80a94a]">.</span>
          </Link>

          {/* Desktop links */}

          <nav
            aria-label="Main navigation"
            className="ml-5 hidden items-center gap-1 md:flex"
          >

            <Link
              href="/home"
              aria-current="page"
              className="flex items-center gap-1.5 rounded-lg bg-[#edf3e8] px-3 py-2 text-xs font-semibold text-[#34785a]"
            >
              <Home size={15} />
              Community
            </Link>

            <Link
              href="/matching"
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-[#64756a] hover:bg-[#edf3e8]"
            >
              <Users size={15} />
              Discover
            </Link>

            <Link
              href="/library"
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-[#64756a] hover:bg-[#edf3e8]"
            >
              <BookOpen size={15} />
              Library
            </Link>

          </nav>

          {/* Header actions */}

          <div className="ml-auto flex items-center gap-2">

            <Link
              href="/ask"
              className="flex shrink-0 items-center gap-1 rounded-full bg-[#102e25] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#285b47] sm:px-4"
            >
              <Plus size={15} />

              <span className="hidden sm:inline">
                Ask question
              </span>

              <span className="sm:hidden">Ask</span>
            </Link>

            <Link
              href="/onboarding"
              aria-label="My profile"
              title="My profile"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#edf3e8] text-sm font-bold text-[#34785a] hover:bg-[#dce8d5]"
            >
              {initials}
            </Link>

          </div>

        </div>

        {/* Mobile navigation */}

        {mobileMenu && (
          <div
            id="mobile-navigation"
            className="border-t border-[#dce4d8] bg-white p-3 lg:hidden"
          >
            <SidebarNavigation
              loggingOut={loggingOut}
              onLogout={() => void logout()}
              onNavigate={() => setMobileMenu(false)}
            />
          </div>
        )}

      </header>

      {/* =========================
          RESPONSIVE GRID
      ========================= */}

      <div className="mx-auto grid w-full max-w-[1440px] items-start gap-4 px-3 py-3 sm:px-5 lg:grid-cols-[200px_minmax(0,1fr)] xl:grid-cols-[210px_minmax(0,1fr)_245px]">

        {/* =========================
            LEFT SIDEBAR
        ========================= */}

        <aside className="hidden lg:sticky lg:top-[68px] lg:block">

          <div className="border-r border-[#dce4d8] pr-3">

            <SidebarNavigation
              loggingOut={loggingOut}
              onLogout={() => void logout()}
            />

            <div className="mt-4 border-t border-[#dce4d8] px-3 pt-3">

              <p className="text-xs font-semibold">
                Better together.
              </p>

              <p className="mt-1 text-[11px] leading-5 text-[#64756a]">
                A community for sellers to exchange
                knowledge and practical experience.
              </p>

              <Link
                href="/matching"
                className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#34785a] hover:underline"
              >
                Explore community
                <ArrowRight size={13} />
              </Link>

            </div>

          </div>

        </aside>

        {/* =========================
            CENTER CONTENT
        ========================= */}

        <main className="mx-auto w-full min-w-0 max-w-3xl space-y-3">

          {/* Compact welcome section */}

          <div className="flex flex-wrap items-center justify-between gap-2">

            <div className="min-w-0">

              <p className="text-[10px] font-semibold uppercase tracking-widest text-[#34785a]">
                Your seller community
              </p>

              <h1 className="mt-1 break-words text-2xl font-bold tracking-tight sm:text-[28px]">
                Welcome back, {firstName}.
              </h1>

              <p className="mt-1 text-xs leading-5 text-[#64756a]">
                Learn, share and grow with other sellers.
              </p>

            </div>

          </div>

          {/* Seller information */}

          {(profile.platform || profile.category) && (
            <div className="flex flex-wrap items-center gap-1.5">

              {profile.platform && (
                <span className="rounded-full bg-[#e6eddf] px-2.5 py-1 text-[10px] font-medium text-[#34785a]">
                  {profile.platform}
                </span>
              )}

              {profile.category && (
                <span className="rounded-full border border-[#dce4d8] bg-white px-2.5 py-1 text-[10px] font-medium text-[#64756a]">
                  {profile.category}
                </span>
              )}

              {profile.monthly_orders && (
                <span className="text-[10px] text-[#879389]">
                  {profile.monthly_orders} orders/month
                </span>
              )}

            </div>
          )}

          {/* =========================
              QUESTION COMPOSER
          ========================= */}

          <section className="overflow-hidden rounded-xl border border-[#dce4d8] bg-white">

            <div className="flex items-center gap-2.5 p-3">

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#edf3e8] text-[#34785a]">

                {isAnonymous ? (
                  <ShieldCheck size={19} />
                ) : (
                  <span className="text-sm font-bold">
                    {initials}
                  </span>
                )}

              </div>

              <Link
                href="/ask"
                className="min-w-0 flex-1 rounded-full border border-[#e5e9e2] bg-[#f7f8f4] px-4 py-2.5 text-xs text-[#879389] transition hover:border-[#80a94a] hover:bg-white sm:text-sm"
              >
                What do you need help with today?
              </Link>

            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#edf0eb] px-3 py-2">

              <div className="flex items-center gap-1.5 text-[11px] text-[#64756a]">

                {isAnonymous ? (
                  <ShieldCheck
                    size={14}
                    className="text-[#34785a]"
                  />
                ) : (
                  <UserRound size={14} />
                )}

                {isAnonymous
                  ? "Anonymous by default"
                  : "Public by default"}

              </div>

              <Link
                href="/ask"
                className="rounded-full bg-[#d6f77b] px-4 py-2 text-xs font-semibold text-[#102e25] transition hover:bg-[#c8ed60]"
              >
                Ask question
              </Link>

            </div>

          </section>

          {/* Quick navigation */}

          <div className="grid grid-cols-2 gap-2">

            <Link
              href="/matching"
              className="flex min-w-0 items-center gap-2 rounded-lg border border-[#dce4d8] bg-white px-3 py-2.5 text-xs font-medium transition hover:border-[#80a94a]"
            >
              <Users
                size={17}
                className="shrink-0 text-[#34785a]"
              />

              <span className="min-w-0 flex-1">
                Discover sellers
              </span>

              <ArrowRight
                size={13}
                className="shrink-0 text-[#879389]"
              />
            </Link>

            <Link
              href="/library"
              className="flex min-w-0 items-center gap-2 rounded-lg border border-[#dce4d8] bg-white px-3 py-2.5 text-xs font-medium transition hover:border-[#80a94a]"
            >
              <BookOpen
                size={17}
                className="shrink-0 text-[#34785a]"
              />

              <span className="min-w-0 flex-1">
                Knowledge library
              </span>

              <ArrowRight
                size={13}
                className="shrink-0 text-[#879389]"
              />
            </Link>

          </div>

          {/* =========================
              FEED TABS
          ========================= */}

          <div
            role="group"
            aria-label="Community feed"
            className="flex items-center gap-5 border-b border-[#dce4d8]"
          >

            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = feed === tab.value;

              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFeed(tab.value)}
                  className={`relative flex items-center gap-1.5 whitespace-nowrap px-1 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                    active
                      ? "text-[#102e25]"
                      : "text-[#879389] hover:text-[#34785a]"
                  }`}
                >

                  <Icon size={16} />

                  {tab.label}

                  <span
                    className={`absolute inset-x-0 bottom-0 h-0.5 rounded-full ${
                      active
                        ? "bg-[#34785a]"
                        : "bg-transparent"
                    }`}
                  />

                </button>
              );
            })}

            <Link
              href="/matching"
              className="ml-auto hidden items-center gap-1 text-[11px] font-medium text-[#64756a] hover:text-[#34785a] sm:flex"
            >
              Explore more
              <ArrowRight size={13} />
            </Link>

          </div>

          {/* Error notification */}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
            >

              <CircleAlert
                size={16}
                className="shrink-0"
              />

              <p className="min-w-0 flex-1 break-words">
                {error}
              </p>

              <button
                type="button"
                aria-label="Dismiss error"
                onClick={() => setError("")}
              >
                <X size={15} />
              </button>

            </div>
          )}

          {/* =========================
              REAL PERSONALIZED FEED
          ========================= */}

          <MatchedQuestions
            key={feed}
            feed={feed}
          />

          {/* Mobile profile access */}

          <Link
            href="/onboarding"
            className="flex items-center justify-between rounded-xl border border-[#dce4d8] bg-white p-3 text-xs font-semibold xl:hidden"
          >

            <span className="flex items-center gap-2">
              <Settings
                size={16}
                className="text-[#34785a]"
              />
              Manage your seller profile
            </span>

            <ArrowRight size={15} />

          </Link>

          {/* Mobile privacy information */}

          <div className="flex items-start gap-2 border-t border-[#dce4d8] pt-3 xl:hidden">

            <ShieldCheck
              size={16}
              className="shrink-0 text-[#34785a]"
            />

            <p className="text-[11px] leading-5 text-[#64756a]">
              Respect seller privacy. Avoid sharing
              confidential customer or business information.
            </p>

          </div>

          {/* Footer */}

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#dce4d8] py-3">

            <span className="text-[10px] text-[#879389]">
              Consult · Seller Community
            </span>

            <div className="flex items-center gap-3">

              <Link
                href="/library"
                className="text-[10px] text-[#64756a] hover:text-[#34785a]"
              >
                Library
              </Link>

              <Link
                href="/ask"
                className="text-[10px] text-[#64756a] hover:text-[#34785a]"
              >
                Ask a question
              </Link>

            </div>

          </footer>

        </main>

        {/* =========================
            RIGHT SIDEBAR
        ========================= */}

        <aside className="hidden space-y-3 xl:sticky xl:top-[68px] xl:block">

          {/* Private seller profile */}

          <section className={cardClass}>

            <div className="flex items-center gap-2">

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#edf3e8] text-base font-bold text-[#34785a]">
                {initials}
              </div>

              <div className="min-w-0 flex-1">

                <h2 className="break-words text-sm font-semibold">
                  {profile.full_name || firstName}
                </h2>

                <p className="mt-0.5 break-words text-[11px] text-[#64756a]">
                  {profile.business_name || "Online seller"}
                </p>

              </div>

              <Link
                href="/onboarding"
                aria-label="Edit profile"
                title="Edit profile"
                className="rounded-lg p-1.5 text-[#879389] hover:bg-[#edf3e8] hover:text-[#34785a]"
              >
                <Settings size={16} />
              </Link>

            </div>

            <div className="my-3 border-t border-[#edf0eb]" />

            <dl className="space-y-2.5">

              {sellerDetails.map((item) => (
                <div key={item.label}>

                  <dt className="text-[10px] text-[#879389]">
                    {item.label}
                  </dt>

                  <dd className="mt-0.5 break-words text-xs font-semibold">
                    {item.value}
                  </dd>

                </div>
              ))}

            </dl>

            <Link
              href="/onboarding"
              className="mt-3 block rounded-full border border-[#dce4d8] py-2 text-center text-xs font-semibold text-[#34785a] hover:bg-[#edf3e8]"
            >
              Edit seller profile
            </Link>

          </section>

          {/* Posting identity */}

          <section className={cardClass}>

            <div className="flex items-center gap-2">

              <ShieldCheck
                size={18}
                className="text-[#34785a]"
              />

              <h2 className="text-xs font-semibold">
                Posting identity
              </h2>

            </div>

            <div className="mt-2 flex items-center gap-2 rounded-lg bg-[#f7f8f4] p-2.5">

              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#edf3e8] text-[#34785a]">

                {isAnonymous ? (
                  <ShieldCheck size={17} />
                ) : (
                  <UserRound size={17} />
                )}

              </div>

              <div className="min-w-0">

                <p className="break-words text-xs font-semibold">
                  {displayName}
                </p>

                <p className="mt-0.5 text-[10px] text-[#64756a]">
                  {isAnonymous
                    ? "Anonymous by default"
                    : "Public by default"}
                </p>

              </div>

            </div>

            <p className="mt-2 text-[11px] leading-5 text-[#64756a]">
              Choose how your name appears whenever
              you publish a question or answer.
            </p>

            <Link
              href="/onboarding"
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#34785a] hover:underline"
            >
              Manage preferences
              <ArrowRight size={13} />
            </Link>

          </section>

          {/* Community guidelines */}

          <section className={cardClass}>

            <div className="flex items-center gap-2">

              <Lightbulb
                size={17}
                className="text-[#34785a]"
              />

              <h2 className="text-xs font-semibold">
                Community guidelines
              </h2>

            </div>

            <ol className="mt-3 space-y-2">

              {[
                "Share practical and relevant advice.",
                "Respect other sellers and their privacy.",
                "Avoid spam and misleading information.",
                "Protect confidential customer data.",
              ].map((rule, index) => (
                <li
                  key={rule}
                  className="flex items-start gap-2"
                >

                  <span className="text-[10px] font-semibold text-[#34785a]">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <span className="text-[11px] leading-5 text-[#64756a]">
                    {rule}
                  </span>

                </li>
              ))}

            </ol>

          </section>

          {/* Sidebar footer */}

          <div className="px-1 text-[10px] leading-5 text-[#879389]">

            <p className="text-xs font-bold text-[#102e25]">
              consult.
            </p>

            <p className="mt-1">
              Built for sellers.
              <br />
              Powered by community.
            </p>

          </div>

        </aside>

      </div>

    </div>
  );
}
