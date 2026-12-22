import QuestionFeed from "@/components/QuestionFeed";
"use client";

import Link from "next/link";
import PageShell from "@/components/PageShell";
import { useState, useMemo } from "react";

import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  CircleHelp,
  Filter,
  Flame,
  Globe,
  LayoutGrid,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from "lucide-react";

/* ========================================
   SAMPLE COMMUNITY DATA
======================================== */

const questions = [
  {
    id: 1,
    platform: "Meesho",
    topic: "Shipping & RTO",
    question: "How can I reduce my high RTO rate?",
    description:
      "My return-to-origin rate is increasing despite confirming orders with customers. What strategies have worked for other sellers?",
    seller: "Fashion seller",
    location: "Rajasthan",
    answers: 4,
    votes: 24,
    time: "2 hours ago",
    initials: "FS",
    trending: true,
  },
  {
    id: 2,
    platform: "Amazon",
    topic: "Advertising",
    question: "How can I reduce my advertising costs?",
    description:
      "My advertising expenses are increasing every month. Looking for practical ways to improve ROAS without reducing sales.",
    seller: "Electronics seller",
    location: "Maharashtra",
    answers: 7,
    votes: 38,
    time: "4 hours ago",
    initials: "ES",
    trending: true,
  },
  {
    id: 3,
    platform: "Flipkart",
    topic: "Pricing",
    question: "How should I price my new products?",
    description:
      "I am launching a new product category. How do experienced sellers balance competitive pricing and healthy profit margins?",
    seller: "Home products seller",
    location: "Delhi",
    answers: 3,
    votes: 16,
    time: "6 hours ago",
    initials: "HS",
    trending: false,
  },
  {
    id: 4,
    platform: "Meesho",
    topic: "Product Listings",
    question: "How can I improve my product visibility?",
    description:
      "My products are getting very few impressions. Should I focus on better images, keywords or product pricing?",
    seller: "Accessories seller",
    location: "Gujarat",
    answers: 5,
    votes: 19,
    time: "8 hours ago",
    initials: "AS",
    trending: false,
  },
  {
    id: 5,
    platform: "Amazon",
    topic: "Inventory",
    question: "How do you manage slow-moving inventory?",
    description:
      "Some of my products have been sitting in inventory for months. What is the best way to clear stock without major losses?",
    seller: "Lifestyle seller",
    location: "Karnataka",
    answers: 8,
    votes: 31,
    time: "1 day ago",
    initials: "LS",
    trending: true,
  },
  {
    id: 6,
    platform: "Flipkart",
    topic: "Growth",
    question: "When should I expand to another marketplace?",
    description:
      "My current store is performing consistently. I want to understand when it makes sense to start selling on multiple platforms.",
    seller: "Beauty seller",
    location: "Punjab",
    answers: 0,
    votes: 12,
    time: "1 day ago",
    initials: "BS",
    trending: false,
  },
];

const platforms = [
  "All Platforms",
  "Meesho",
  "Amazon",
  "Flipkart",
];

const topics = [
  "All Topics",
  "Shipping & RTO",
  "Advertising",
  "Pricing",
  "Product Listings",
  "Inventory",
  "Growth",
];

const platformColors: Record<string, string> = {
  Meesho: "bg-[#fce7f3] text-[#9d174d]",
  Amazon: "bg-[#fff0d5] text-[#92400e]",
  Flipkart: "bg-[#e0eaff] text-[#1e40af]",
};

const trendingTopics = [
  {
    name: "Shipping & RTO",
    icon: "📦",
  },
  {
    name: "Advertising",
    icon: "📈",
  },
  {
    name: "Pricing",
    icon: "₹",
  },
  {
    name: "Product Listings",
    icon: "🛍",
  },
  {
    name: "Inventory",
    icon: "📋",
  },
];

/* ========================================
   DASHBOARD COMPONENT
======================================== */

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("To Answer");
  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState("All Platforms");
  const [topic, setTopic] = useState("All Topics");
  const [sort, setSort] = useState("Latest");

  const [saved, setSaved] = useState<number[]>([]);
  const [upvoted, setUpvoted] = useState<number[]>([]);

  const [showFilters, setShowFilters] = useState(false);

  const [notification, setNotification] = useState("");

  /* ========================================
     INTERACTIVE FUNCTIONS
  ======================================== */

  function toggleBookmark(id: number) {
    const alreadySaved = saved.includes(id);

    setSaved((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );

    setNotification(
      alreadySaved
        ? "Question removed from saved items."
        : "Question saved to your collection."
    );
  }

  function toggleVote(id: number) {
    setUpvoted((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }

  function resetFilters() {
    setSearch("");
    setPlatform("All Platforms");
    setTopic("All Topics");
    setSort("Latest");
    setActiveTab("To Answer");
  }

  /* ========================================
     SEARCH, FILTERING AND SORTING
  ======================================== */

  const filteredQuestions = useMemo(() => {
    let result = questions.filter((question) => {
      const matchesSearch = `
        ${question.question}
        ${question.description}
        ${question.platform}
        ${question.topic}
        ${question.seller}
      `
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      const matchesPlatform =
        platform === "All Platforms" ||
        question.platform === platform;

      const matchesTopic =
        topic === "All Topics" ||
        question.topic === topic;

      const matchesTab =
        activeTab === "Saved"
          ? saved.includes(question.id)
          : activeTab === "Like You"
            ? question.platform === "Meesho"
            : activeTab === "Unanswered"
              ? question.answers === 0
              : true;

      return (
        matchesSearch &&
        matchesPlatform &&
        matchesTopic &&
        matchesTab
      );
    });

    if (sort === "Most Popular") {
      result = [...result].sort(
        (a, b) =>
          b.votes +
          Number(upvoted.includes(b.id)) -
          a.votes -
          Number(upvoted.includes(a.id))
      );
    }

    if (sort === "Most Answers") {
      result = [...result].sort(
        (a, b) => b.answers - a.answers
      );
    }

    if (sort === "Least Answers") {
      result = [...result].sort(
        (a, b) => a.answers - b.answers
      );
    }

    return result;
  }, [
    search,
    platform,
    topic,
    activeTab,
    saved,
    sort,
    upvoted,
  ]);

  const totalAnswers = questions.reduce(
    (total, question) => total + question.answers,
    0
  );

  const stats = [
    {
      title: "Community Questions",
      value: questions.length,
      icon: MessageSquare,
      description: "Explore discussions",
      color: "bg-[#e4f0e7] text-[#216044]",
    },
    {
      title: "Community Answers",
      value: totalAnswers,
      icon: Users,
      description: "Shared knowledge",
      color: "bg-[#e5eaff] text-[#3649a4]",
    },
    {
      title: "Saved Questions",
      value: saved.length,
      icon: Bookmark,
      description: "Your collection",
      color: "bg-[#fff0d5] text-[#925400]",
    },
    {
      title: "Unanswered",
      value: questions.filter((q) => q.answers === 0).length,
      icon: CircleHelp,
      description: "Share your experience",
      color: "bg-[#fce7f3] text-[#9d174d]",
    },
  ];

  return (
    <PageShell title="Seller Dashboard">

      <div className="space-y-8">

        {/* ========================================
            HERO BANNER
        ======================================== */}

        <section className="relative isolate overflow-hidden rounded-3xl bg-[#102e25] p-7 text-white md:p-10">

          {/* Decorative background */}

          <div className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-[#80a94a]/25 blur-3xl" />

          <div className="pointer-events-none absolute -bottom-40 right-10 h-80 w-80 rounded-full bg-[#34785a]/30 blur-3xl" />

          <div
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                "linear-gradient(#ffffff20 1px, transparent 1px), linear-gradient(90deg, #ffffff20 1px, transparent 1px)",
              backgroundSize: "40px 40px",
            }}
          />

          <div className="pointer-events-none absolute -right-20 top-10 h-80 w-80 rounded-full border border-white/10" />

          <div className="pointer-events-none absolute -right-10 top-20 h-60 w-60 rounded-full border border-white/10" />

          <div className="relative z-10">

            <div className="inline-flex items-center gap-2 rounded-full border border-[#d6f77b]/25 bg-[#d6f77b]/10 px-4 py-2 text-xs font-semibold text-[#d6f77b]">

              <Sparkles size={15} />

              YOUR SELLER COMMUNITY

            </div>

            <h2 className="mt-6 max-w-3xl text-3xl font-black leading-tight tracking-tighter md:text-5xl">

              Better decisions start with

              <span className="block text-[#d6f77b]">
                better conversations.
              </span>

            </h2>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#bfd2c5] md:text-base">

              Discover practical insights, connect with
              experienced sellers and solve real business
              challenges together.

            </p>

            <div className="mt-8 flex flex-wrap gap-3">

              <Link
                href="/ask"
                className="group inline-flex items-center gap-2 rounded-xl bg-[#d6f77b] px-6 py-4 text-sm font-bold text-[#102e25] transition-all duration-300 hover:-translate-y-1 hover:bg-[#c6ed58] hover:shadow-xl active:scale-95"
              >

                <Plus size={19} />

                Ask a Question

                <ArrowRight
                  size={17}
                  className="transition-transform group-hover:translate-x-1"
                />

              </Link>

              <Link
                href="/library"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-4 text-sm font-semibold text-white transition-all hover:bg-white/15"
              >

                <BookOpen size={18} />

                Explore Library

              </Link>

            </div>

          </div>

        </section>

        {/* ========================================
            STATISTICS CARDS
        ======================================== */}

        <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">

          {stats.map((stat) => (

            <article
              key={stat.title}
              className="group rounded-2xl border border-(--border) bg-(--surface) p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg md:p-5"
            >

              <div className="flex items-center justify-between gap-2">

                <div className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${stat.color}`}>

                  <stat.icon size={22} />

                </div>

                <TrendingUp
                  size={17}
                  className="text-(--muted)"
                />

              </div>

              <p className="mt-5 text-3xl font-black tracking-tight tabular-nums">

                {stat.value}

              </p>

              <h3 className="mt-2 text-xs font-bold md:text-sm">

                {stat.title}

              </h3>

              <p className="mt-1 text-xs text-(--muted)">

                {stat.description}

              </p>

            </article>

          ))}

        </section>

        {/* ========================================
            COMMUNITY FEED AND RIGHT SIDEBAR
        ======================================== */}

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">

          {/* ========================================
              MAIN DISCUSSION FEED
          ======================================== */}

          <section className="min-w-0 space-y-5">

            {/* Section heading */}

            <div className="flex flex-wrap items-center justify-between gap-4">

              <div>

                <h2 className="text-2xl font-black tracking-tight">

                  Community discussions

                </h2>

                <p className="mt-1 text-sm text-(--muted)">

                  Learn from sellers who understand your journey.

                </p>

              </div>

              <div className="flex items-center gap-2 rounded-full border border-(--border) bg-(--surface) px-3 py-2 text-xs font-semibold">

                <Globe size={15} />

                Seller Network

              </div>

            </div>

            {/* ========================================
                INTERACTIVE TABS
            ======================================== */}

            <div
              role="group"
              aria-label="Discussion categories"
              className="flex gap-1 overflow-x-auto rounded-2xl border border-(--border) bg-(--surface) p-1.5"
            >

              {[
                {
                  name: "To Answer",
                  icon: MessageSquare,
                },
                {
                  name: "Like You",
                  icon: Users,
                },
                {
                  name: "Unanswered",
                  icon: CircleHelp,
                },
                {
                  name: "Saved",
                  icon: Bookmark,
                },
              ].map((tab) => (

                <button
                  key={tab.name}
                  type="button"
                  aria-pressed={activeTab === tab.name}
                  onClick={() => setActiveTab(tab.name)}
                  className={`flex shrink-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-3 text-xs font-bold transition-all duration-300 ${
                    activeTab === tab.name
                      ? "bg-[#102e25] text-[#d6f77b] shadow-md"
                      : "text-(--muted) hover:bg-[#80a94a]/10 hover:text-(--foreground)"
                  }`}
                >

                  <tab.icon size={16} />

                  {tab.name}

                  {tab.name === "Saved" && saved.length > 0 && (

                    <span className="rounded-full bg-[#80a94a]/20 px-2 py-0.5">

                      {saved.length}

                    </span>

                  )}

                </button>

              ))}

            </div>

            {/* ========================================
                SEARCH AND FILTER BAR
            ======================================== */}

            <div className="rounded-2xl border border-(--border) bg-(--surface) p-3">

              <div className="flex items-center gap-2">

                <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-(--border) px-3 focus-within:border-[#80a94a] focus-within:ring-2 focus-within:ring-[#80a94a]/15">

                  <Search
                    size={19}
                    className="shrink-0 text-(--muted)"
                  />

                  <input
                    type="search"
                    value={search}
                    aria-label="Search discussions"
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                    placeholder="Search discussions..."
                    className="w-full min-w-0 border-0! bg-transparent! px-0! py-3! text-sm outline-none! shadow-none!"
                  />

                  {search && (

                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      aria-label="Clear search"
                      className="text-(--muted)"
                    >

                      <X size={17} />

                    </button>

                  )}

                </div>

                <button
                  type="button"
                  onClick={() => setShowFilters(!showFilters)}
                  aria-expanded={showFilters}
                  aria-controls="discussion-filters"
                  className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-all ${
                    showFilters
                      ? "border-[#80a94a] bg-[#d6f77b] text-[#102e25]"
                      : "border-(--border) hover:bg-[#80a94a]/10"
                  }`}
                >

                  <Filter size={17} />

                  <span className="hidden sm:inline">
                    Filters
                  </span>

                </button>

              </div>

              {/* Expandable filters */}

              {showFilters && (

                <div
                  id="discussion-filters"
                  className="dashboard-enter mt-4 grid gap-3 border-t border-(--border) pt-4 sm:grid-cols-2"
                >

                  <div>

                    <label
                      htmlFor="platform-filter"
                      className="mb-2 block text-xs font-bold"
                    >
                      Marketplace
                    </label>

                    <select
                      id="platform-filter"
                      value={platform}
                      onChange={(event) =>
                        setPlatform(event.target.value)
                      }
                      className="w-full rounded-xl border border-(--border) bg-(--surface) p-3 text-sm"
                    >

                      {platforms.map((item) => (

                        <option key={item} value={item}>
                          {item}
                        </option>

                      ))}

                    </select>

                  </div>

                  <div>

                    <label
                      htmlFor="topic-filter"
                      className="mb-2 block text-xs font-bold"
                    >
                      Topic
                    </label>

                    <select
                      id="topic-filter"
                      value={topic}
                      onChange={(event) =>
                        setTopic(event.target.value)
                      }
                      className="w-full rounded-xl border border-(--border) bg-(--surface) p-3 text-sm"
                    >

                      {topics.map((item) => (

                        <option key={item} value={item}>
                          {item}
                        </option>

                      ))}

                    </select>

                  </div>

                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-left text-xs font-bold underline"
                  >
                    Reset all filters
                  </button>

                </div>

              )}

            </div>

            {/* ========================================
                QUICK PLATFORM FILTERS
            ======================================== */}

            <div className="flex flex-wrap gap-2">

              {platforms.map((item) => (

                <button
                  key={item}
                  type="button"
                  aria-pressed={platform === item}
                  onClick={() => setPlatform(item)}
                  className={`rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-300 hover:-translate-y-0.5 ${
                    platform === item
                      ? "border-[#102e25] bg-[#102e25] text-[#d6f77b]"
                      : "border-(--border) bg-(--surface) text-(--muted) hover:border-[#80a94a]"
                  }`}
                >

                  {item}

                </button>

              ))}

            </div>

            {/* ========================================
                RESULTS AND SORTING
            ======================================== */}

            <div className="flex flex-wrap items-center justify-between gap-3">

              <p
                aria-live="polite"
                className="text-xs font-medium text-(--muted)"
              >

                Showing {filteredQuestions.length} of{" "}
                {questions.length} discussions

              </p>

              <div className="flex items-center gap-2">

                <span className="text-xs text-(--muted)">
                  Sort by:
                </span>

                <div className="relative">

                  <select
                    value={sort}
                    aria-label="Sort discussions"
                    onChange={(event) =>
                      setSort(event.target.value)
                    }
                    className="appearance-none rounded-lg border border-(--border) bg-(--surface) py-2 pr-8 pl-3 text-xs font-bold"
                  >

                    <option>Latest</option>
                    <option>Most Popular</option>
                    <option>Most Answers</option>
                    <option>Least Answers</option>

                  </select>

                  <ChevronDown
                    size={14}
                    className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2"
                  />

                </div>

              </div>

            </div>

            {/* ========================================
                QUESTION CARDS
            ======================================== */}

            <div className="space-y-4">

              {filteredQuestions.map((question) => {

                const isSaved = saved.includes(question.id);

                const isUpvoted = upvoted.includes(question.id);

                return (

                  <article
                    key={question.id}
                    className="dashboard-enter group relative overflow-hidden rounded-2xl border border-(--border) bg-(--surface) p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#80a94a]/60 hover:shadow-lg"
                  >

                    {/* Hover accent */}

                    <div className="absolute inset-y-0 left-0 w-1 origin-center scale-y-0 rounded-r-full bg-[#80a94a] transition-transform duration-300 group-hover:scale-y-100" />

                    {/* Question metadata */}

                    <div className="flex flex-wrap items-center gap-2">

                      <span className={`rounded-lg px-3 py-1.5 text-xs font-bold ${platformColors[question.platform]}`}>

                        {question.platform}

                      </span>

                      <span className="rounded-lg bg-[#80a94a]/10 px-3 py-1.5 text-xs font-medium">

                        {question.topic}

                      </span>

                      {question.trending && (

                        <span className="flex items-center gap-1 text-xs font-semibold text-orange-600">

                          <Flame size={14} />

                          Trending

                        </span>

                      )}

                      <button
                        type="button"
                        aria-label={
                          isSaved
                            ? "Remove bookmark"
                            : "Bookmark question"
                        }
                        aria-pressed={isSaved}
                        onClick={() =>
                          toggleBookmark(question.id)
                        }
                        className={`ml-auto rounded-xl p-2 transition-all duration-300 hover:scale-110 ${
                          isSaved
                            ? "bg-[#d6f77b] text-[#102e25]"
                            : "text-(--muted) hover:bg-[#80a94a]/10"
                        }`}
                      >

                        <Bookmark
                          size={20}
                          fill={
                            isSaved
                              ? "currentColor"
                              : "none"
                          }
                        />

                      </button>

                    </div>

                    {/* Question title */}

                    <Link
                      href={`/thread?id=${question.id}`}
                      className="mt-4 block"
                    >

                      <h3 className="text-lg font-extrabold leading-snug tracking-tight transition-colors hover:text-[#80a94a] md:text-xl">

                        {question.question}

                      </h3>

                    </Link>

                    <p className="mt-3 text-sm leading-relaxed text-(--muted)">

                      {question.description}

                    </p>

                    {/* Seller identity */}

                    <div className="mt-5 flex items-center gap-3">

                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e4f0e7] text-xs font-bold text-[#216044]">

                        {question.initials}

                      </div>

                      <div className="min-w-0">

                        <div className="flex flex-wrap items-center gap-2">

                          <p className="text-xs font-bold">

                            {question.seller}

                          </p>

                          <ShieldCheck
                            size={14}
                            className="text-[#80a94a]"
                            aria-label="Anonymous seller"
                          />

                        </div>

                        <p className="mt-1 text-xs text-(--muted)">

                          {question.location} · {question.time}

                        </p>

                      </div>

                    </div>

                    {/* Card actions */}

                    <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-(--border) pt-4">

                      {/* Upvote */}

                      <button
                        type="button"
                        aria-pressed={isUpvoted}
                        aria-label={
                          isUpvoted
                            ? "Remove upvote"
                            : "Upvote question"
                        }
                        onClick={() =>
                          toggleVote(question.id)
                        }
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-all active:scale-90 ${
                          isUpvoted
                            ? "border-[#80a94a] bg-[#d6f77b] text-[#102e25]"
                            : "border-(--border) hover:border-[#80a94a] hover:bg-[#80a94a]/10"
                        }`}
                      >

                        <ArrowUp size={17} />

                        {question.votes +
                          Number(isUpvoted)}

                      </button>

                      {/* Answers */}

                      <Link
                        href={`/thread?id=${question.id}`}
                        className="flex items-center gap-2 rounded-xl px-2 py-2 text-xs font-semibold text-(--muted) transition-colors hover:text-(--foreground)"
                      >

                        <MessageSquare size={17} />

                        {question.answers} Answers

                      </Link>

                      {/* Write answer */}

                      <Link
                        href={`/answer?id=${question.id}`}
                        className="group/answer ml-auto flex items-center gap-2 rounded-xl bg-[#102e25] px-4 py-3 text-xs font-bold text-white transition-all hover:bg-[#285b47] active:scale-95"
                      >

                        Write Answer

                        <ArrowUpRight
                          size={16}
                          className="transition-transform group-hover/answer:translate-x-0.5 group-hover/answer:-translate-y-0.5"
                        />

                      </Link>

                    </div>

                  </article>

                );
              })}

              {/* ========================================
                  EMPTY STATE
              ======================================== */}

              {filteredQuestions.length === 0 && (

                <div className="rounded-3xl border border-dashed border-(--border) bg-(--surface) px-6 py-16 text-center">

                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#80a94a]/15">

                    {activeTab === "Saved" ? (
                      <Bookmark size={28} />
                    ) : (
                      <Search size={28} />
                    )}

                  </div>

                  <h3 className="mt-5 text-xl font-extrabold">

                    {activeTab === "Saved"
                      ? "No saved questions yet"
                      : "No matching discussions"}

                  </h3>

                  <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-(--muted)">

                    {activeTab === "Saved"
                      ? "Bookmark useful questions to find them easily later."
                      : "Try changing your search or removing some filters."}

                  </p>

                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-6 rounded-xl bg-[#d6f77b] px-5 py-3 text-sm font-bold text-[#102e25] transition-transform hover:scale-105"
                  >

                    Explore discussions

                  </button>

                </div>

              )}

            </div>

            {/* End of feed */}

            {filteredQuestions.length > 0 && (

              <div className="flex items-center justify-center gap-2 py-5 text-xs text-(--muted)">

                <Check size={16} />

                You&apos;re all caught up.

              </div>

            )}

          </section>

          {/* ========================================
              RIGHT SIDEBAR
          ======================================== */}

          <aside className="space-y-5 xl:sticky xl:top-28">

            {/* Trending topics */}

            <section className="rounded-2xl border border-(--border) bg-(--surface) p-5">

              <div className="flex items-center gap-3">

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff0d5] text-orange-600">

                  <Flame size={22} />

                </div>

                <div>

                  <h3 className="text-sm font-extrabold">

                    Explore Topics

                  </h3>

                  <p className="mt-1 text-xs text-(--muted)">

                    Find relevant discussions

                  </p>

                </div>

              </div>

              <div className="mt-5 space-y-1">

                {trendingTopics.map((item) => {

                  const count = questions.filter(
                    (q) => q.topic === item.name
                  ).length;

                  return (

                    <button
                      key={item.name}
                      type="button"
                      aria-pressed={topic === item.name}
                      onClick={() => {
                        setTopic(
                          topic === item.name
                            ? "All Topics"
                            : item.name
                        );

                        setActiveTab("To Answer");
                      }}
                      className={`group flex w-full items-center gap-3 rounded-xl p-3 text-left transition-all hover:bg-[#80a94a]/10 ${
                        topic === item.name
                          ? "bg-[#80a94a]/15"
                          : ""
                      }`}
                    >

                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#80a94a]/10 text-lg">

                        {item.icon}

                      </span>

                      <span className="min-w-0 flex-1">

                        <span className="block text-xs font-bold">

                          {item.name}

                        </span>

                        <span className="mt-1 block text-xs text-(--muted)">

                          {count} discussions

                        </span>

                      </span>

                      <ArrowUpRight
                        size={15}
                        className="text-(--muted) transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      />

                    </button>

                  );
                })}

              </div>

            </section>

            {/* Marketplace activity */}

            <section className="rounded-2xl border border-(--border) bg-(--surface) p-5">

              <div className="flex items-center gap-3">

                <LayoutGrid
                  size={20}
                  className="text-[#80a94a]"
                />

                <h3 className="text-sm font-extrabold">

                  Marketplace Activity

                </h3>

              </div>

              <div className="mt-6 space-y-5">

                {["Meesho", "Amazon", "Flipkart"].map(
                  (marketplace) => {

                    const count = questions.filter(
                      (q) => q.platform === marketplace
                    ).length;

                    const percentage =
                      (count / questions.length) * 100;

                    return (

                      <button
                        key={marketplace}
                        type="button"
                        onClick={() =>
                          setPlatform(marketplace)
                        }
                        className="block w-full text-left"
                      >

                        <div className="mb-2 flex items-center justify-between">

                          <span className="text-xs font-bold">

                            {marketplace}

                          </span>

                          <span className="text-xs text-(--muted)">

                            {count} questions

                          </span>

                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-[#80a94a]/10">

                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              marketplace === "Meesho"
                                ? "bg-pink-500"
                                : marketplace === "Amazon"
                                  ? "bg-orange-400"
                                  : "bg-blue-500"
                            }`}
                            style={{
                              width: `${percentage}%`,
                            }}
                          />

                        </div>

                      </button>

                    );
                  }
                )}

              </div>

            </section>

            {/* Privacy card */}

            <section className="relative overflow-hidden rounded-2xl bg-[#102e25] p-6 text-white">

              <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#80a94a]/20 blur-2xl" />

              <div className="relative">

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#d6f77b]/10 text-[#d6f77b]">

                  <ShieldCheck size={27} />

                </div>

                <h3 className="mt-5 text-lg font-extrabold">

                  Your privacy matters.

                </h3>

                <p className="mt-3 text-xs leading-relaxed text-[#bfd2c5]">

                  Share business challenges without
                  including personal details, store names
                  or confidential business information.

                </p>

                <Link
                  href="/masking"
                  className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-[#d6f77b] hover:underline"
                >

                  Learn about anonymity

                  <ArrowRight size={15} />

                </Link>

              </div>

            </section>

            {/* Knowledge library */}

            <section className="rounded-2xl border border-[#80a94a]/30 bg-[#80a94a]/10 p-5">

              <BookOpen
                size={26}
                className="text-[#80a94a]"
              />

              <h3 className="mt-4 text-lg font-extrabold">

                Learn something new.

              </h3>

              <p className="mt-2 text-xs leading-relaxed text-(--muted)">

                Explore practical solutions to common
                seller challenges.

              </p>

              <Link
                href="/library"
                className="mt-5 flex items-center justify-between rounded-xl bg-[#d6f77b] px-4 py-3 text-xs font-bold text-[#102e25] transition-all hover:bg-[#c6ed58]"
              >

                Open Knowledge Library

                <ArrowUpRight size={16} />

              </Link>

            </section>

          </aside>

        </div>

        {/* ========================================
            BOOKMARK NOTIFICATION
        ======================================== */}

        {notification && (

          <div
            role="status"
            className="dashboard-enter fixed right-4 bottom-24 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl border border-white/10 bg-[#102e25] p-4 text-white shadow-2xl lg:bottom-6"
          >

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#d6f77b] text-[#102e25]">

              <Check size={20} />

            </div>

            <p className="text-xs font-semibold">

              {notification}

            </p>

            <button
              type="button"
              onClick={() => setNotification("")}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 hover:bg-white/10"
            >

              <X size={18} />

            </button>

          </div>

        )}

        {/* ========================================
            MOBILE FLOATING ASK BUTTON
        ======================================== */}

        <Link
          href="/ask"
          aria-label="Ask a new question"
          className="fixed right-5 bottom-5 z-40 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#d6f77b] text-[#102e25] shadow-xl transition-transform active:scale-90 lg:hidden"
        >

          <Plus size={28} strokeWidth={2.5} />

        </Link>

      </div>

      {/* ========================================
          LOCAL ANIMATIONS
      ======================================== */}

      <style jsx>{`
        .dashboard-enter {
          animation: dashboardEnter 0.4s
            cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        @keyframes dashboardEnter {
          from {
            opacity: 0;
            transform: translateY(10px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .dashboard-enter {
            animation: none;
          }
        }
      `}</style>

    </PageShell>
  );
}
