
"use client";

import Link from "next/link";
import { useState } from "react";
import PageShell from "@/components/PageShell";

const platforms = [
  { name: "Meesho", icon: "M", color: "bg-pink-100 text-pink-700" },
  { name: "Amazon", icon: "a", color: "bg-orange-100 text-orange-700" },
  { name: "Flipkart", icon: "F", color: "bg-blue-100 text-blue-700" },
  { name: "Shopify", icon: "S", color: "bg-green-100 text-green-700" },
  { name: "Other", icon: "+", color: "bg-gray-100 text-gray-700" },
];

const topics = [
  "Shipping & RTO",
  "Advertising",
  "Pricing",
  "Product Listings",
  "Inventory",
  "Payments",
  "Business Growth",
  "Other",
];

export default function AskPage() {
  const [platform, setPlatform] = useState("Meesho");
  const [topic, setTopic] = useState("");
  const [question, setQuestion] = useState("");
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");

  const score =
    Number(platform !== "") * 20 +
    Number(topic !== "") * 20 +
    Number(question.length >= 20) * 20 +
    Number(question.length >= 100) * 20 +
    Number(question.includes("?")) * 20;

  function reviewQuestion() {
    if (!topic) {
      setError("Please select a topic.");
      return;
    }

    if (question.trim().length < 20) {
      setError("Please write at least 20 characters.");
      return;
    }

    setError("");
    setPreview(true);
  }

  function improveQuestion() {
    const text = question.trim().replace(/\s+/g, " ");

    if (!text) return;

    const improved =
      text.charAt(0).toUpperCase() + text.slice(1);

    setQuestion(
      (improved.endsWith("?")
        ? improved
        : improved + "?").slice(0, 1000)
    );
  }

  function maskInformation() {
    setQuestion(
      question
        .replace(
          /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
          "[Email hidden]"
        )
        .replace(
          /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g,
          "[Phone hidden]"
        )
        .slice(0, 1000)
    );
  }

  return (
    <PageShell title="Ask a Question">
      <div className="space-y-6">

        {/* Hero Section */}

        <section className="relative overflow-hidden rounded-3xl bg-[#102e25] p-7 text-white md:p-10">

          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-lime-400/20 blur-3xl" />

          <div className="relative">

            <span className="rounded-full bg-white/10 px-4 py-2 text-xs font-bold text-[#d6f77b]">
              CONSULT COMMUNITY
            </span>

            <h2 className="mt-6 text-3xl font-black tracking-tight md:text-5xl">
              Ask freely.
              <span className="block text-[#d6f77b]">
                Grow together.
              </span>
            </h2>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-green-100">
              Share your business challenges and discover
              practical solutions from experienced sellers.
            </p>

            <div className="mt-6 flex flex-wrap gap-3 text-xs">
              <span className="rounded-full bg-white/10 px-4 py-2">
                ✓ Anonymous preview
              </span>

              <span className="rounded-full bg-white/10 px-4 py-2">
                ✓ Community support
              </span>
            </div>

          </div>

        </section>

        {/* Progress Steps */}

        <div className="grid grid-cols-3 gap-3">

          {["Compose", "Review", "Discover"].map(
            (step, index) => (
              <div key={step}>

                <div
                  className={`h-2 rounded-full ${
                    index === 0 || (index === 1 && preview)
                      ? "bg-[#80a94a]"
                      : "bg-gray-200"
                  }`}
                />

                <p className="mt-2 text-xs font-bold">
                  0{index + 1} {step}
                </p>

              </div>
            )
          )}

        </div>

        {!preview ? (

          <div className="grid gap-6 lg:grid-cols-3">

            <div className="space-y-5 lg:col-span-2">

              {/* Platform Selection */}

              <section className="rounded-2xl border border-(--border) bg-(--surface) p-5">

                <h3 className="text-lg font-bold">
                  Where do you sell?
                </h3>

                <p className="mt-1 text-sm text-(--muted)">
                  Select your marketplace.
                </p>

                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">

                  {platforms.map((item) => (

                    <button
                      key={item.name}
                      type="button"
                      aria-pressed={platform === item.name}
                      onClick={() => setPlatform(item.name)}
                      className={`rounded-xl border-2 p-4 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-md ${
                        platform === item.name
                          ? "border-[#80a94a] bg-lime-100 text-[#102e25]"
                          : "border-(--border)"
                      }`}
                    >

                      <div className="flex items-center justify-between">

                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-lg text-xl font-black ${item.color}`}
                        >
                          {item.icon}
                        </div>

                        {platform === item.name && (
                          <span className="font-bold text-green-700">
                            ✓
                          </span>
                        )}

                      </div>

                      <p className="mt-3 text-sm font-bold">
                        {item.name}
                      </p>

                    </button>

                  ))}

                </div>

              </section>

              {/* Topic Selection */}

              <section className="rounded-2xl border border-(--border) bg-(--surface) p-5">

                <label
                  htmlFor="topic"
                  className="text-lg font-bold"
                >
                  Select a topic
                </label>

                <select
                  id="topic"
                  value={topic}
                  onChange={(e) => {
                    setTopic(e.target.value);
                    setError("");
                  }}
                  className="mt-4 w-full rounded-xl border border-(--border) bg-(--surface) p-4 text-sm outline-none focus:border-[#80a94a]"
                >

                  <option value="">
                    Choose a business category
                  </option>

                  {topics.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}

                </select>

              </section>

              {/* Question Editor */}

              <section className="rounded-2xl border border-(--border) bg-(--surface) p-5">

                <div className="flex flex-wrap items-center justify-between gap-2">

                  <label
                    htmlFor="question"
                    className="text-lg font-bold"
                  >
                    Describe your problem
                  </label>

                  <span className="rounded-full bg-lime-100 px-3 py-1 text-xs font-bold text-green-800">
                    Smart Assistant
                  </span>

                </div>

                <textarea
                  id="question"
                  rows={8}
                  maxLength={1000}
                  value={question}
                  onChange={(e) => {
                    setQuestion(e.target.value);
                    setError("");
                  }}
                  placeholder="Describe your business problem. What have you tried so far? What help do you need?"
                  className="mt-5 w-full resize-y rounded-xl border-2 border-(--border) bg-(--surface) p-4 text-sm leading-relaxed outline-none transition-all focus:border-[#80a94a]"
                />

                <div className="mt-2 flex justify-between text-xs text-(--muted)">

                  <span>
                    {question.trim()
                      ? question.trim().split(/\s+/).length
                      : 0} words
                  </span>

                  <span>{question.length}/1000</span>

                </div>

                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-200">

                  <div
                    className="h-full rounded-full bg-[#80a94a] transition-all duration-300"
                    style={{
                      width: `${question.length / 10}%`,
                    }}
                  />

                </div>

                {/* Editor Tools */}

                <div className="mt-5 flex flex-wrap gap-2">

                  <button
                    type="button"
                    onClick={improveQuestion}
                    disabled={!question.trim()}
                    className="rounded-xl bg-[#d6f77b] px-4 py-3 text-xs font-bold text-[#102e25] transition-all hover:scale-105 disabled:opacity-40"
                  >
                    ✦ Improve Text
                  </button>

                  <button
                    type="button"
                    onClick={maskInformation}
                    className="rounded-xl border border-(--border) px-4 py-3 text-xs font-bold transition-all hover:border-[#80a94a]"
                  >
                    Hide Private Details
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setQuestion("");
                      setError("");
                    }}
                    className="rounded-xl border border-(--border) px-4 py-3 text-xs font-bold hover:text-red-500"
                  >
                    Clear
                  </button>

                </div>

              </section>

              {/* Privacy Information */}

              <section className="rounded-2xl border border-green-200 bg-green-50 p-5 text-green-900">

                <h3 className="font-bold">
                  Your privacy matters.
                </h3>

                <p className="mt-2 text-sm leading-relaxed">
                  Avoid sharing your store name, phone
                  number, email, bank details or other
                  confidential business information.
                </p>

              </section>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              {/* Review Button */}

              <button
                type="button"
                onClick={reviewQuestion}
                className="w-full rounded-2xl bg-[#102e25] p-4 font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-[#285b47] hover:shadow-lg active:scale-95"
              >
                Review My Question →
              </button>

              <Link
                href="/home"
                className="block text-center text-sm text-(--muted) hover:underline"
              >
                ← Back to Dashboard
              </Link>

            </div>

            {/* Right Sidebar */}

            <aside className="space-y-5">

              <section className="rounded-2xl border border-(--border) bg-(--surface) p-5">

                <h3 className="font-bold">
                  Question Quality
                </h3>

                <div
                  className="mx-auto mt-6 flex h-32 w-32 items-center justify-center rounded-full"
                  style={{
                    background: `conic-gradient(#80a94a ${score}%, #e5e7eb 0)`,
                  }}
                >

                  <div className="flex h-27 w-27 flex-col items-center justify-center rounded-full bg-(--surface)">

                    <span className="text-3xl font-black">
                      {score}%
                    </span>

                    <span className="text-xs text-(--muted)">
                      {score >= 80 ? "Excellent" : "Keep going"}
                    </span>

                  </div>

                </div>

                <div className="mt-6 space-y-3 text-xs">

                  <p>{platform ? "✓" : "○"} Marketplace selected</p>

                  <p>{topic ? "✓" : "○"} Topic selected</p>

                  <p>
                    {question.length >= 20 ? "✓" : "○"}
                    {" "}Problem described
                  </p>

                  <p>
                    {question.length >= 100 ? "✓" : "○"}
                    {" "}Detailed information
                  </p>

                  <p>
                    {question.includes("?") ? "✓" : "○"}
                    {" "}Clear question
                  </p>

                </div>

              </section>

              <section className="rounded-2xl bg-[#102e25] p-6 text-white">

                <span className="text-3xl text-[#d6f77b]">
                  ✦
                </span>

                <h3 className="mt-4 text-lg font-bold">
                  Get better answers.
                </h3>

                <div className="mt-4 space-y-4 text-sm text-green-100">

                  <p>01. Explain your business context.</p>

                  <p>02. Describe the exact problem.</p>

                  <p>03. Mention what you have tried.</p>

                  <p>04. Ask a specific question.</p>

                </div>

              </section>

              <section className="rounded-2xl border border-(--border) bg-(--surface) p-5">

                <h3 className="font-bold">
                  Need inspiration?
                </h3>

                <p className="mt-2 text-sm text-(--muted)">
                  Start with an example question.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setTopic("Shipping & RTO");
                    setQuestion(
                      "My return-to-origin rate has increased recently. I have tried confirming orders with customers, but the problem continues. How can I reduce my RTO rate?"
                    );
                    setError("");
                  }}
                  className="mt-4 w-full rounded-xl bg-[#d6f77b] p-3 text-xs font-bold text-[#102e25] hover:opacity-80"
                >
                  Use Example Question
                </button>

              </section>

            </aside>

          </div>

        ) : (

          /* Preview Screen */

          <section className="rounded-3xl border border-(--border) bg-(--surface) p-6">

            <span className="rounded-full bg-green-100 px-3 py-2 text-xs font-bold text-green-800">
              ✓ Ready for Review
            </span>

            <h2 className="mt-5 text-2xl font-black">
              Preview your question
            </h2>

            <p className="mt-2 text-sm text-(--muted)">
              Review your information before continuing.
            </p>

            <div className="mt-6 rounded-2xl border border-(--border) p-5">

              <div className="flex flex-wrap gap-2">

                <span className="rounded-lg bg-lime-100 px-3 py-2 text-xs font-bold text-green-900">
                  {platform}
                </span>

                <span className="rounded-lg border border-(--border) px-3 py-2 text-xs font-medium">
                  {topic}
                </span>

              </div>

              <p className="mt-5 whitespace-pre-wrap break-words leading-relaxed">
                {question}
              </p>

              <div className="mt-6 flex items-center gap-3 border-t border-(--border) pt-5">

                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-green-100 font-bold text-green-800">
                  AS
                </div>

                <div>

                  <p className="text-sm font-bold">
                    Anonymous Seller
                  </p>

                  <p className="text-xs text-(--muted)">
                    Community member preview
                  </p>

                </div>

              </div>

            </div>

            <div className="mt-6 flex flex-wrap gap-3">

              <button
                type="button"
                onClick={() => setPreview(false)}
                className="rounded-xl border border-(--border) px-5 py-4 text-sm font-bold"
              >
                ← Edit Question
              </button>

              <Link
                href="/similar"
                className="flex-1 rounded-xl bg-[#102e25] px-5 py-4 text-center text-sm font-bold text-white hover:bg-[#285b47]"
              >
                Find Similar Questions →
              </Link>

            </div>

          </section>

        )}

      </div>
    </PageShell>
  );
}
