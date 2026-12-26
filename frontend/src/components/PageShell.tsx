import NotificationBell from "@/components/NotificationBell";
import Link from "@/lib/routing";
import { usePathname } from "@/lib/routing";
import { useState } from "react";
import type { ReactNode } from "react";

const navigation = [
  {
    name: "Overview",
    href: "/home",
    icon: "dashboard",
  },
  {
    name: "Ask Question",
    href: "/ask",
    icon: "message",
  },
  {
    name: "Knowledge Library",
    href: "/library",
    icon: "book",
  },
  {
    name: "My Profile",
    href: "/onboarding",
    icon: "user",
  },
];

const icons: Record<string, ReactNode> = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),

  message: (
    <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z" />
  ),

  book: (
    <>
      <path d="M12 7v14" />
      <path d="M3 4c4-1 7 0 9 3 2-3 5-4 9-3v15c-4-1-7 0-9 2-2-2-5-3-9-2z" />
    </>
  ),

  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
    </>
  ),

  menu: (
    <>
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h16" />
    </>
  ),

  close: (
    <>
      <path d="m6 6 12 12" />
      <path d="M18 6 6 18" />
    </>
  ),

  panel: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 3v18" />
    </>
  ),

  moon: (
    <path d="M20.9 13.35A9 9 0 0 1 10.65 3.1 9 9 0 1 0 20.9 13.35Z" />
  ),

  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2" />
      <path d="m5 5 1.5 1.5M17.5 17.5 19 19" />
      <path d="m5 19 1.5-1.5M17.5 6.5 19 5" />
    </>
  ),

  arrow: (
    <>
      <path d="M7 17 17 7" />
      <path d="M7 7h10v10" />
    </>
  ),

  shield: (
    <>
      <path d="m12 22 7-4V5l-7-3-7 3v13z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),

  chevron: (
    <path d="m9 18 6-6-6-6" />
  ),
};

function Icon({
  name,
  size = 20,
}: {
  name: string;
  size?: number;
}) {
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
      aria-hidden="true"
      className="shrink-0"
    >
      {icons[name]}
    </svg>
  );
}

export default function PageShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const pathname = usePathname();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [dark, setDark] = useState(false);

  function toggleTheme() {
    const currentlyDark =
      document.documentElement.getAttribute("data-theme") ===
      "dark";

    const nextTheme = !currentlyDark;

    setDark(nextTheme);

    document.documentElement.setAttribute(
      "data-theme",
      nextTheme ? "dark" : "light"
    );
  }

  return (
    <div className="min-h-screen bg-(--background) text-(--foreground)">

      {/* ================= MOBILE OVERLAY ================= */}

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* ================= SIDEBAR ================= */}

      <aside
        id="workspace-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col overflow-hidden bg-[#102e25] text-white transition-all duration-300 ${
          collapsed ? "lg:w-22" : "lg:w-64"
        } ${
          mobileOpen
            ? "w-64 translate-x-0"
            : "w-64 -translate-x-full lg:translate-x-0"
        }`}
      >

        {/* Brand */}

        <div className="flex h-22 shrink-0 items-center justify-between border-b border-white/10 px-6">

          <Link
            href="/"
            className="text-3xl font-extrabold tracking-tighter"
          >
            <span className={collapsed ? "lg:hidden" : ""}>
              Consult
            </span>

            <span
              className={
                collapsed
                  ? "hidden text-[#d6f77b] lg:inline"
                  : "hidden"
              }
            >
              C
            </span>

            <span className="text-[#d6f77b]">.</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-2 hover:bg-white/10 lg:hidden"
          >
            <Icon name="close" />
          </button>

        </div>

        {/* Workspace label */}

        <div className="px-4 pt-8">

          <p
            className={`mb-4 px-3 text-xs font-semibold tracking-widest text-[#9db7a5] ${
              collapsed ? "lg:hidden" : ""
            }`}
          >
            WORKSPACE
          </p>

          {/* Navigation links */}

          <nav className="space-y-2">

            {navigation.map((item) => {
              const active =
                pathname === item.href ||
                pathname.startsWith(item.href + "/");

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? "page" : undefined}
                  aria-label={item.name}
                  title={collapsed ? item.name : undefined}
                  className={`group flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold transition-all duration-300 ${
                    active
                      ? "bg-[#d6f77b] text-[#102e25] shadow-lg shadow-black/10"
                      : "text-[#c5d6ca] hover:translate-x-1 hover:bg-white/10 hover:text-white"
                  }`}
                >

                  <Icon name={item.icon} size={21} />

                  <span
                    className={`whitespace-nowrap ${
                      collapsed ? "lg:hidden" : ""
                    }`}
                  >
                    {item.name}
                  </span>

                  {active && (
                    <span
                      className={`ml-auto h-2 w-2 rounded-full bg-[#102e25] ${
                        collapsed ? "lg:hidden" : ""
                      }`}
                    />
                  )}

                </Link>
              );
            })}

          </nav>

        </div>

        {/* Quick action */}

        <div
          className={`px-4 pt-8 ${
            collapsed ? "lg:hidden" : ""
          }`}
        >

          <Link
            href="/ask"
            onClick={() => setMobileOpen(false)}
            className="btn-primary w-full"
          >
            + New Question
          </Link>

        </div>

        {/* Sidebar bottom */}

        <div className="mt-auto p-4">

          <div
            className={`mb-5 rounded-2xl border border-white/10 bg-white/5 p-4 ${
              collapsed ? "lg:hidden" : ""
            }`}
          >

            <div className="mb-3 text-[#d6f77b]">
              <Icon name="shield" size={25} />
            </div>

            <h3 className="text-sm font-bold">
              Your privacy matters.
            </h3>

            <p className="mt-2 text-xs leading-relaxed text-[#b4c7b8]">
              Connect, learn and share your business challenges
              with confidence.
            </p>

          </div>

          <div
            className={`flex items-center gap-3 border-t border-white/10 pt-5 ${
              collapsed ? "lg:justify-center" : ""
            }`}
          >

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#d6f77b] font-bold text-[#102e25]">
              S
            </div>

            <div className={collapsed ? "lg:hidden" : ""}>

              <p className="text-sm font-semibold">
                Seller Workspace
              </p>

              <p className="text-xs text-[#9db7a5]">
                Consult Community
              </p>

            </div>

          </div>

        </div>

      </aside>

      {/* ================= MAIN AREA ================= */}

      <div
        className={`min-h-screen transition-all duration-300 ${
          collapsed ? "lg:ml-22" : "lg:ml-64"
        }`}
      >

        {/* ================= TOP NAVBAR ================= */}

        <header className="navbar">

          <div className="flex h-22 items-center justify-between gap-4 px-5 md:px-8">

            <div className="flex items-center gap-4">

              {/* Mobile menu */}

              <button
                type="button"
                aria-label="Open navigation"
                aria-expanded={mobileOpen}
                aria-controls="workspace-sidebar"
                onClick={() => setMobileOpen(true)}
                className="rounded-xl border border-(--border) p-3 transition-all hover:bg-(--surface) lg:hidden"
              >
                <Icon name="menu" />
              </button>

              {/* Desktop sidebar collapse */}

              <button
                type="button"
                aria-label={
                  collapsed
                    ? "Expand sidebar"
                    : "Collapse sidebar"
                }
                aria-expanded={!collapsed}
                onClick={() => setCollapsed(!collapsed)}
                className="hidden rounded-xl border border-(--border) p-3 transition-all hover:bg-(--surface) lg:block"
              >
                <Icon name="panel" />
              </button>

              {/* Breadcrumb */}

              <div className="hidden items-center gap-2 text-sm sm:flex">

                <Link
                  href="/home"
                  className="text-(--muted) hover:underline"
                >
                  Workspace
                </Link>

                <Icon name="chevron" size={15} />

                <span className="font-semibold">
                  {title}
                </span>

              </div>

              <Link
                href="/"
                className="text-2xl font-extrabold tracking-tighter sm:hidden"
              >
                Consult.
              </Link>

            </div>

{/* Right navigation */}

<div className="flex items-center gap-3">

  <NotificationBell />



              {/* Theme toggle */}

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle colour theme"
                className="rounded-xl border border-(--border) bg-(--surface) p-3 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"
              >
                <Icon
                  name={dark ? "sun" : "moon"}
                  size={20}
                />
              </button>

              {/* Ask button */}

              <Link
                href="/ask"
                className="btn-primary hidden sm:inline-flex"
              >
                Ask Question
                <Icon name="arrow" size={17} />
              </Link>

              {/* Profile */}

              <Link
                href="/onboarding"
                aria-label="Open seller profile"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#80a94a] bg-[#d6f77b] font-bold text-[#102e25] transition-transform hover:scale-110"
              >
                S
              </Link>

            </div>

          </div>

        </header>

        {/* ================= PAGE CONTENT ================= */}

        <main className="mx-auto max-w-7xl px-5 py-8 md:px-10 md:py-12">

          {/* Page heading */}

          <div className="fade-up mb-8">

            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-(--border) bg-(--surface) px-3 py-2 text-xs font-semibold">

              <span className="status-dot" />

              Seller Workspace

            </div>

            <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
              {title}
            </h1>

            <p className="mt-3 text-sm text-(--muted)">
              Learn, connect and grow with the Consult community.
            </p>

          </div>

          {/* Dynamic content */}

          <div className="fade-up delay-1 rounded-3xl border border-(--border) bg-(--surface) p-5 shadow-sm md:p-8">

            {children}

          </div>

          {/* Bottom privacy note */}

          <div className="mt-8 flex items-center justify-center gap-2 text-xs text-(--muted)">

            <Icon name="shield" size={16} />

            Built for sellers, by sellers.

          </div>

        </main>

        {/* ================= FOOTER ================= */}

        <footer className="mx-auto max-w-7xl px-6 pb-8">

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-(--border) pt-6 text-xs text-(--muted)">

            <p>Consult. Seller Community Platform.</p>

            <div className="flex gap-5">

              <Link href="/" className="hover:underline">
                Homepage
              </Link>

              <Link href="/library" className="hover:underline">
                Library
              </Link>

              <Link href="/ask" className="hover:underline">
                Community
              </Link>

            </div>

          </div>

        </footer>

      </div>

    </div>
  );
}
