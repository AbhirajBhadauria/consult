
"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const validPhone = /^[6-9]\d{9}$/.test(phone);

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setMessage("");

    if (!validPhone) {
      setMessage("Enter a valid 10-digit mobile number.");
      return;
    }

    if (!password) {
      setMessage("Please enter your password.");
      return;
    }

    setLoading(true);

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          phone: "+91" + phone,
          password,
        });

      if (error || !data.user) {
        setMessage(
          "Unable to sign in. Check your mobile number and password."
        );
        return;
      }

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("id")
          .eq("id", data.user.id)
          .maybeSingle();

      if (profileError) {
        setMessage(
          "Login successful, but your profile could not be loaded. Please try again."
        );
        return;
      }

      router.replace(profile ? "/home" : "/onboarding");
      router.refresh();

    } catch {
      setMessage(
        "Something went wrong. Check your internet connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f3f5ee] p-3 text-[#102e25] sm:p-5">

      <div className="mx-auto grid min-h-[calc(100vh-40px)] max-w-[1600px] gap-5 lg:grid-cols-2">

        {/* =================================
            LEFT BRANDING SECTION
        ================================= */}

        <section className="relative isolate hidden overflow-hidden rounded-3xl bg-[#102e25] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">

          {/* Background effects */}

          <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-lime-400/20 blur-3xl" />

          <div className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-emerald-400/20 blur-3xl" />

          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "linear-gradient(#ffffff20 1px, transparent 1px), linear-gradient(90deg, #ffffff20 1px, transparent 1px)",
              backgroundSize: "48px 48px",
            }}
          />

          <div className="pointer-events-none absolute -right-40 top-1/3 h-96 w-96 rounded-full border border-white/10" />

          <div className="pointer-events-none absolute -right-32 top-1/3 h-80 w-80 rounded-full border border-white/10" />

          {/* Logo */}

          <Link
            href="/"
            className="relative flex w-fit items-center gap-3"
          >

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#d6f77b] text-2xl font-black text-[#102e25]">
              C.
            </div>

            <span className="text-3xl font-black tracking-tighter">
              consult<span className="text-[#d6f77b]">.</span>
            </span>

          </Link>

          {/* Main Branding Content */}

          <div className="relative py-12">

            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wider text-[#d6f77b]">

              <span className="h-2 w-2 animate-pulse rounded-full bg-[#d6f77b]" />

              THE SELLER COMMUNITY

            </div>

            <h1 className="mt-8 text-5xl font-black leading-tight tracking-tighter xl:text-7xl">

              Great businesses aren&apos;t built alone.

              <span className="mt-2 block text-[#d6f77b]">
                Grow together.
              </span>

            </h1>

            <p className="mt-6 max-w-lg text-base leading-relaxed text-[#bfd2c5] xl:text-lg">

              Connect with experienced sellers, solve real
              business challenges and make better decisions
              with the power of community.

            </p>

            {/* Sample Community Card */}

            <div className="mt-10 max-w-md rounded-3xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur-xl transition-transform duration-300 hover:-translate-y-1">

              <div className="flex items-center gap-3">

                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#d6f77b] text-sm font-black text-[#102e25]">
                  AS
                </div>

                <div className="flex-1">

                  <p className="text-sm font-bold">
                    Anonymous Seller
                  </p>

                  <p className="mt-1 text-xs text-[#bfd2c5]">
                    Example community discussion
                  </p>

                </div>

                <span className="rounded-full bg-[#d6f77b]/15 px-3 py-1 text-xs font-bold text-[#d6f77b]">
                  Meesho
                </span>

              </div>

              <p className="mt-5 text-lg font-semibold leading-relaxed">

                How can I reduce returns without losing sales?

              </p>

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">

                <span className="text-xs text-[#bfd2c5]">
                  Shipping &amp; RTO
                </span>

                <Link
                  href="/library"
                  className="text-xs font-bold text-[#d6f77b] hover:underline"
                >
                  Explore discussions →
                </Link>

              </div>

            </div>

            {/* Benefits */}

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-4">

              {[
                "Seller community",
                "Practical insights",
                "Privacy-first approach",
              ].map((item) => (

                <div
                  key={item}
                  className="flex items-center gap-2 text-xs text-[#bfd2c5]"
                >

                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#d6f77b]/15 text-[#d6f77b]">
                    ✓
                  </span>

                  {item}

                </div>

              ))}

            </div>

          </div>

          {/* Branding Footer */}

          <div className="relative flex items-center justify-between border-t border-white/10 pt-6 text-xs text-[#bfd2c5]">

            <span>© Consult</span>

            <span>Built for sellers.</span>

          </div>

        </section>

        {/* =================================
            RIGHT LOGIN SECTION
        ================================= */}

        <section className="flex min-w-0 flex-col rounded-3xl border border-[#e0e6dc] bg-white p-6 sm:p-10 xl:p-14">

          {/* Top Navigation */}

          <div className="flex items-center justify-between gap-3">

            <Link
              href="/"
              className="group flex items-center gap-2 text-sm font-semibold text-[#52665b] transition-colors hover:text-[#102e25]"
            >

              <span className="transition-transform group-hover:-translate-x-1">
                ←
              </span>

              Back to home

            </Link>

            <Link
              href="/signup"
              className="rounded-full border border-[#dce4d8] px-4 py-2 text-xs font-bold transition-colors hover:bg-[#edf8d5]"
            >
              Create account
            </Link>

          </div>

          {/* Mobile Logo */}

          <Link
            href="/"
            className="mt-10 flex items-center justify-center gap-3 lg:hidden"
          >

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#102e25] text-xl font-black text-[#d6f77b]">
              C.
            </div>

            <span className="text-3xl font-black tracking-tighter">
              consult.
            </span>

          </Link>

          {/* Login Form Container */}

          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">

            {/* Lock Icon */}

            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#dce9c3] bg-[#edf8d5]">

              <svg
                width="29"
                height="29"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="4" y="11" width="16" height="10" rx="3" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                <path d="M12 15v2" />
              </svg>

            </div>

            <p className="mt-7 text-xs font-bold tracking-widest text-[#527b43]">
              YOUR SELLER JOURNEY CONTINUES
            </p>

            <h2 className="mt-3 text-4xl font-black tracking-tighter sm:text-5xl">

              Welcome back<span className="text-[#80a94a]">.</span>

            </h2>

            <p className="mt-4 text-sm leading-relaxed text-[#64756a]">

              Enter your mobile number and password to
              access your Consult account.

            </p>

            {/* Login Form */}

            <form
              onSubmit={login}
              className="mt-9 space-y-6"
            >

              {/* Mobile Number */}

              <div>

                <label
                  htmlFor="phone"
                  className="text-sm font-bold"
                >
                  Mobile number
                </label>

                <div className="mt-3 flex overflow-hidden rounded-xl border-2 border-[#dce4d8] bg-[#f7f9f5] transition-all focus-within:border-[#80a94a] focus-within:ring-4 focus-within:ring-[#80a94a]/10">

                  <div className="flex shrink-0 items-center gap-2 border-r border-[#dce4d8] px-4 text-sm font-bold">

                    <span>🇮🇳</span>

                    +91

                  </div>

                  <input
                    id="phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    required
                    maxLength={10}
                    pattern="[6-9][0-9]{9}"
                    value={phone}
                    disabled={loading}
                    onChange={(e) => {
                      setPhone(
                        e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 10)
                      );
                      setMessage("");
                    }}
                    placeholder="98765 43210"
                    className="w-full min-w-0 bg-transparent px-4 py-4 text-sm font-medium text-[#102e25] outline-none"
                  />

                  {validPhone && (

                    <span className="flex items-center pr-4 font-bold text-green-700">
                      ✓
                    </span>

                  )}

                </div>

                <div className="mt-2 flex items-center justify-between gap-2">

                  <span className="text-xs text-[#64756a]">
                    Enter your registered mobile number.
                  </span>

                  <span className="text-xs tabular-nums text-[#64756a]">
                    {phone.length}/10
                  </span>

                </div>

              </div>

              {/* Password */}

              <div>

                <div className="flex items-center justify-between gap-3">

                  <label
                    htmlFor="password"
                    className="text-sm font-bold"
                  >
                    Password
                  </label>

                  <Link
                    href="/forgot-password"
                    className="text-xs font-bold text-[#34785a] hover:underline"
                  >
                    Forgot password?
                  </Link>

                </div>

                <div className="mt-3 flex items-center overflow-hidden rounded-xl border-2 border-[#dce4d8] bg-[#f7f9f5] transition-all focus-within:border-[#80a94a] focus-within:ring-4 focus-within:ring-[#80a94a]/10">

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    disabled={loading}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setMessage("");
                    }}
                    placeholder="Enter your password"
                    className="w-full min-w-0 bg-transparent px-4 py-4 text-sm text-[#102e25] outline-none"
                  />

                  <button
                    type="button"
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    aria-pressed={showPassword}
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    className="mr-2 rounded-lg p-3 text-[#64756a] transition-colors hover:bg-[#e4ecdf] hover:text-[#102e25]"
                  >

                    {showPassword ? (

                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m3 3 18 18" />
                        <path d="M10.6 10.7a2 2 0 0 0 2.7 2.7" />
                        <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6 0 10 7 10 7a16 16 0 0 1-3 3.7" />
                        <path d="M6.2 6.2C3.5 8.1 2 12 2 12s4 7 10 7a10 10 0 0 0 4-.8" />
                      </svg>

                    ) : (

                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>

                    )}

                  </button>

                </div>

              </div>

              {/* Error Message */}

              {message && (

                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
                >

                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-100 text-sm font-bold text-red-700">
                    !
                  </span>

                  <div>

                    <p className="text-sm font-bold text-red-800">
                      Unable to continue
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-red-700">
                      {message}
                    </p>

                  </div>

                </div>

              )}

              {/* Login Button */}

              <button
                type="submit"
                disabled={
                  loading || !validPhone || !password
                }
                className="group flex w-full items-center justify-center gap-3 rounded-xl bg-[#102e25] px-6 py-4 text-sm font-bold text-white shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#285b47] hover:shadow-xl active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
              >

                {loading ? (

                  <>

                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-[#d6f77b]" />

                    Signing in...

                  </>

                ) : (

                  <>

                    Sign in to Consult

                    <span className="text-xl text-[#d6f77b] transition-transform group-hover:translate-x-1">
                      →
                    </span>

                  </>

                )}

              </button>

            </form>

            {/* Divider */}

            <div className="my-8 flex items-center gap-4">

              <div className="h-px flex-1 bg-[#e0e6dc]" />

              <span className="text-xs font-medium text-[#819087]">
                NEW TO CONSULT?
              </span>

              <div className="h-px flex-1 bg-[#e0e6dc]" />

            </div>

            {/* Create Account */}

            <Link
              href="/signup"
              className="group flex items-center justify-center gap-3 rounded-xl border-2 border-[#dce4d8] px-5 py-4 text-sm font-bold transition-all hover:border-[#80a94a] hover:bg-[#edf8d5]"
            >

              Create your seller account

              <span className="transition-transform group-hover:translate-x-1">
                →
              </span>

            </Link>

            {/* Security Note */}

            <div className="mt-7 flex items-center justify-center gap-2 text-xs text-[#64756a]">

              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#34785a"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
                <path d="m9 12 2 2 4-4" />
              </svg>

              Authentication powered by Supabase

            </div>

          </div>

          {/* Footer */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e0e6dc] pt-5 text-xs text-[#64756a]">

            <span>© Consult</span>

            <span>Made for ambitious sellers.</span>

          </div>

        </section>

      </div>

    </main>
  );
}
