
"use client";

import Link from "next/link";
import { useState } from "react";

const features = [
  {
    icon: "◎",
    title: "Ask Questions",
    description: "Get practical answers to real business problems.",
    href: "/ask",
  },
  {
    icon: "♧",
    title: "Seller Community",
    description: "Connect with experienced online sellers.",
    href: "/onboarding",
  },
  {
    icon: "◇",
    title: "Stay Anonymous",
    description: "Discuss business challenges with confidence.",
    href: "/ask",
  },
  {
    icon: "▤",
    title: "Knowledge Library",
    description: "Explore practical solutions and seller insights.",
    href: "/library",
  },
];

const discussions = [
  {
    id: 1,
    category: "Growth",
    platform: "Amazon",
    question: "How can I improve my product visibility?",
    description:
      "Learn about product optimization, keywords and advertising.",
  },
  {
    id: 2,
    category: "Returns",
    platform: "Meesho",
    question: "How can I reduce product returns?",
    description:
      "Improve packaging, product descriptions and customer expectations.",
  },
  {
    id: 3,
    category: "Pricing",
    platform: "Flipkart",
    question: "How do I calculate my actual profit margin?",
    description:
      "Understand marketplace fees, shipping and product costs.",
  },
  {
    id: 4,
    category: "Growth",
    platform: "Shopify",
    question: "How can I increase my conversion rate?",
    description:
      "Improve product pages, customer trust and checkout experience.",
  },
];

const faqs = [
  {
    question: "What is Consult?",
    answer:
      "Consult is a community platform designed for Indian online sellers to exchange knowledge and solve business problems.",
  },
  {
    question: "Can I ask questions anonymously?",
    answer:
      "Consult is designed to support anonymous discussions without publicly revealing your identity.",
  },
  {
    question: "Who can use Consult?",
    answer:
      "Online sellers, entrepreneurs and business owners across different e-commerce platforms.",
  },
  {
    question: "What topics can I explore?",
    answer:
      "Pricing, returns, advertising, logistics, product sourcing and business growth.",
  },
];

export default function Home() {
  const [dark, setDark] = useState(false);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  function toggleTheme() {
    const nextTheme = !dark;

    setDark(nextTheme);

    document.documentElement.setAttribute(
      "data-theme",
      nextTheme ? "dark" : "light"
    );
  }

  const filteredDiscussions = discussions.filter((item) => {
    const categoryMatch =
      category === "All" || item.category === category;

    const searchMatch = (
      item.question +
      item.description +
      item.platform +
      item.category
    )
      .toLowerCase()
      .includes(search.toLowerCase());

    return categoryMatch && searchMatch;
  });

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">

      {/* NAVBAR */}

      <nav className="navbar">

        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-10">

          <Link
            href="/"
            className="text-3xl font-extrabold tracking-tighter"
          >
            Consult<span className="text-[#80a94a]">.</span>
          </Link>

          <div className="hidden items-center gap-8 lg:flex">

            <a href="#features" className="nav-link">
              Features
            </a>

            <a href="#discussions" className="nav-link">
              Community
            </a>

            <Link href="/library" className="nav-link">
              Library
            </Link>

            <a href="#faq" className="nav-link">
              About
            </a>

          </div>

          <div className="flex items-center gap-3">

            {/* Dark mode switch */}

            <button
              type="button"
              onClick={toggleTheme}
              className={`theme-switch ${dark ? "is-dark" : ""}`}
              aria-label="Toggle dark mode"
              aria-pressed={dark}
            >
              <span className="theme-thumb" />

              <span className="theme-icon sun-icon">
                ☀
              </span>

              <span className="theme-icon moon-icon">
                ☾
              </span>
            </button>

            <Link
              href="/login"
              className="nav-link hidden sm:block"
            >
              Login
            </Link>

            <Link
              href="/onboarding"
              className="btn-dark hidden md:inline-flex"
            >
              Get Started ↗
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle navigation"
              aria-expanded={menuOpen}
              className="rounded-xl border border-[var(--border)] px-4 py-2 text-xl lg:hidden"
            >
              {menuOpen ? "✕" : "☰"}
            </button>

          </div>

        </div>

        {/* Mobile navigation */}

        {menuOpen && (
          <div className="fade-up flex flex-col gap-5 border-t border-[var(--border)] p-6 lg:hidden">

            <a
              href="#features"
              onClick={() => setMenuOpen(false)}
            >
              Features
            </a>

            <a
              href="#discussions"
              onClick={() => setMenuOpen(false)}
            >
              Community
            </a>

            <Link href="/library">
              Library
            </Link>

            <Link href="/login">
              Login
            </Link>

            <Link
              href="/onboarding"
              className="btn-primary"
            >
              Get Started ↗
            </Link>

          </div>
        )}

      </nav>

      {/* HERO SECTION */}

      <section className="mx-auto max-w-7xl px-5 pt-8 md:px-10">

        <div className="hero-section grid items-center gap-10 lg:grid-cols-2">

          <div>

            <span className="eyebrow fade-up">
              Built for Indian online sellers
            </span>

            <h1 className="hero-title fade-up delay-1 mt-8">
              Don&apos;t sell alone.
              <br />
              <span>Grow together.</span>
            </h1>

            <p className="hero-description fade-up delay-2 mt-6">
              Real answers from real sellers. Ask anonymously,
              solve business challenges and learn from people
              who have already been there.
            </p>

            <div className="fade-up delay-3 mt-9 flex flex-wrap gap-4">

              <Link href="/ask" className="btn-primary">
                Ask a Question →
              </Link>

              <Link
                href="/library"
                className="btn-secondary"
              >
                Explore Library
              </Link>

            </div>

            <div className="mt-8 flex flex-wrap gap-5 text-xs text-[#c5d6ca]">

              <span>✓ Anonymous by design</span>

              <span>✓ Seller-first community</span>

            </div>

          </div>

          {/* Discussion preview */}

          <div className="fade-up delay-3">

            <div className="floating rounded-3xl border border-white/20 bg-white/10 p-7 backdrop-blur-xl">

              <div className="flex items-center justify-between">

                <span className="text-xs font-bold tracking-wider text-[#d6f77b]">
                  ✦ EXAMPLE DISCUSSION
                </span>

                <span className="text-[#d6f77b]">
                  ◇
                </span>

              </div>

              <div className="mt-7 flex items-center gap-4">

                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#d6f77b] text-xl font-bold text-[#102e25]">
                  S
                </div>

                <div>

                  <p className="font-semibold text-white">
                    Anonymous Seller
                  </p>

                  <p className="text-xs text-white/60">
                    Seller Community
                  </p>

                </div>

              </div>

              <h3 className="mt-6 text-2xl font-bold leading-relaxed text-white">
                How do I reduce return rates without
                affecting my sales?
              </h3>

              <span className="mt-4 inline-block rounded-lg bg-white/10 px-3 py-2 text-xs text-[#d6f77b]">
                Returns &amp; Logistics
              </span>

              <p className="mt-6 border-t border-white/20 pt-5 text-sm text-white/70">
                Discover how other sellers approach packaging,
                product descriptions and customer expectations.
              </p>

              <Link
                href="/library"
                className="btn-primary mt-6 w-full"
              >
                Explore Discussions ↗
              </Link>

            </div>

          </div>

        </div>

      </section>

      {/* SELLING PLATFORMS */}

      <section className="mx-auto max-w-6xl px-6 py-16 text-center">

        <p className="text-xs font-semibold tracking-widest text-[var(--muted)]">
          FOR SELLERS ACROSS PLATFORMS
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-8 md:gap-16">

          {["amazon", "Flipkart", "meesho", "Shopify"].map(
            (brand) => (
              <span
                key={brand}
                className="text-2xl font-extrabold tracking-tighter text-[var(--muted)] transition-all duration-300 hover:-translate-y-1 hover:text-[var(--foreground)] md:text-3xl"
              >
                {brand}
              </span>
            )
          )}

        </div>

      </section>

      {/* FEATURES */}

      <section
        id="features"
        className="mx-auto max-w-7xl px-5 py-16 md:px-10"
      >

        <div className="mb-12 text-center">

          <span className="eyebrow">
            Why Consult?
          </span>

          <h2 className="mt-6 text-4xl font-extrabold md:text-5xl">
            Everything you need
            <br />
            <span className="gradient-text">
              to grow your business.
            </span>
          </h2>

          <p className="mx-auto mt-5 max-w-xl text-[var(--muted)]">
            A dedicated space to learn, connect and solve
            the challenges of online selling.
          </p>

        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

          {features.map((feature, index) => (

            <Link
              key={feature.title}
              href={feature.href}
              className="interactive-card accent-card group flex min-h-[260px] flex-col"
            >

              <div className="flex items-center justify-between">

                <div className="card-icon text-3xl">
                  {feature.icon}
                </div>

                <span className="text-sm opacity-50">
                  0{index + 1}
                </span>

              </div>

              <h3 className="mt-7 text-xl font-bold">
                {feature.title}
              </h3>

              <p className="mt-3 text-sm opacity-75">
                {feature.description}
              </p>

              <div className="mt-auto pt-6 text-sm font-bold">
                Explore
                <span className="ml-2 inline-block transition-transform group-hover:translate-x-2">
                  ↗
                </span>
              </div>

            </Link>

          ))}

        </div>

      </section>

      {/* DISCUSSIONS */}

      <section
        id="discussions"
        className="mx-auto max-w-7xl px-5 py-16 md:px-10"
      >

        <span className="eyebrow">
          Knowledge Community
        </span>

        <h2 className="mt-6 text-4xl font-extrabold md:text-5xl">
          Real problems.
          <br />
          <span className="gradient-text">
            Practical solutions.
          </span>
        </h2>

        <p className="mt-4 text-[var(--muted)]">
          Explore common challenges faced by online sellers.
        </p>

        {/* Category filters */}

        <div className="mt-9 flex flex-wrap items-center justify-between gap-5">

          <div className="flex flex-wrap gap-2">

            {["All", "Growth", "Returns", "Pricing"].map(
              (item) => (

                <button
                  key={item}
                  type="button"
                  aria-pressed={category === item}
                  onClick={() => setCategory(item)}
                  className={`rounded-full border px-5 py-3 text-sm font-semibold transition-all ${
                    category === item
                      ? "border-[#d6f77b] bg-[#d6f77b] text-[#102e25]"
                      : "border-[var(--border)] bg-[var(--surface)]"
                  }`}
                >
                  {item}
                </button>

              )
            )}

          </div>

          {/* Search */}

          <input
            type="search"
            placeholder="Search discussions..."
            aria-label="Search discussions"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full sm:w-72"
          />

        </div>

        {/* Discussion cards */}

        <div className="mt-7 grid gap-5 md:grid-cols-2">

          {filteredDiscussions.map((item) => (

            <article
              key={item.id}
              className="interactive-card fade-up"
            >

              <div className="flex items-center justify-between">

                <span className="text-sm font-bold text-[var(--muted)]">
                  {item.platform}
                </span>

                <span className="rounded-full bg-[#d6f77b] px-3 py-1 text-xs font-bold text-[#102e25]">
                  {item.category}
                </span>

              </div>

              <p className="mt-4 text-xs text-[var(--muted)]">
                EXAMPLE TOPIC
              </p>

              <h3 className="mt-3 text-xl font-bold">
                {item.question}
              </h3>

              <p className="mt-4 text-sm text-[var(--muted)]">
                {item.description}
              </p>

              <Link
                href="/library"
                className="mt-6 inline-block text-sm font-bold hover:underline"
              >
                Explore Topic ↗
              </Link>

            </article>

          ))}

        </div>

        {/* Empty search results */}

        {filteredDiscussions.length === 0 && (

          <div className="interactive-card mt-6 py-12 text-center">

            <h3 className="text-xl font-bold">
              No discussions found
            </h3>

            <p className="mt-3 text-[var(--muted)]">
              Try another keyword or category.
            </p>

            <button
              type="button"
              className="btn-primary mt-6"
              onClick={() => {
                setSearch("");
                setCategory("All");
              }}
            >
              Reset Filters
            </button>

          </div>

        )}

      </section>

      {/* HOW IT WORKS */}

      <section className="mx-auto max-w-7xl px-5 py-16 md:px-10">

        <div className="rounded-3xl bg-[#102e25] p-8 text-white md:p-16">

          <div className="text-center">

            <span className="eyebrow">
              Simple by design
            </span>

            <h2 className="mt-6 text-4xl font-extrabold md:text-5xl">
              From question
              <br />
              <span className="text-[#d6f77b]">
                to clarity.
              </span>
            </h2>

          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">

            {[
              {
                title: "Ask",
                text: "Share your business challenges with the seller community.",
              },
              {
                title: "Connect",
                text: "Learn from sellers who have faced similar problems.",
              },
              {
                title: "Grow",
                text: "Apply practical insights and make better decisions.",
              },
            ].map((step, index) => (

              <div
                key={step.title}
                className="rounded-2xl border border-white/20 bg-white/5 p-7 transition-all duration-300 hover:-translate-y-2 hover:bg-white/10"
              >

                <span className="text-4xl font-extrabold text-[#d6f77b]">
                  0{index + 1}
                </span>

                <h3 className="mt-6 text-2xl font-bold">
                  {step.title}
                </h3>

                <p className="mt-3 text-sm text-white/70">
                  {step.text}
                </p>

              </div>

            ))}

          </div>

        </div>

      </section>

      {/* FAQ */}

      <section
        id="faq"
        className="mx-auto max-w-3xl px-6 py-16"
      >

        <div className="mb-10 text-center">

          <span className="eyebrow">
            Frequently Asked Questions
          </span>

          <h2 className="mt-6 text-4xl font-extrabold">
            Have questions?
          </h2>

        </div>

        <div className="space-y-4">

          {faqs.map((faq, index) => (

            <div
              key={faq.question}
              className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
            >

              <button
                type="button"
                aria-expanded={openFaq === index}
                aria-controls={`faq-${index}`}
                onClick={() =>
                  setOpenFaq(openFaq === index ? null : index)
                }
                className="flex w-full items-center justify-between gap-4 p-6 text-left font-semibold"
              >

                {faq.question}

                <span className="text-2xl">
                  {openFaq === index ? "−" : "+"}
                </span>

              </button>

              <div
                id={`faq-${index}`}
                aria-hidden={openFaq !== index}
                className={`grid transition-all duration-300 ${
                  openFaq === index
                    ? "grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0"
                }`}
              >

                <div className="overflow-hidden">

                  <p className="px-6 pb-6 text-sm text-[var(--muted)]">
                    {faq.answer}
                  </p>

                </div>

              </div>

            </div>

          ))}

        </div>

      </section>

      {/* FINAL CTA */}

      <section className="mx-auto max-w-7xl px-5 py-16 md:px-10">

        <div className="rounded-3xl bg-[#d6f77b] px-6 py-20 text-center text-[#102e25]">

          <h2 className="text-5xl font-extrabold tracking-tighter md:text-6xl">
            Better sellers.
            <br />
            Together.
          </h2>

          <p className="mx-auto mt-6 max-w-lg">
            Your next business breakthrough could start
            with a simple question.
          </p>

          <Link
            href="/onboarding"
            className="btn-dark mt-8 inline-flex"
          >
            Join Consult ↗
          </Link>

        </div>

      </section>

      {/* FOOTER */}

      <footer className="border-t border-[var(--border)] bg-[var(--surface)]">

        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-8 px-6 py-12">

          <div>

            <Link
              href="/"
              className="text-3xl font-extrabold tracking-tighter"
            >
              Consult<span className="text-[#80a94a]">.</span>
            </Link>

            <p className="mt-4 text-sm text-[var(--muted)]">
              Built for sellers, by sellers.
            </p>

          </div>
 vcv  vvv         vbg
          <div className="flex flex-wrap items-center gap-6 text-sm">

            <Link href="/ask">Ask a Question</Link>

            <Link href="/library">Library</Link>

            <Link href="/login">Login</Link>

            <a href="#faq">FAQs</a>

          </div>

        </div>

        <div className="border-t border-[var(--border)] p-5 text-center text-xs text-[var(--muted)]">
          Consult. All rights reserved.
          Made for Indian online sellers.
        </div>

      </footer>

    </main>
  );
}
