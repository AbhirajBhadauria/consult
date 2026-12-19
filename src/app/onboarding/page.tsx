
"use client";

import { useState } from "react";
import Link from "next/link";
import PageShell from "@/components/PageShell";

export default function Page() {
  const [name, setName] = useState("");
  const [platform, setPlatform] = useState("");
  const [category, setCategory] = useState("");
  const [experience, setExperience] = useState("");
  const [anonymous, setAnonymous] = useState(true);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const platforms = [
    "Meesho",
    "Amazon",
    "Flipkart",
    "Shopify",
    "Other",
  ];

  const progress =
    [name.trim(), platform, category, experience]
      .filter(Boolean).length * 25;

  const inputStyle =
    "mt-2 w-full rounded-xl border border-gray-300 bg-white p-4 text-gray-900 outline-none focus:border-green-600";

  function saveProfile() {
    if (progress !== 100) {
      setError("Please complete all fields.");
      return;
    }

    setError("");
    setSaved(true);
  }

  return (
    <PageShell title="Seller Profile">
      <div className="space-y-6 text-gray-900">

        {/* Hero Banner */}

        <section className="relative overflow-hidden rounded-3xl bg-[#102e25] p-8 text-white">

          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-lime-400/20 blur-3xl" />

          <div className="relative">

            <span className="text-xs font-bold tracking-widest text-lime-300">
              CONSULT COMMUNITY
            </span>

            <h2 className="mt-4 text-4xl font-bold">
              Build your
              <span className="block text-lime-300">
                seller identity.
              </span>
            </h2>

            <p className="mt-4 text-sm text-green-100">
              Personalize your experience and connect
              with other online sellers.
            </p>

            <div className="mt-8 flex justify-between text-sm">
              <span>Profile completion</span>
              <span className="font-bold text-lime-300">
                {progress}%
              </span>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-lime-300 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>

          </div>

        </section>

        {saved ? (

          <section className="rounded-3xl border border-gray-200 bg-white p-10 text-center">

            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-lime-200 text-4xl text-green-900">
              ✓
            </div>

            <h2 className="mt-5 text-3xl font-bold">
              Profile completed!
            </h2>

            <p className="mt-3 text-gray-500">
              Your demo seller profile is ready.
            </p>

            <Link
              href="/home"
              className="mt-6 inline-block rounded-xl bg-[#102e25] px-6 py-4 font-bold text-white"
            >
              Go to Dashboard →
            </Link>

            <button
              type="button"
              onClick={() => setSaved(false)}
              className="mx-auto mt-4 block text-sm text-green-700"
            >
              Edit Profile
            </button>

          </section>

        ) : (

          <div className="grid gap-6 lg:grid-cols-3">

            <div className="space-y-5 lg:col-span-2">

              {/* Personal Details */}

              <section className="rounded-2xl border border-gray-200 bg-white p-6">

                <h3 className="text-xl font-bold">
                  Personal Information
                </h3>

                <div className="mt-5 flex items-center gap-4">

                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-lime-200 text-2xl font-bold text-green-900">
                    {name.trim().slice(0, 2).toUpperCase() || "AS"}
                  </div>

                  <div>
                    <p className="font-bold">
                      {name || "Your Name"}
                    </p>
                    <p className="text-sm text-gray-500">
                      Consult Seller
                    </p>
                  </div>

                </div>

                <label
                  htmlFor="name"
                  className="mt-6 block text-sm font-bold"
                >
                  Display Name
                </label>

                <input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className={inputStyle}
                />

              </section>

              {/* Marketplace */}

              <section className="rounded-2xl border border-gray-200 bg-white p-6">

                <h3 className="text-xl font-bold">
                  Where do you sell?
                </h3>

                <p className="mt-2 text-sm text-gray-500">
                  Select your primary marketplace.
                </p>

                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">

                  {platforms.map((item) => (

                    <button
                      key={item}
                      type="button"
                      aria-pressed={platform === item}
                      onClick={() => setPlatform(item)}
                      className={`rounded-xl border-2 p-4 text-left transition-all hover:-translate-y-1 ${
                        platform === item
                          ? "border-green-600 bg-lime-100"
                          : "border-gray-200 hover:border-green-500"
                      }`}
                    >

                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 text-xl font-bold text-green-900">
                        {item.charAt(0)}
                      </div>

                      <p className="mt-3 text-sm font-bold">
                        {item}
                        {platform === item ? " ✓" : ""}
                      </p>

                    </button>

                  ))}

                </div>

              </section>

              {/* Business Details */}

              <section className="rounded-2xl border border-gray-200 bg-white p-6">

                <h3 className="text-xl font-bold">
                  Business Details
                </h3>

                <label
                  htmlFor="category"
                  className="mt-5 block text-sm font-bold"
                >
                  Product Category
                </label>

                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={inputStyle}
                >
                  <option value="">Select category</option>
                  <option>Fashion and Clothing</option>
                  <option>Electronics</option>
                  <option>Beauty and Personal Care</option>
                  <option>Home and Kitchen</option>
                  <option>Accessories</option>
                  <option>Other</option>
                </select>

                <label
                  htmlFor="experience"
                  className="mt-5 block text-sm font-bold"
                >
                  Selling Experience
                </label>

                <select
                  id="experience"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  className={inputStyle}
                >
                  <option value="">Select experience</option>
                  <option>Just getting started</option>
                  <option>Less than 1 year</option>
                  <option>1-3 years</option>
                  <option>More than 3 years</option>
                </select>

              </section>

              {/* Privacy */}

              <section className="rounded-2xl border border-gray-200 bg-white p-6">

                <div className="flex items-center justify-between gap-4">

                  <div>
                    <h3 className="font-bold">
                      Anonymous Profile
                    </h3>

                    <p className="mt-2 text-sm text-gray-500">
                      Hide your name in the profile preview.
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-label="Anonymous profile"
                    aria-checked={anonymous}
                    onClick={() => setAnonymous(!anonymous)}
                    className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                      anonymous
                        ? "bg-green-700"
                        : "bg-gray-300"
                    }`}
                  >
                    <span
                      className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white transition-transform ${
                        anonymous
                          ? "translate-x-5"
                          : "translate-x-0"
                      }`}
                    />
                  </button>

                </div>

              </section>

              {error && (
                <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={saveProfile}
                className="w-full rounded-xl bg-[#102e25] p-4 font-bold text-white transition-all hover:bg-green-800 active:scale-95"
              >
                Complete Profile →
              </button>

              <Link
                href="/home"
                className="block text-center text-sm text-gray-500"
              >
                Skip for now
              </Link>

            </div>

            {/* Profile Preview */}

            <aside className="space-y-5">

              <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">

                <div className="bg-[#102e25] p-6 text-xs font-bold text-lime-300">
                  LIVE PROFILE PREVIEW
                </div>

                <div className="p-6">

                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-lime-200 text-2xl font-bold text-green-900">
                    {anonymous
                      ? "AS"
                      : name.slice(0, 2).toUpperCase() || "S"}
                  </div>

                  <h3 className="mt-4 text-xl font-bold">
                    {anonymous
                      ? "Anonymous Seller"
                      : name || "Your Name"}
                  </h3>

                  <p className="mt-2 text-sm text-gray-500">
                    {category || "Product category"}
                  </p>

                  <div className="mt-5 inline-block rounded-lg bg-green-100 px-3 py-2 text-xs font-bold text-green-800">
                    {platform || "Marketplace"}
                  </div>

                  <div className="mt-5 border-t border-gray-200 pt-5">

                    <p className="text-xs text-gray-500">
                      EXPERIENCE
                    </p>

                    <p className="mt-2 text-sm font-bold">
                      {experience || "Not selected"}
                    </p>

                  </div>

                </div>

              </section>

              <section className="rounded-2xl bg-[#102e25] p-6 text-white">

                <span className="text-3xl text-lime-300">
                  ✦
                </span>

                <h3 className="mt-3 text-xl font-bold">
                  Grow together.
                </h3>

                <div className="mt-5 space-y-3 text-sm text-green-100">
                  <p>✓ Discover seller discussions</p>
                  <p>✓ Learn from experienced sellers</p>
                  <p>✓ Explore business insights</p>
                  <p>✓ Connect with the community</p>
                </div>

              </section>

            </aside>

          </div>

        )}

      </div>
    </PageShell>
  );
}

