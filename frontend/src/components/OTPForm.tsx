import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "@/lib/routing";
import Link from "@/lib/routing";
import { supabase } from "@/lib/supabase";

type OTPFormProps = {
  mode: "signup" | "recovery";
};

export default function OTPForm({
  mode,
}: OTPFormProps) {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [sentEmail, setSentEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [countdown, setCountdown] = useState(0);

  const isSignup = mode === "signup";

  // OTP countdown

  useEffect(() => {
    if (countdown === 0) return;

    const timer = setTimeout(() => {
      setCountdown((value) => Math.max(0, value - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown]);

  // Send OTP

  async function sendOTP(targetEmail: string) {
    if (loading || countdown > 0) return;

    setError("");
    setSuccess("");

    const cleanEmail = targetEmail.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      if (isSignup) {
        const { error: authError } =
          await supabase.auth.signInWithOtp({
            email: cleanEmail,
            options: {
              shouldCreateUser: true,
            },
          });

        if (authError) throw authError;
      } else {
        const { error: authError } =
          await supabase.auth.resetPasswordForEmail(
            cleanEmail
          );

        if (authError) throw authError;
      }

      setSentEmail(cleanEmail);
      setEmail(cleanEmail);
      setOtp("");
      setStep(2);
      setCountdown(60);

      setSuccess(
        "If your email is eligible, you will receive a verification code."
      );
    } catch (err: unknown) {
      if (
        typeof err === "object" &&
        err !== null &&
        "message" in err
      ) {
        setError(
          isSignup
            ? String(err.message)
            : "Unable to send recovery code. Try again later."
        );
      } else {
        setError("Unable to send OTP.");
      }
    } finally {
      setLoading(false);
    }
  }

  // Submit email

  async function handleSend(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    await sendOTP(email);
  }

  // Verify OTP

  async function handleVerify(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");

    if (!/^[0-9]{8}$/.test(otp)) {
      setError("Enter a valid 8-diit OTP.");
      return;
    }

    setLoading(true);

    try {
      const { data, error: authError } =
        await supabase.auth.verifyOtp({
          email: sentEmail,
          token: otp,
          type: isSignup ? "email" : "recovery",
        });

      if (authError) throw authError;

      if (!data.user || !data.session) {
        throw new Error("Verification failed.");
      }

      // Existing sellers using signup OTP
      // should not be forced to reset their password.

      if (isSignup) {
        const { data: profile, error: profileError } =
          await supabase
            .from("profiles")
            .select("id")
            .eq("id", data.user.id)
            .maybeSingle();

        if (profileError) throw profileError;

        if (profile) {
          router.replace("/home");
          return;
        }
      }

      router.replace("/set-password");
    } catch {
      setError(
        "Verification could not be completed. Check your OTP or request a new code."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-(--subtle) px-4 py-10">

      <div className="w-full max-w-md">

        {/* Logo */}

        <div className="mb-8 text-center">

          <Link
            href="/login"
            className="text-5xl font-semibold tracking-tight text-(--foreground)"
          >
            consult
            <span className="text-(--accent)">.</span>
          </Link>

          <p className="mt-2 text-sm text-gray-500">
            A community built for sellers.
          </p>

        </div>

        {/* Main card */}

        <div className="rounded-xl border border-(--border) bg-(--surface) p-7">

          <h1 className="text-2xl font-bold text-(--foreground)">
            {step === 2
              ? "Verify your email"
              : isSignup
                ? "Create your account"
                : "Reset your password"}
          </h1>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            {step === 2
              ? `Enter the verification code sent to ${sentEmail}.`
              : "Enter your email address to continue."}
          </p>

          {/* Error message */}

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {/* Success message */}

          {success && (
            <div
              role="status"
              className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
            >
              {success}
            </div>
          )}

          {/* Email form */}

          {step === 1 && (
            <form
              onSubmit={handleSend}
              className="mt-6 space-y-4"
            >

              <div>

                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-(--foreground)"
                >
                  Email address
                </label>

                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) =>
                    setEmail(event.target.value)
                  }
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  disabled={loading}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-(--accent)"
                />

              </div>

              <button
                type="submit"
                disabled={loading || countdown > 0}
                className="w-full rounded-xl bg-(--ink) py-3.5 text-sm font-semibold text-white transition hover:bg-[#28594c] disabled:opacity-50"
              >
                {loading
                  ? "Sending OTP..."
                  : countdown > 0
                    ? `Wait ${countdown}s`
                    : "Send OTP"}
              </button>

            </form>
          )}

          {/* Verification form */}

          {step === 2 && (
            <form
              onSubmit={handleVerify}
              className="mt-6 space-y-4"
            >

              <div>

                <label
                  htmlFor="otp"
                  className="mb-2 block text-sm font-medium text-(--foreground)"
                >
                  Enter verification code
                </label>

                <input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={otp}
                  onChange={(event) =>
                    setOtp(
                      event.target.value
                        .replace(/\D/g, "")
                        .slice(0, 8)
                    )
                  }
                  placeholder="00000000"
                  maxLength={8}
                  required
                  disabled={loading}
                  className="w-full rounded-xl border border-gray-300 bg-(--subtle) px-4 py-4 text-center text-3xl font-bold tracking-widest text-(--foreground) outline-none focus:border-(--accent)"
                />

              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 8}
                className="w-full rounded-xl bg-(--ink) py-3.5 text-sm font-semibold text-white hover:bg-[#28594c] disabled:opacity-50"
              >
                {loading
                  ? "Verifying..."
                  : "Verify OTP"}
              </button>

              <div className="text-center">

                <p className="text-sm text-gray-500">
                  Didn&apos;t receive the OTP?
                </p>

                <button
                  type="button"
                  disabled={countdown > 0 || loading}
                  onClick={() => void sendOTP(sentEmail)}
                  className="mt-2 text-sm font-semibold text-(--accent) disabled:text-gray-400"
                >
                  {countdown > 0
                    ? `Resend OTP in ${countdown}s`
                    : "Resend OTP"}
                </button>

              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setStep(1);
                  setOtp("");
                  setError("");
                  setSuccess("");
                }}
                className="w-full text-center text-sm text-gray-500 hover:text-(--foreground)"
              >
                Change email address
              </button>

            </form>
          )}

          {/* Privacy message */}

          <div className="mt-6 rounded-lg bg-(--subtle) p-3">

            <p className="text-xs leading-5 text-gray-500">
              Your email address is private and will
              not appear on your public seller profile.
            </p>

          </div>

          {/* Login link */}

          <div className="mt-6 border-t border-gray-100 pt-5 text-center">

            <Link
              href="/login"
              className="text-sm font-semibold text-(--accent) hover:underline"
            >
              Back to login
            </Link>

          </div>

        </div>

        <p className="mt-6 text-center text-xs text-gray-400">
          Consult · Seller Community
        </p>

      </div>

    </main>
  );
}
