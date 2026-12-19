
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export default function LoginPage() {
  const [dark, setDark] = useState(false);
  const [mobile, setMobile] = useState("");
  const [step, setStep] = useState(0);
  const [otp, setOtp] = useState<string[]>(Array(6).fill(""));
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const validMobile = /^[6-9]\d{9}$/.test(mobile);

  useEffect(() => {
    if (countdown <= 0) return;

    const timer = window.setTimeout(() => {
      setCountdown((value) => value - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [countdown]);

  useEffect(() => {
    if (step === 1) {
      otpRefs.current[0]?.focus();
    }
  }, [step]);

  async function sendOtp() {
    if (!validMobile || loading) return;

    setLoading(true);
    setError("");

    await new Promise((resolve) => setTimeout(resolve, 650));

    setOtp(Array(6).fill(""));
    setCountdown(30);
    setStep(1);
    setLoading(false);
    otpRefs.current[0]?.focus();
  }

  async function verifyOtp() {
    if (loading || otp.join("").length !== 6) return;

    setLoading(true);
    setError("");

    await new Promise((resolve) => setTimeout(resolve, 650));

    if (otp.join("") === "123456") {
      setStep(2);
    } else {
      setError("Incorrect verification code. Try 123456.");
    }

    setLoading(false);
  }

  function updateOtp(value: string, index: number) {
    const digit = value.replace(/\D/g, "").slice(-1);

    setOtp((previous) =>
      previous.map((item, position) =>
        position === index ? digit : item
      )
    );

    setError("");

    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  const surface = dark
    ? "bg-[#192a22] border-[#34493d]"
    : "bg-white border-[#dce3d8]";

  const muted = dark
    ? "text-[#b3c8ba]"
    : "text-[#53665b]";

  const primaryButton =
    "flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl bg-[#d6f77b] px-6 py-4 font-bold text-[#102e25] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#c6ed58] hover:shadow-lg active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0";

  return (
    <main
      className={`min-h-screen transition-colors duration-500 ${
        dark
          ? "bg-[#0d1812] text-[#f3f7ef]"
          : "bg-[#f5f6ef] text-[#102e25]"
      }`}
    >

      <div className="mx-auto grid min-h-screen max-w-450 gap-4 p-4 lg:grid-cols-[1.05fr_1fr] lg:p-5">

        {/* ================= BRAND PANEL ================= */}

        <section className="relative hidden min-h-[calc(100vh-40px)] flex-col justify-between overflow-hidden rounded-4xl bg-[#102e25] p-12 text-white lg:flex xl:p-16">

          {/* Decorative background */}

          <div className="pointer-events-none absolute -right-40 -top-40 h-150 w-150 rounded-full bg-[#80a94a]/20 blur-[100px]" />

          <div className="pointer-events-none absolute -bottom-40 -left-40 h-125 w-125 rounded-full bg-[#34785a]/30 blur-[100px]" />

          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "linear-gradient(#ffffff20 1px, transparent 1px), linear-gradient(90deg, #ffffff20 1px, transparent 1px)",
              backgroundSize: "48px 48px",
            }}
          />

          <div className="pointer-events-none absolute -right-35 top-24 h-100 w-100 rounded-full border border-white/10" />

          <div className="pointer-events-none absolute -right-25 top-34 h-80 w-80 rounded-full border border-white/10" />

          {/* Brand */}

          <div className="relative flex items-center justify-between">

            <Link
              href="/"
              className="text-4xl font-black tracking-tighter"
            >
              Consult<span className="text-[#d6f77b]">.</span>
            </Link>

            <span className="rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs text-[#c5d6ca]">
              Seller Network
            </span>

          </div>

          {/* Main brand content */}

          <div className="relative my-12">

            <div className="inline-flex items-center gap-2 rounded-full border border-[#d6f77b]/20 bg-[#d6f77b]/10 px-4 py-2 text-xs font-semibold text-[#d6f77b]">

              <span className="h-2 w-2 animate-pulse rounded-full bg-[#d6f77b]" />

              BUILT FOR ENTREPRENEURS

            </div>

            <h1 className="mt-8 max-w-2xl text-5xl font-black leading-[1.06] tracking-[-0.05em] xl:text-7xl">

              Great businesses
              <br />

              aren&apos;t built

              <br />

              <span className="text-[#d6f77b]">
                alone.
              </span>

            </h1>

            <p className="mt-7 max-w-md text-base leading-relaxed text-[#bcd0c2] xl:text-lg">

              Real experience. Better decisions.
              A community that understands your business.

            </p>

            {/* Interactive community preview */}

            <div className="group mt-10 max-w-lg rounded-3xl border border-white/15 bg-white/5 p-6 backdrop-blur-xl transition-all duration-500 hover:-translate-y-2 hover:border-[#d6f77b]/40 hover:bg-white/10">

              <div className="flex items-center justify-between gap-3">

                <div className="flex items-center gap-3">

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#d6f77b] font-bold text-[#102e25]">

                    AS

                  </div>

                  <div>

                    <p className="text-sm font-semibold">
                      Anonymous Seller
                    </p>

                    <p className="mt-1 text-xs text-white/50">
                      Example discussion
                    </p>

                  </div>

                </div>

                <span className="rounded-full bg-[#d6f77b]/10 px-3 py-2 text-xs text-[#d6f77b]">
                  Returns
                </span>

              </div>

              <h3 className="mt-6 text-xl font-semibold leading-relaxed">

                How can I reduce returns without
                losing sales?

              </h3>

              <p className="mt-3 text-sm leading-relaxed text-[#bcd0c2]">

                Explore practical approaches to packaging,
                product listings and customer expectations.

              </p>

              <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">

                <span className="text-xs text-[#bcd0c2]">
                  Community insights
                </span>

                <Link
                  href="/library"
                  className="rounded-full bg-white/10 px-4 py-2 text-sm text-[#d6f77b] transition-colors hover:bg-[#d6f77b] hover:text-[#102e25]"
                >
                  Explore ↗
                </Link>

              </div>

            </div>

            {/* Benefits */}

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs text-[#bcd0c2]">

              {[
                "Anonymous discussions",
                "Practical knowledge",
                "Seller-first",
              ].map((item) => (

                <span
                  key={item}
                  className="flex items-center gap-2"
                >

                  <span className="font-bold text-[#d6f77b]">
                    ✓
                  </span>

                  {item}

                </span>

              ))}

            </div>

          </div>

          {/* Brand footer */}

          <div className="relative flex items-center justify-between border-t border-white/10 pt-6">

            <span className="text-xs tracking-widest text-white/50">
              MADE FOR INDIAN SELLERS
            </span>

            <span className="text-sm text-[#d6f77b]">
              Learn. Connect. Grow.
            </span>

          </div>

        </section>

        {/* ================= AUTHENTICATION PANEL ================= */}

        <section className="flex min-w-0 flex-col px-3 py-4 sm:px-8 lg:px-10">

          {/* Top navigation */}

          <header className="flex items-center justify-between gap-3">

            <Link
              href="/"
              className={`group flex items-center gap-3 text-sm font-semibold ${muted}`}
            >

              <span
                className={`flex h-10 w-10 items-center justify-center rounded-full border transition-transform group-hover:-translate-x-1 ${surface}`}
              >
                ←
              </span>

              Back to home

            </Link>

            <button
              type="button"
              onClick={() => setDark(!dark)}
              aria-label="Toggle colour theme"
              aria-pressed={dark}
              className={`flex h-11 w-11 items-center justify-center rounded-full border text-xl transition-all hover:rotate-12 ${surface}`}
            >
              {dark ? "☀" : "☾"}
            </button>

          </header>

          {/* Form container */}

          <div className="flex flex-1 items-center justify-center py-12">

            <div className="w-full max-w-110">

              {/* Mobile brand */}

              <Link
                href="/"
                className="mb-10 block text-4xl font-black tracking-tighter lg:hidden"
              >
                Consult<span className="text-[#80a94a]">.</span>
              </Link>

              {/* Step indicator */}

              <div className="mb-9">

                <div className="mb-3 flex items-center justify-between">

                  <span className={`text-xs font-bold tracking-widest ${muted}`}>
                    ACCOUNT ACCESS
                  </span>

                  <span className={`text-xs font-medium ${muted}`}>
                    STEP 0{step + 1} / 03
                  </span>

                </div>

                <div className="flex gap-2">

                  {[0, 1, 2].map((item) => (

                    <div
                      key={item}
                      className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
                        step >= item
                          ? "bg-[#80a94a]"
                          : dark
                            ? "bg-[#34493d]"
                            : "bg-[#dce3d8]"
                      }`}
                    />

                  ))}

                </div>

              </div>

              {/* ================= MOBILE NUMBER ================= */}

              {step === 0 && (

                <div className="consult-login-enter">

                  <div className="mb-7 flex h-16 w-16 items-center justify-center rounded-3xl bg-[#d6f77b] text-[#102e25] shadow-lg shadow-[#80a94a]/10">

                    <svg
                      width="30"
                      height="30"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <rect x="6" y="2" width="12" height="20" rx="3" />
                      <path d="M10 18h4" />
                    </svg>

                  </div>

                  <h2 className="text-4xl font-black tracking-[-0.045em] sm:text-5xl">

                    Welcome to
                    <br />
                    Consult.

                  </h2>

                  <p className={`mt-4 text-sm leading-relaxed ${muted}`}>

                    Your next business breakthrough starts here.
                    Login or create your seller account.

                  </p>

                  <form
                    className="mt-9"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void sendOtp();
                    }}
                  >

                    <label
                      htmlFor="mobile"
                      className="text-sm font-bold"
                    >
                      Mobile number
                    </label>

                    <div className={`mt-3 flex items-center gap-3 rounded-2xl border-2 px-4 transition-all duration-300 focus-within:border-[#80a94a] focus-within:ring-4 focus-within:ring-[#80a94a]/15 ${surface}`}>

                      <div className="flex shrink-0 items-center gap-2 border-r border-current/15 pr-3">

                        <span>🇮🇳</span>

                        <span className="text-sm font-bold">
                          +91
                        </span>

                      </div>

                      <input
                        id="mobile"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        placeholder="98765 43210"
                        maxLength={10}
                        value={mobile}
                        aria-describedby="mobile-help"
                        onChange={(event) =>
                          setMobile(
                            event.target.value
                              .replace(/\D/g, "")
                              .slice(0, 10)
                          )
                        }
                        className="min-w-0 flex-1 border-0! bg-transparent! px-0! py-5! text-base font-semibold tracking-wider outline-none! shadow-none!"
                      />

                      {validMobile && (
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#d6f77b] text-sm font-bold text-[#102e25]">
                          ✓
                        </span>
                      )}

                    </div>

                    <div
                      id="mobile-help"
                      className="mt-3 flex items-center justify-between gap-2"
                    >

                      <span className={`text-xs ${
                        mobile.length === 10 && !validMobile
                          ? "text-red-500"
                          : muted
                      }`}>

                        {mobile.length === 10 && !validMobile
                          ? "Enter a valid Indian mobile number."
                          : "Enter your 10-digit mobile number."}

                      </span>

                      <span className={`text-xs tabular-nums ${muted}`}>
                        {mobile.length}/10
                      </span>

                    </div>

                    <button
                      type="submit"
                      disabled={!validMobile || loading}
                      className={`${primaryButton} mt-7`}
                    >

                      {loading ? (

                        <>
                          <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#102e25]/20 border-t-[#102e25]" />
                          Preparing verification...
                        </>

                      ) : (

                        <>
                          Continue with OTP
                          <span>→</span>
                        </>

                      )}

                    </button>

                  </form>

                  {/* Divider */}

                  <div className="my-7 flex items-center gap-4">

                    <div className="h-px flex-1 bg-current/10" />

                    <span className={`text-[10px] font-semibold tracking-widest ${muted}`}>
                      JUST LOOKING AROUND?
                    </span>

                    <div className="h-px flex-1 bg-current/10" />

                  </div>

                  {/* Demo access */}

                  <Link
                    href="/onboarding"
                    className={`group flex w-full items-center justify-between gap-4 rounded-2xl border p-4 transition-all hover:-translate-y-0.5 hover:shadow-md ${surface}`}
                  >

                    <div className="flex items-center gap-4">

                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#80a94a]/15 text-xl">

                        ↗

                      </div>

                      <div>

                        <p className="text-sm font-bold">
                          Explore the demo
                        </p>

                        <p className={`mt-1 text-xs ${muted}`}>
                          No verification required
                        </p>

                      </div>

                    </div>

                    <span className="transition-transform group-hover:translate-x-1">
                      →
                    </span>

                  </Link>

                </div>

              )}

              {/* ================= OTP VERIFICATION ================= */}

              {step === 1 && (

                <div className="consult-login-enter">

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setStep(0);
                      setError("");
                    }}
                    className={`mb-7 text-sm font-semibold hover:underline ${muted}`}
                  >
                    ← Change mobile number
                  </button>

                  <div className="mb-7 flex h-16 w-16 items-center justify-center rounded-3xl bg-[#d6f77b] text-3xl text-[#102e25]">
                    ◇
                  </div>

                  <h2 className="text-4xl font-black tracking-tighter sm:text-5xl">
                    One last step.
                  </h2>

                  <p className={`mt-4 text-sm leading-relaxed ${muted}`}>
                    Verify your mobile number to continue.
                  </p>

                  <div className={`mt-5 flex items-center justify-between rounded-xl border p-4 ${surface}`}>

                    <span className="font-bold">
                      +91 {mobile}
                    </span>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setStep(0);
                        setError("");
                      }}
                      className="text-xs font-semibold underline"
                    >
                      Edit
                    </button>

                  </div>

                  {/* Demo notice */}

                  <div className="mt-5 rounded-2xl border border-[#80a94a]/30 bg-[#80a94a]/10 p-4">

                    <p className="text-xs font-bold tracking-widest">
                      DEMO VERIFICATION
                    </p>

                    <p className="mt-2 text-sm">
                      Use code:
                      <strong className="ml-2 tracking-widest">
                        123456
                      </strong>
                    </p>

                    <p className={`mt-2 text-xs ${muted}`}>
                      No actual SMS has been sent.
                    </p>

                  </div>

                  <form
                    className="mt-7"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void verifyOtp();
                    }}
                  >

                    <p className="text-sm font-bold">
                      Verification code
                    </p>

                    <div className="mt-4 grid grid-cols-6 gap-2 sm:gap-3">

                      {otp.map((digit, index) => (

                        <input
                          key={index}
                          ref={(element) => {
                            otpRefs.current[index] = element;
                          }}
                          type="text"
                          inputMode="numeric"
                          autoComplete={
                            index === 0
                              ? "one-time-code"
                              : "off"
                          }
                          maxLength={1}
                          value={digit}
                          disabled={loading}
                          aria-label={`Verification digit ${index + 1}`}
                          aria-invalid={Boolean(error)}
                          onChange={(event) =>
                            updateOtp(event.target.value, index)
                          }
                          onKeyDown={(event) => {
                            if (
                              event.key === "Backspace" &&
                              !digit &&
                              index > 0
                            ) {
                              otpRefs.current[index - 1]?.focus();
                            }

                            if (
                              event.key === "ArrowLeft" &&
                              index > 0
                            ) {
                              otpRefs.current[index - 1]?.focus();
                            }

                            if (
                              event.key === "ArrowRight" &&
                              index < 5
                            ) {
                              otpRefs.current[index + 1]?.focus();
                            }
                          }}
                          onPaste={(event) => {
                            event.preventDefault();

                            const code = event.clipboardData
                              .getData("text")
                              .replace(/\D/g, "")
                              .slice(0, 6);

                            setOtp(
                              Array.from(
                                { length: 6 },
                                (_, position) => code[position] || ""
                              )
                            );

                            setError("");

                            otpRefs.current[
                              Math.min(code.length, 5)
                            ]?.focus();
                          }}
                          className={`h-14 w-full min-w-0 rounded-xl border-2 p-0! text-center text-xl font-bold outline-none transition-all focus:-translate-y-1 focus:border-[#80a94a] focus:ring-4 focus:ring-[#80a94a]/15 sm:h-17 sm:text-2xl ${surface}`}
                        />

                      ))}

                    </div>

                    {error && (

                      <div
                        role="alert"
                        className="consult-login-shake mt-4 rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-sm"
                      >

                        {error}

                      </div>

                    )}

                    <button
                      type="submit"
                      disabled={
                        otp.join("").length !== 6 || loading
                      }
                      className={`${primaryButton} mt-7`}
                    >

                      {loading ? (

                        <>
                          <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#102e25]/20 border-t-[#102e25]" />
                          Verifying...
                        </>

                      ) : (

                        "Verify & Continue →"

                      )}

                    </button>

                  </form>

                  {/* Resend countdown */}

                  <div className="mt-7 text-center">

                    <p className={`text-sm ${muted}`}>
                      Didn&apos;t receive the code?
                    </p>

                    {countdown > 0 ? (

                      <div className="mt-3">

                        <p className="text-sm font-bold tabular-nums">
                          Resend in 00:
                          {String(countdown).padStart(2, "0")}
                        </p>

                        <div className="mx-auto mt-3 h-1 w-32 overflow-hidden rounded-full bg-current/10">

                          <div
                            className="h-full rounded-full bg-[#80a94a] transition-all duration-1000"
                            style={{
                              width: `${(countdown / 30) * 100}%`,
                            }}
                          />

                        </div>

                      </div>

                    ) : (

                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => void sendOtp()}
                        className="mt-3 text-sm font-bold underline"
                      >
                        Resend verification code
                      </button>

                    )}

                  </div>

                </div>

              )}

              {/* ================= SUCCESS SCREEN ================= */}

              {step === 2 && (

                <div className="consult-login-enter text-center">

                  <div className="relative mx-auto mb-10 flex h-28 w-28 items-center justify-center">

                    <div className="absolute inset-0 animate-ping rounded-full bg-[#d6f77b]/20" />

                    <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-[#d6f77b] text-5xl font-bold text-[#102e25] shadow-xl shadow-[#80a94a]/20">
                      ✓
                    </div>

                  </div>

                  <span className="rounded-full bg-[#80a94a]/15 px-4 py-2 text-xs font-bold tracking-widest">
                    DEMO VERIFIED
                  </span>

                  <h2 className="mt-6 text-5xl font-black tracking-tighter">

                    You&apos;re in.

                  </h2>

                  <p className={`mt-5 text-sm leading-relaxed ${muted}`}>

                    Welcome to Consult. Your demo verification
                    is complete. Let&apos;s personalize your
                    seller experience.

                  </p>

                  <Link
                    href="/onboarding"
                    className={`${primaryButton} mt-8`}
                  >
                    Set up your profile →
                  </Link>

                  <Link
                    href="/home"
                    className={`mt-5 block text-sm font-semibold hover:underline ${muted}`}
                  >
                    Explore seller workspace
                  </Link>

                </div>

              )}

              {/* Bottom trust indicator */}

              <div className="mt-10 flex items-center justify-center gap-2">

                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <rect x="5" y="10" width="14" height="11" rx="2" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                </svg>

                <span className={`text-xs ${muted}`}>
                  Demo environment · No SMS sent
                </span>

              </div>

            </div>

          </div>

          {/* Footer */}

          <footer className={`flex flex-wrap items-center justify-between gap-3 border-t border-current/10 pt-5 text-xs ${muted}`}>

            <span>© Consult. Seller Community.</span>

            <Link href="/library" className="hover:underline">
              Explore knowledge library ↗
            </Link>

          </footer>

        </section>

      </div>

      {/* Local animations */}

      <style jsx>{`
        .consult-login-enter {
          animation: consultEnter 0.55s
            cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        @keyframes consultEnter {
          from {
            opacity: 0;
            transform: translateY(18px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .consult-login-shake {
          animation: consultShake 0.35s ease;
        }

        @keyframes consultShake {
          0%, 100% {
            transform: translateX(0);
          }

          25%, 75% {
            transform: translateX(-5px);
          }

          50% {
            transform: translateX(5px);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .consult-login-enter,
          .consult-login-shake {
            animation: none;
          }
        }
      `}</style>

    </main>
  );
}
