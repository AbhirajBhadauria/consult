
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function SetPasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function checkUser() {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (error || !data.user) {
          router.replace("/login");
          return;
        }

        setReady(true);
      } catch {
        setMessage("Unable to verify your session.");
      }
    }

    void checkUser();
  }, [router]);

  const requirements = [
    {
      label: "At least 8 characters",
      valid: password.length >= 8,
    },
    {
      label: "Uppercase and lowercase letters",
      valid: /[A-Z]/.test(password) && /[a-z]/.test(password),
    },
    {
      label: "At least one number",
      valid: /\d/.test(password),
    },
    {
      label: "At least one special character",
      valid: /[^a-zA-Z0-9\s]/.test(password),
    },
  ];

  const strength = requirements.filter(
    (item) => item.valid
  ).length;

  const matches =
    confirmPassword.length > 0 &&
    password === confirmPassword;

  async function savePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading || success) return;

    setMessage("");

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    if (!matches) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { data, error: authError } =
        await supabase.auth.getUser();

      if (authError || !data.user) {
        router.replace("/login");
        return;
      }

      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      setSuccess(true);
      setPassword("");
      setConfirmPassword("");

      const { error: logoutError } =
        await supabase.auth.signOut({
          scope: "global",
        });

      if (logoutError) {
        setMessage("Password saved. Please retry signing out.");
      }
    } catch {
      setMessage("Unable to complete the request. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function returnToLogin() {
    setLoading(true);
    setMessage("");

    try {
      const { error } = await supabase.auth.signOut({
        scope: "global",
      });

      if (error && error.name !== "AuthSessionMissingError") {
        setMessage("Unable to sign out. Please try again.");
        return;
      }

      router.replace("/login");
      router.refresh();
    } catch {
      setMessage("Unable to continue. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f3f5ee] p-4 text-[#102e25]">

      <div className="mx-auto grid max-w-7xl gap-5 lg:grid-cols-2">

        {/* Left Branding Panel */}

        <section className="relative hidden min-h-screen overflow-hidden rounded-3xl bg-[#102e25] p-12 text-white lg:flex lg:flex-col lg:justify-between">

          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-lime-400/20 blur-3xl" />

          <Link
            href="/"
            className="relative flex items-center gap-3"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#d6f77b] text-2xl font-black text-[#102e25]">
              C.
            </div>

            <span className="text-3xl font-black">
              consult.
            </span>
          </Link>

          <div className="relative py-12">

            <span className="rounded-full bg-white/10 px-4 py-2 text-xs font-bold tracking-widest text-[#d6f77b]">
              ACCOUNT SECURITY
            </span>

            <h1 className="mt-8 text-5xl font-black leading-tight tracking-tight">

              Your business.

              <span className="mt-2 block text-[#d6f77b]">
                Your protection.
              </span>

            </h1>

            <p className="mt-6 leading-relaxed text-green-100">
              Protect your account with a strong password
              and continue your seller journey with confidence.
            </p>

            {/* Security Illustration */}

            <div className="mt-10 flex h-56 items-center justify-center rounded-3xl border border-white/10 bg-white/5">

              <svg
                viewBox="0 0 100 110"
                width="130"
                height="145"
                aria-hidden="true"
              >
                <path
                  d="M50 5 90 20v35c0 22-15 37-40 50C25 92 10 77 10 55V20Z"
                  fill="#294b3d"
                  stroke="#d6f77b"
                  strokeWidth="2"
                />

                <rect
                  x="31"
                  y="48"
                  width="38"
                  height="32"
                  rx="6"
                  fill="#d6f77b"
                />

                <path
                  d="M37 48V36a13 13 0 0 1 26 0v12"
                  stroke="#d6f77b"
                  strokeWidth="5"
                  fill="none"
                />

                <circle
                  cx="50"
                  cy="61"
                  r="4"
                  fill="#102e25"
                />

                <path
                  d="M50 61v10"
                  stroke="#102e25"
                  strokeWidth="3"
                />
              </svg>

            </div>

            <div className="mt-8 space-y-3">

              {[
                "Use a unique and strong password",
                "Never share your login credentials",
                "Keep your seller account protected",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 text-sm"
                >
                  <span className="font-bold text-[#d6f77b]">
                    ✓
                  </span>

                  {item}
                </div>
              ))}

            </div>

          </div>

          <footer className="border-t border-white/10 pt-5 text-xs text-green-100">
            © Consult — Built for sellers.
          </footer>

        </section>

        {/* Right Password Panel */}

        <section className="flex min-h-screen flex-col rounded-3xl border border-gray-200 bg-white p-6 sm:p-10">

          <header className="flex items-center justify-between">

            <Link
              href="/login"
              className="text-sm font-semibold text-gray-500 hover:text-green-800"
            >
              ← Back to login
            </Link>

            <span className="rounded-full bg-lime-100 px-3 py-2 text-xs font-bold text-green-900">
              Account security
            </span>

          </header>

          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">

            {!ready ? (

              <div className="text-center">

                {message ? (
                  <>
                    <p role="alert" className="text-red-600">
                      {message}
                    </p>

                    <Link
                      href="/login"
                      className="mt-5 inline-block rounded-xl bg-[#102e25] px-5 py-3 text-white"
                    >
                      Return to Login
                    </Link>
                  </>
                ) : (
                  <>
                    <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-green-700" />

                    <p className="mt-5 font-semibold">
                      Checking authentication...
                    </p>
                  </>
                )}

              </div>

            ) : success ? (

              <div className="text-center">

                <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-lime-100 text-5xl font-bold text-green-800">
                  ✓
                </div>

                <h2 className="mt-6 text-4xl font-black">
                  All set!
                </h2>

                <p className="mt-4 text-sm text-gray-500">
                  Your password has been successfully updated.
                  Sign in using your new password.
                </p>

                {message && (
                  <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                    {message}
                  </p>
                )}

                <button
                  type="button"
                  disabled={loading}
                  onClick={returnToLogin}
                  className="mt-8 w-full rounded-xl bg-[#102e25] p-4 font-bold text-white hover:bg-green-800 disabled:opacity-50"
                >
                  {loading
                    ? "Please wait..."
                    : "Continue to Login →"}
                </button>

              </div>

            ) : (

              <>

                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-lime-100">

                  <svg
                    width="30"
                    height="30"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <rect
                      x="4"
                      y="11"
                      width="16"
                      height="10"
                      rx="3"
                    />
                    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                    <path d="M12 15v2" />
                  </svg>

                </div>

                <p className="mt-6 text-xs font-bold tracking-widest text-green-700">
                  SECURE YOUR ACCOUNT
                </p>

                <h2 className="mt-3 text-4xl font-black tracking-tight">
                  Set your password.
                </h2>

                <p className="mt-3 text-sm text-gray-500">
                  Create a strong password for your Consult account.
                </p>

                <form
                  onSubmit={savePassword}
                  className="mt-8 space-y-5"
                >

                  {/* Password Input */}

                  <div>

                    <label
                      htmlFor="password"
                      className="text-sm font-bold"
                    >
                      New Password
                    </label>

                    <div className="mt-2 flex items-center rounded-xl border-2 border-gray-200 bg-gray-50 focus-within:border-green-600">

                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        disabled={loading}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setMessage("");
                        }}
                        placeholder="Enter new password"
                        className="w-full min-w-0 bg-transparent p-4 text-sm outline-none"
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="px-4 text-xs font-bold text-green-800"
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>

                    </div>

                  </div>

                  {/* Password Strength */}

                  <div>

                    <div className="flex justify-between text-xs">

                      <span className="text-gray-500">
                        Password strength
                      </span>

                      <span className="font-bold text-green-800">
                        {password.length === 0
                          ? "Not entered"
                          : strength <= 1
                            ? "Weak"
                            : strength === 2
                              ? "Fair"
                              : strength === 3
                                ? "Good"
                                : "Strong"}
                      </span>

                    </div>

                    <div className="mt-2 grid grid-cols-4 gap-2">

                      {[0, 1, 2, 3].map((index) => (
                        <div
                          key={index}
                          className={`h-2 rounded-full transition-colors ${
                            index < strength
                              ? strength <= 1
                                ? "bg-red-500"
                                : strength === 2
                                  ? "bg-orange-400"
                                  : "bg-green-600"
                              : "bg-gray-200"
                          }`}
                        />
                      ))}

                    </div>

                  </div>

                  {/* Password Recommendations */}

                  <div className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4">

                    {requirements.map((item) => (
                      <div
                        key={item.label}
                        className={`flex items-center gap-3 text-xs ${
                          item.valid
                            ? "font-semibold text-green-700"
                            : "text-gray-500"
                        }`}
                      >

                        <span>
                          {item.valid ? "✓" : "○"}
                        </span>

                        {item.label}

                      </div>
                    ))}

                  </div>

                  {/* Confirm Password */}

                  <div>

                    <label
                      htmlFor="confirm-password"
                      className="text-sm font-bold"
                    >
                      Confirm Password
                    </label>

                    <div className="mt-2 flex items-center rounded-xl border-2 border-gray-200 bg-gray-50 focus-within:border-green-600">

                      <input
                        id="confirm-password"
                        type={showConfirm ? "text" : "password"}
                        required
                        autoComplete="new-password"
                        disabled={loading}
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          setMessage("");
                        }}
                        placeholder="Re-enter password"
                        className="w-full min-w-0 bg-transparent p-4 text-sm outline-none"
                      />

                      <button
                        type="button"
                        onClick={() => setShowConfirm(!showConfirm)}
                        className="px-4 text-xs font-bold text-green-800"
                      >
                        {showConfirm ? "Hide" : "Show"}
                      </button>

                    </div>

                    {confirmPassword && (
                      <p
                        className={`mt-2 text-xs font-semibold ${
                          matches
                            ? "text-green-700"
                            : "text-red-600"
                        }`}
                      >
                        {matches
                          ? "✓ Passwords match"
                          : "Passwords do not match"}
                      </p>
                    )}

                  </div>

                  {/* Error Message */}

                  {message && (
                    <p
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                    >
                      {message}
                    </p>
                  )}

                  {/* Save Password */}

                  <button
                    type="submit"
                    disabled={
                      loading ||
                      password.length < 8 ||
                      !matches
                    }
                    className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#102e25] p-4 font-bold text-white shadow-lg transition-colors hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >

                    {loading && (
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    )}

                    {loading
                      ? "Saving password..."
                      : "Save Password →"}

                  </button>

                </form>

                <div className="mt-6 rounded-xl bg-lime-50 p-4">

                  <p className="text-xs font-bold text-green-900">
                    Protect your account
                  </p>

                  <p className="mt-2 text-xs leading-relaxed text-green-800">
                    After saving your password, you will need
                    to sign in again with your new credentials.
                  </p>

                </div>

              </>

            )}

          </div>

          <footer className="flex justify-between gap-3 border-t border-gray-200 pt-5 text-xs text-gray-500">

            <span>© Consult</span>

            <span>Powered by Supabase</span>

          </footer>

        </section>

      </div>

    </main>
  );
}
