
"use client";

import { useState, useEffect, useRef } from "react";
import type { FormEvent, KeyboardEvent, ClipboardEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function OTPForm({
  mode,
}: {
  mode: "signup" | "recovery";
}) {
  const router = useRouter();

  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState<string[]>(
    Array(6).fill("")
  );

  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const validPhone = /^[6-9]\d{9}$/.test(phone);
  const completeOTP = otp.every((digit) => digit !== "");

  const isSignup = mode === "signup";

  /* =========================
     RESEND COUNTDOWN
  ========================= */

  useEffect(() => {
    if (countdown <= 0) return;

    const timer = setTimeout(() => {
      setCountdown((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown]);

  /* Focus first OTP box */

  useEffect(() => {
    if (sent) {
      otpRefs.current[0]?.focus();
    }
  }, [sent]);

  /* =========================
     SEND REAL OTP
  ========================= */

  async function sendOTP() {
    if (loading || countdown > 0) return;

    setError("");
    setMessage("");

    if (!validPhone) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }

    setLoading(true);

    try {
      const { error: authError } =
        await supabase.auth.signInWithOtp({
          phone: "+91" + phone,
          options: {
            shouldCreateUser: isSignup,
          },
        });

      if (authError) {
        setError(
          "Unable to send a verification code. Check your number or try again later."
        );
        return;
      }

      setSent(true);
      setOtp(Array(6).fill(""));
      setCountdown(60);

      setMessage(
        "Verification code requested successfully."
      );

      otpRefs.current[0]?.focus();

    } catch {
      setError(
        "Connection failed. Please check your internet connection."
      );
    } finally {
      setLoading(false);
    }
  }

  /* =========================
     VERIFY REAL OTP
  ========================= */

  async function verifyOTP() {
    if (loading || verified) return;

    setError("");
    setMessage("");

    if (!completeOTP) {
      setError("Please enter all six digits.");
      return;
    }

    setLoading(true);

    try {
      const { data, error: authError } =
        await supabase.auth.verifyOtp({
          phone: "+91" + phone,
          token: otp.join(""),
          type: "sms",
        });

      if (authError || !data.user || !data.session) {
        setError(
          "Invalid or expired verification code. Please try again."
        );
        return;
      }

      setVerified(true);

      router.replace("/set-password");
      router.refresh();

    } catch {
      setError(
        "Unable to verify your code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  /* =========================
     OTP INPUT CONTROLS
  ========================= */

  function handleOTPChange(
    index: number,
    value: string
  ) {
    const digits = value.replace(/\D/g, "");

    setError("");

    if (digits.length > 1) {
      fillOTP(index, digits);
      return;
    }

    setOtp((previous) => {
      const updated = [...previous];
      updated[index] = digits;
      return updated;
    });

    if (digits && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function fillOTP(start: number, value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 6);

    if (!digits) return;

    const offset = digits.length === 6 ? 0 : start;

    setOtp((previous) => {
      const updated = [...previous];

      digits.split("").forEach((digit, index) => {
        if (offset + index < 6) {
          updated[offset + index] = digit;
        }
      });

      return updated;
    });

    otpRefs.current[
      Math.min(offset + digits.length, 5)
    ]?.focus();
  }

  function handleKeyDown(
    index: number,
    event: KeyboardEvent<HTMLInputElement>
  ) {
    if (event.key === "Backspace") {
      if (!otp[index] && index > 0) {
        event.preventDefault();

        setOtp((previous) => {
          const updated = [...previous];
          updated[index - 1] = "";
          return updated;
        });

        otpRefs.current[index - 1]?.focus();
      }
    }

    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      otpRefs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowRight" && index < 5) {
      event.preventDefault();
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(
    index: number,
    event: ClipboardEvent<HTMLInputElement>
  ) {
    event.preventDefault();

    fillOTP(
      index,
      event.clipboardData.getData("text")
    );

    setError("");
  }

  function changePhone() {
    setSent(false);
    setOtp(Array(6).fill(""));
    setError("");
    setMessage("");
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (sent) {
      void verifyOTP();
    } else {
      void sendOTP();
    }
  }

  return (
    <div className="mx-auto w-full max-w-md text-[#102e25]">

      {/* =================================
          MAIN VERIFICATION CARD
      ================================= */}

      <section className="overflow-hidden rounded-3xl border border-[#dce4d8] bg-white shadow-xl">

        {/* Premium Header */}

        <div className="relative isolate overflow-hidden bg-[#102e25] p-6 text-white sm:p-8">

          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-lime-400/25 blur-3xl" />

          <div
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                "linear-gradient(#ffffff20 1px, transparent 1px), linear-gradient(90deg, #ffffff20 1px, transparent 1px)",
              backgroundSize: "30px 30px",
            }}
          />

          <div className="relative">

            {/* Consult Logo */}

            <Link
              href="/"
              className="flex w-fit items-center gap-3"
            >

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#d6f77b] text-xl font-black text-[#102e25]">
                C.
              </div>

              <span className="text-2xl font-black tracking-tighter">
                consult.
              </span>

            </Link>

            <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold text-[#d6f77b]">

              <span className="h-2 w-2 rounded-full bg-[#d6f77b]" />

              {isSignup
                ? "CREATE YOUR ACCOUNT"
                : "ACCOUNT RECOVERY"}

            </div>

            <h2 className="mt-4 text-3xl font-black leading-tight tracking-tight">

              {isSignup
                ? "Your next chapter."
                : "Get back on track."}

            </h2>

            <p className="mt-3 text-sm leading-relaxed text-[#bfd2c5]">

              {isSignup
                ? "Join a community built for ambitious online sellers."
                : "Verify your identity to securely reset your password."}

            </p>

          </div>

        </div>

        {/* =================================
            FORM CONTENT
        ================================= */}

        <div className="p-6 sm:p-8">

          {/* Progress Indicator */}

          <div className="grid grid-cols-3 gap-2">

            {["Mobile", "Verify", "Password"].map(
              (item, index) => (

                <div key={item}>

                  <div
                    className={`h-1.5 rounded-full transition-colors duration-500 ${
                      index === 0 ||
                      (index === 1 && sent) ||
                      verified
                        ? "bg-[#80a94a]"
                        : "bg-[#e5eae1]"
                    }`}
                  />

                  <p className="mt-2 text-xs font-semibold text-[#64756a]">

                    {index + 1}. {item}

                  </p>

                </div>

              )
            )}

          </div>

          {/* Verification Icon */}

          <div className="mt-8 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#dce9c3] bg-[#edf8d5]">

            {sent ? (

              <svg
                width="30"
                height="30"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
                <path d="m9 12 2 2 4-4" />
              </svg>

            ) : (

              <svg
                width="30"
                height="30"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect
                  x="6"
                  y="2"
                  width="12"
                  height="20"
                  rx="3"
                />
                <path d="M10 18h4" />
              </svg>

            )}

          </div>

          <h3 className="mt-6 text-3xl font-black tracking-tight">

            {verified
              ? "Mobile verified!"
              : sent
                ? "Check your messages."
                : "Verify your mobile."}

          </h3>

          <p className="mt-3 text-sm leading-relaxed text-[#64756a]">

            {verified
              ? "Taking you to password setup."
              : sent
                ? "Enter the six-digit verification code sent to your mobile number."
                : "We will send a one-time verification code to your mobile number."}

          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-7 space-y-6"
          >

            {/* =========================
                MOBILE NUMBER INPUT
            ========================= */}

            {!sent && (

              <div>

                <label
                  htmlFor="otp-phone"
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
                    id="otp-phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    required
                    pattern="[6-9][0-9]{9}"
                    maxLength={10}
                    disabled={loading}
                    value={phone}
                    onChange={(event) => {
                      setPhone(
                        event.target.value
                          .replace(/\D/g, "")
                          .slice(0, 10)
                      );
                      setError("");
                    }}
                    placeholder="98765 43210"
                    className="w-full min-w-0 bg-transparent px-3 py-4 text-sm font-medium text-[#102e25] outline-none"
                  />

                  {validPhone && (

                    <span className="flex items-center pr-3 font-bold text-green-700">
                      ✓
                    </span>

                  )}

                </div>

                <div className="mt-2 flex justify-between gap-2 text-xs text-[#64756a]">

                  <span>Indian mobile number</span>

                  <span>{phone.length}/10</span>

                </div>

              </div>

            )}

            {/* =========================
                OTP VERIFICATION
            ========================= */}

            {sent && !verified && (

              <>

                {/* Registered Mobile */}

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce4d8] bg-[#f7f9f5] p-4">

                  <div>

                    <p className="text-xs text-[#64756a]">
                      Verifying mobile number
                    </p>

                    <p className="mt-1 text-sm font-bold">
                      +91 {phone}
                    </p>

                  </div>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={changePhone}
                    className="text-xs font-bold text-[#34785a] hover:underline"
                  >
                    Change
                  </button>

                </div>

                {/* Six OTP Boxes */}

                <div>

                  <p className="text-sm font-bold">
                    Verification code
                  </p>

                  <div className="mt-4 grid grid-cols-6 gap-2">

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
                        aria-label={`OTP digit ${index + 1}`}
                        maxLength={6}
                        disabled={loading}
                        value={digit}
                        onChange={(event) =>
                          handleOTPChange(
                            index,
                            event.target.value
                          )
                        }
                        onKeyDown={(event) =>
                          handleKeyDown(index, event)
                        }
                        onPaste={(event) =>
                          handlePaste(index, event)
                        }
                        onFocus={(event) =>
                          event.target.select()
                        }
                        className={`h-14 w-full min-w-0 rounded-xl border-2 bg-[#f7f9f5] text-center text-xl font-black text-[#102e25] outline-none transition-all focus:border-[#80a94a] focus:ring-4 focus:ring-[#80a94a]/10 sm:h-16 sm:text-2xl ${
                          digit
                            ? "border-[#80a94a]"
                            : "border-[#dce4d8]"
                        }`}
                      />

                    ))}

                  </div>

                  <p className="mt-3 text-xs text-[#64756a]">

                    You can paste the complete six-digit code.

                  </p>

                </div>

              </>

            )}

            {/* =========================
                SUCCESS MESSAGE
            ========================= */}

            {message && !error && (

              <div
                role="status"
                className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-green-800"
              >

                <span className="font-bold">✓</span>

                <p className="text-xs leading-relaxed">
                  {message}
                </p>

              </div>

            )}

            {/* =========================
                ERROR MESSAGE
            ========================= */}

            {error && (

              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
              >

                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-100 text-sm font-bold text-red-700">
                  !
                </span>

                <div>

                  <p className="text-sm font-bold text-red-800">
                    Verification issue
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-red-700">
                    {error}
                  </p>

                </div>

              </div>

            )}

            {/* =========================
                PRIMARY BUTTON
            ========================= */}

            <button
              type="submit"
              disabled={
                loading ||
                verified ||
                (!sent && (!validPhone || countdown > 0)) ||
                (sent && !completeOTP)
              }
              className="group flex w-full items-center justify-center gap-3 rounded-xl bg-[#102e25] px-5 py-4 text-sm font-bold text-white shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#285b47] hover:shadow-xl active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
            >

              {loading ? (

                <>

                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-[#d6f77b]" />

                  {sent
                    ? "Verifying..."
                    : "Sending code..."}

                </>

              ) : verified ? (

                "Verified successfully ✓"

              ) : (

                <>

                  {sent
                    ? "Verify & Continue"
                    : countdown > 0
                      ? `Send code in ${countdown}s`
                      : "Send Verification Code"}

                  <span className="text-xl text-[#d6f77b] transition-transform group-hover:translate-x-1">
                    →
                  </span>

                </>

              )}

            </button>

          </form>

          {/* =========================
              RESEND OTP
          ========================= */}

          {sent && !verified && (

            <div className="mt-6 rounded-xl border border-[#dce4d8] bg-[#f7f9f5] p-4 text-center">

              <p className="text-sm font-semibold">
                Didn&apos;t receive the code?
              </p>

              {countdown > 0 ? (

                <>

                  <p className="mt-2 text-xs text-[#64756a]">

                    Resend available in{" "}

                    <span className="font-bold tabular-nums text-[#34785a]">

                      {Math.floor(countdown / 60)
                        .toString()
                        .padStart(2, "0")}
                      :
                      {(countdown % 60)
                        .toString()
                        .padStart(2, "0")}

                    </span>

                  </p>

                  <div className="mt-4 h-1 overflow-hidden rounded-full bg-[#dce4d8]">

                    <div
                      className="h-full rounded-full bg-[#80a94a] transition-all duration-1000"
                      style={{
                        width: `${(countdown / 60) * 100}%`,
                      }}
                    />

                  </div>

                </>

              ) : (

                <button
                  type="button"
                  disabled={loading}
                  onClick={sendOTP}
                  className="mt-3 text-sm font-bold text-[#34785a] hover:underline disabled:opacity-50"
                >
                  Resend verification code
                </button>

              )}

            </div>

          )}

          {/* =========================
              SECURITY INFORMATION
          ========================= */}

          <div className="mt-6 flex items-start gap-3 rounded-xl bg-[#edf8d5] p-4">

            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#34785a"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0"
              aria-hidden="true"
            >
              <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>

            <div>

              <p className="text-xs font-bold">
                Keep your account secure
              </p>

              <p className="mt-1 text-xs leading-relaxed text-[#52665b]">

                Never share your verification code with
                anyone. Consult will never ask you to
                disclose your OTP.

              </p>

            </div>

          </div>

          {/* =========================
              FOOTER NAVIGATION
          ========================= */}

          <div className="mt-7 border-t border-[#dce4d8] pt-6">

            <Link
              href="/login"
              className="group flex items-center justify-center gap-2 text-sm font-bold text-[#34785a] hover:text-[#102e25]"
            >

              <span className="transition-transform group-hover:-translate-x-1">
                ←
              </span>

              Back to Login

            </Link>

            <p className="mt-5 text-center text-xs text-[#64756a]">

              Authentication powered by Supabase

            </p>

          </div>

        </div>

      </section>

    </div>
  );
}
