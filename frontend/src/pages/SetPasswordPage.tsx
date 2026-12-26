import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "@/lib/routing";
import { useRouter } from "@/lib/routing";
import { supabase } from "@/lib/supabase";

// ICONS

function Icon({
  name,
  size = 18,
  className = "",
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const paths: Record<string, string> = {
    lock: "M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z M7 11V7a5 5 0 0 1 10 0v4",

    shield: "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11 M9 12l2 2 4-4",

    check: "m5 12 4 4L19 6",

    circleCheck: "M22 11.1V12a10 10 0 1 1-5.9-9.1 M22 4 12 14l-3-3",

    circle: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z",

    eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",

    eyeOff: "M3 3l18 18 M9 5.4A11 11 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3 3.7 M6 6.5C3.4 8.6 2 12 2 12s3.6 7 10 7a10 10 0 0 0 4-.8",

    arrow: "M5 12h14 M12 5l7 7-7 7",

    back: "m12 19-7-7 7-7 M5 12h14",

    loader: "M12 2a10 10 0 1 1-10 10",

    alert: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 8v4 M12 16h.01",
  };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={paths[name] || paths.lock} />
    </svg>
  );
}

// STYLES

const fieldClass =
  "flex items-center gap-3 rounded-xl border border-(--border) bg-(--subtle) px-3.5 transition focus-within:border-(--accent) focus-within:bg-(--surface) focus-within:ring-2 focus-within:ring-(--accent)/10";

const inputClass =
  "h-12 w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-gray-400 disabled:opacity-60";

const primaryButton =
  "flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-(--ink) text-sm font-semibold text-white transition hover:bg-(--ink) disabled:cursor-not-allowed disabled:opacity-40";

// MAIN PAGE

export default function SetPasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirm, setShowConfirm] =
    useState(false);

  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState("");

  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const submitLock = useRef(false);

  // PASSWORD REQUIREMENTS

  const requirements = [
    {
      label: "8+ characters",
      valid: password.length >= 8,
    },
    {
      label: "Uppercase letter",
      valid: /[A-Z]/.test(password),
    },
    {
      label: "Lowercase letter",
      valid: /[a-z]/.test(password),
    },
    {
      label: "One number",
      valid: /[0-9]/.test(password),
    },
  ];

  const strength = requirements.filter(
    (item) => item.valid
  ).length;

  const isStrong = strength === requirements.length;

  const passwordsMatch =
    password.length > 0 &&
    password === confirmPassword;

  const canSubmit =
    authorized &&
    !checking &&
    !loading &&
    !success &&
    isStrong &&
    passwordsMatch;

  // CHECK AUTHENTICATED SESSION

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (!active) return;

        if (
          authError ||
          !user ||
          !user.email ||
          !user.email_confirmed_at
        ) {
          router.replace("/login");
          return;
        }

        setEmail(user.email);
        setUserId(user.id);
        setAuthorized(true);

      } catch {
        if (active) {
          router.replace("/login");
        }

      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }

    void checkSession();

    return () => {
      active = false;
    };
  }, [router]);

  // SAVE PASSWORD

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      submitLock.current ||
      !authorized ||
      checking ||
      success
    ) {
      return;
    }

    setError("");

    if (!isStrong) {
      setError(
        "Please meet all password requirements."
      );
      return;
    }

    if (!passwordsMatch) {
      setError("Passwords do not match.");
      return;
    }

    submitLock.current = true;
    setLoading(true);

    try {
      // VERIFY CURRENT USER

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (
        authError ||
        !user ||
        !user.email_confirmed_at ||
        user.id !== userId ||
        user.email !== email
      ) {
        setAuthorized(false);
        router.replace("/login");
        return;
      }

      // UPDATE PASSWORD

      const { error: updateError } =
        await supabase.auth.updateUser({
          password,
        });

      if (updateError) {
        setError(updateError.message);
        return;
      }

      setPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setShowConfirm(false);
      setSuccess(true);

      // SIGN OUT EXISTING SESSIONS

      try {
        const { error: signOutError } =
          await supabase.auth.signOut({
            scope: "global",
          });

        if (signOutError) {
          setError(
            "Password saved, but automatic sign-out failed."
          );
        }

      } catch {
        setError(
          "Password saved, but automatic sign-out failed."
        );
      }

    } catch {
      setError(
        "Unable to update your password. Please try again."
      );

    } finally {
      submitLock.current = false;
      setLoading(false);
    }
  }

  // INTERFACE

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-(--subtle) text-(--foreground)">

      {/* BACKGROUND */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-48 -top-48 h-96 w-96 rounded-full bg-(--subtle)/20 blur-3xl"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 -right-48 h-96 w-96 rounded-full bg-(--accent)/10 blur-3xl"
      />

      {/* HEADER */}

      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-5 py-5 sm:px-10">

        <Link
          href="/"
          aria-label="Consult homepage"
          className="text-3xl font-semibold tracking-[-0.07em] sm:text-4xl"
        >
          consult
          <span className="text-(--accent)">.</span>
        </Link>

        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 rounded-full border border-(--border) bg-(--surface) px-4 py-2 text-xs font-semibold transition hover:bg-(--subtle)"
        >
          <Icon name="back" size={14} />
          Back to login
        </Link>

      </header>

      {/* CENTER CONTENT */}

      <section className="relative z-10 flex flex-1 items-center justify-center px-4 py-4">

        <div className="w-full max-w-[410px]">

          <div className="rounded-xl border border-(--border) bg-(--surface) p-6 shadow-[0_8px_40px_rgba(16,46,37,0.05)] sm:p-7">

            {/* CHECKING SESSION */}

            {checking ? (

              <div
                role="status"
                className="flex flex-col items-center gap-3 py-10 text-center"
              >

                <Icon
                  name="loader"
                  size={28}
                  className="animate-spin text-(--accent)"
                />

                <h1 className="text-lg font-bold">
                  Verifying your session
                </h1>

                <p className="text-xs text-gray-500">
                  Please wait a moment.
                </p>

              </div>

            ) : success ? (

              /* SUCCESS SCREEN */

              <div className="space-y-4 py-3 text-center">

                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-(--subtle) text-(--accent)">

                  <Icon
                    name="circleCheck"
                    size={32}
                  />

                </div>

                <div>

                  <h1 className="text-2xl font-bold tracking-tight">
                    Password saved.
                  </h1>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    Your password has been updated.
                    Sign in using your email and new password.
                  </p>

                </div>

                <div className="rounded-xl border border-(--border) bg-(--subtle) p-3">

                  <p className="text-[11px] text-gray-500">
                    Your account
                  </p>

                  <p className="mt-1 break-all text-sm font-semibold">
                    {email}
                  </p>

                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800"
                  >
                    {error}
                  </div>
                )}

                {loading ? (

                  <div
                    role="status"
                    className="flex items-center justify-center gap-2 py-3 text-xs text-gray-500"
                  >

                    <Icon
                      name="loader"
                      size={16}
                      className="animate-spin"
                    />

                    Completing security checks...

                  </div>

                ) : (

                  <Link
                    href="/login"
                    className={primaryButton}
                  >

                    Continue to login

                    <Icon
                      name="arrow"
                      size={17}
                      className="text-(--gold)"
                    />

                  </Link>

                )}

              </div>

            ) : !authorized ? (

              /* INVALID SESSION */

              <div className="space-y-4 py-5 text-center">

                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-(--subtle) text-(--accent)">
                  <Icon name="lock" size={24} />
                </div>

                <h1 className="text-xl font-bold">
                  Verification required
                </h1>

                <p className="text-sm leading-6 text-gray-500">
                  Please verify your account before
                  setting a password.
                </p>

                <Link
                  href="/login"
                  className={primaryButton}
                >
                  Return to login
                </Link>

              </div>

            ) : (

              /* PASSWORD FORM */

              <>

                {/* HEADING */}

                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-(--subtle) text-(--accent)">

                  <Icon name="lock" size={23} />

                </div>

                <h1 className="text-[28px] font-bold leading-tight tracking-[-0.04em]">
                  Set your password.
                </h1>

                <p className="mt-1.5 text-xs leading-5 text-gray-500 sm:text-sm">
                  Secure your account with a new password.
                </p>

                {/* VERIFIED EMAIL */}

                <div className="mt-4 flex items-center gap-3 rounded-xl border border-(--border) bg-[#f0f6eb] p-3">

                  <Icon
                    name="shield"
                    size={21}
                    className="shrink-0 text-(--accent)"
                  />

                  <div className="min-w-0 flex-1">

                    <p className="text-[10px] font-semibold text-(--accent)">
                      Verified email
                    </p>

                    <p className="mt-0.5 break-all text-xs font-semibold sm:text-sm">
                      {email}
                    </p>

                  </div>

                  <Icon
                    name="circleCheck"
                    size={18}
                    className="shrink-0 text-(--accent)"
                  />

                </div>

                {/* ERROR */}

                {error && (
                  <div
                    role="alert"
                    className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700"
                  >

                    <Icon
                      name="alert"
                      size={16}
                      className="mt-0.5 shrink-0"
                    />

                    <p>{error}</p>

                  </div>
                )}

                <form
                  onSubmit={handleSubmit}
                  className="mt-4 space-y-3.5"
                >

                  {/* NEW PASSWORD */}

                  <div>

                    <label
                      htmlFor="password"
                      className="mb-1.5 block text-xs font-semibold"
                    >
                      New password
                    </label>

                    <div className={fieldClass}>

                      <Icon
                        name="lock"
                        size={17}
                        className="shrink-0 text-(--muted)"
                      />

                      <input
                        id="password"
                        name="password"
                        type={
                          showPassword
                            ? "text"
                            : "password"
                        }
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value);
                          setError("");
                        }}
                        placeholder="Create a password"
                        autoComplete="new-password"
                        minLength={8}
                        required
                        disabled={loading}
                        aria-describedby="password-requirements"
                        className={inputClass}
                      />

                      <button
                        type="button"
                        disabled={loading}
                        aria-label={
                          showPassword
                            ? "Hide password"
                            : "Show password"
                        }
                        aria-pressed={showPassword}
                        onClick={() =>
                          setShowPassword(
                            (previous) => !previous
                          )
                        }
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-(--muted) hover:bg-(--subtle) hover:text-(--accent)"
                      >

                        <Icon
                          name={
                            showPassword
                              ? "eyeOff"
                              : "eye"
                          }
                          size={17}
                        />

                      </button>

                    </div>

                  </div>

                  {/* PASSWORD REQUIREMENTS */}

                  <div id="password-requirements">

                    <div className="flex items-center justify-between gap-2">

                      <span className="text-[11px] text-gray-500">
                        Password requirements
                      </span>

                      <span
                        className={`text-[11px] font-semibold ${
                          isStrong
                            ? "text-(--accent)"
                            : "text-gray-500"
                        }`}
                      >
                        {strength}/4 met
                      </span>

                    </div>

                    {/* PROGRESS BAR */}

                    <div
                      role="progressbar"
                      aria-label="Password requirements met"
                      aria-valuemin={0}
                      aria-valuemax={4}
                      aria-valuenow={strength}
                      className="mt-2 flex gap-1.5"
                    >

                      {[1, 2, 3, 4].map((value) => (

                        <div
                          key={value}
                          className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                            strength >= value
                              ? strength <= 2
                                ? "bg-amber-400"
                                : "bg-(--accent)"
                              : "bg-(--subtle)"
                          }`}
                        />

                      ))}

                    </div>

                    {/* REQUIREMENTS GRID */}

                    <div className="mt-3 grid grid-cols-2 gap-x-2 gap-y-2 rounded-lg bg-(--subtle) p-3">

                      {requirements.map((item) => (

                        <div
                          key={item.label}
                          className={`flex items-center gap-1.5 text-[11px] transition-colors ${
                            item.valid
                              ? "text-(--accent)"
                              : "text-gray-500"
                          }`}
                        >

                          <Icon
                            name={
                              item.valid
                                ? "circleCheck"
                                : "circle"
                            }
                            size={13}
                            className="shrink-0"
                          />

                          <span>{item.label}</span>

                        </div>

                      ))}

                    </div>

                  </div>

                  {/* CONFIRM PASSWORD */}

                  <div>

                    <label
                      htmlFor="confirm-password"
                      className="mb-1.5 block text-xs font-semibold"
                    >
                      Confirm password
                    </label>

                    <div className={fieldClass}>

                      <Icon
                        name="lock"
                        size={17}
                        className="shrink-0 text-(--muted)"
                      />

                      <input
                        id="confirm-password"
                        name="confirm-password"
                        type={
                          showConfirm
                            ? "text"
                            : "password"
                        }
                        value={confirmPassword}
                        onChange={(event) => {
                          setConfirmPassword(
                            event.target.value
                          );
                          setError("");
                        }}
                        placeholder="Re-enter your password"
                        autoComplete="new-password"
                        required
                        disabled={loading}
                        aria-invalid={
                          confirmPassword.length > 0 &&
                          !passwordsMatch
                        }
                        className={inputClass}
                      />

                      {passwordsMatch && (
                        <Icon
                          name="check"
                          size={16}
                          className="shrink-0 text-(--accent)"
                        />
                      )}

                      <button
                        type="button"
                        disabled={loading}
                        aria-label={
                          showConfirm
                            ? "Hide confirmation password"
                            : "Show confirmation password"
                        }
                        aria-pressed={showConfirm}
                        onClick={() =>
                          setShowConfirm(
                            (previous) => !previous
                          )
                        }
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-(--muted) hover:bg-(--subtle) hover:text-(--accent)"
                      >

                        <Icon
                          name={
                            showConfirm
                              ? "eyeOff"
                              : "eye"
                          }
                          size={17}
                        />

                      </button>

                    </div>

                    {/* MATCH STATUS */}

                    {confirmPassword.length > 0 && (

                      <p
                        aria-live="polite"
                        className={`mt-1.5 flex items-center gap-1 text-[11px] ${
                          passwordsMatch
                            ? "text-(--accent)"
                            : "text-red-600"
                        }`}
                      >

                        <Icon
                          name={
                            passwordsMatch
                              ? "check"
                              : "alert"
                          }
                          size={13}
                        />

                        {passwordsMatch
                          ? "Passwords match"
                          : "Passwords do not match"}

                      </p>

                    )}

                  </div>

                  {/* SUBMIT BUTTON */}

                  <button
                    type="submit"
                    disabled={!canSubmit}
                    aria-busy={loading}
                    className={primaryButton}
                  >

                    {loading ? (

                      <>

                        <Icon
                          name="loader"
                          size={17}
                          className="animate-spin"
                        />

                        Saving password...

                      </>

                    ) : (

                      <>

                        Save password

                        <Icon
                          name="arrow"
                          size={17}
                          className="text-(--gold)"
                        />

                      </>

                    )}

                  </button>

                </form>

                {/* PRIVACY */}

                <div className="mt-4 flex items-center justify-center gap-1.5">

                  <Icon
                    name="shield"
                    size={14}
                    className="shrink-0 text-(--accent)"
                  />

                  <p className="text-[11px] text-gray-500">
                    Your account. Your privacy.
                  </p>

                </div>

              </>

            )}

          </div>

          {/* TAGLINE */}

          <div className="mt-4 text-center">

            <p className="text-xs font-semibold text-(--accent)">
              Real experiences. Better decisions.
            </p>

            <p className="mt-1 text-[11px] text-gray-400">
              A community built for sellers.
            </p>

          </div>

        </div>

      </section>

      {/* FOOTER */}

      <footer className="relative z-10 px-4 py-3 text-center text-[10px] text-gray-400">

        Consult

        <span className="mx-2">·</span>

        Seller Community

      </footer>

    </main>
  );
}
