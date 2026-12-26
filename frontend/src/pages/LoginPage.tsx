import { useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "@/lib/routing";
import { useRouter } from "@/lib/routing";
import { supabase } from "@/lib/supabase";

// NATIVE SVG ICONS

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
    mail:
      "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M22 6l-10 7L2 6",

    lock:
      "M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z M7 11V7a5 5 0 0 1 10 0v4",

    eye:
      "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",

    eyeOff:
      "M3 3l18 18 M10.6 10.6a2 2 0 0 0 2.8 2.8 M9 5.4A11 11 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3 3.7 M6 6.5C3.4 8.6 2 12 2 12s3.6 7 10 7a10 10 0 0 0 4-.8",

    arrow:
      "M5 12h14 M12 5l7 7-7 7",

    external:
      "M7 17 17 7 M7 7h10v10",

    shield:
      "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11 M9 12l2 2 4-4",

    alert:
      "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 8v4 M12 16h.01",

    loader:
      "M12 2a10 10 0 1 1-10 10",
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
      <path d={paths[name] || paths.arrow} />
    </svg>
  );
}

// LOGIN PAGE

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const loginLock = useRef(false);

  // LOGIN FUNCTION

  async function handleLogin(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loginLock.current) return;

    setError("");

    const cleanEmail =
      email.trim().toLowerCase();

    const validEmail =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        cleanEmail
      );

    if (!validEmail) {
      setError(
        "Please enter a valid email address."
      );
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    loginLock.current = true;
    setLoading(true);

    try {
      // AUTHENTICATE USER

      const { data, error: authError } =
        await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

      if (authError || !data.user) {
        setError(
          "Unable to sign in. Check your email and password."
        );
        return;
      }

      // CHECK SELLER PROFILE

      const {
        data: profile,
        error: profileError,
      } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profileError) {
        setError(
          "Signed in, but unable to load your profile. Please try again."
        );
        return;
      }

      // REDIRECT USER

      router.replace(
        profile ? "/home" : "/onboarding"
      );

      router.refresh();

    } catch {
      setError(
        "Something went wrong. Please try again."
      );

    } finally {
      loginLock.current = false;
      setLoading(false);
    }
  }

  // INTERFACE

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-(--subtle) text-(--foreground)">

      {/* BACKGROUND DECORATION */}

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
          <span className="text-(--accent)">
            .
          </span>
        </Link>

        <div className="flex items-center gap-2">

          <span className="hidden text-xs text-gray-500 sm:inline">
            New here?
          </span>

          <Link
            href="/signup"
            className="inline-flex items-center gap-1.5 rounded-full border border-(--border) bg-(--surface) px-4 py-2 text-xs font-semibold transition hover:border-(--accent) hover:bg-(--subtle)"
          >
            Sign up

            <Icon
              name="external"
              size={13}
            />
          </Link>

        </div>

      </header>

      {/* CENTER CONTENT */}

      <section className="relative z-10 flex flex-1 items-center justify-center px-4 py-6">

        <div className="w-full max-w-[410px]">

          {/* LOGIN CARD */}

          <div className="rounded-xl border border-(--border) bg-(--surface) p-6 shadow-[0_8px_40px_rgba(16,46,37,0.05)] sm:p-8">

            {/* WELCOME ICON */}

            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-(--subtle) text-(--accent)">

              <Icon
                name="arrow"
                size={23}
              />

            </div>

            {/* HEADING */}

            <h1 className="text-[30px] font-bold leading-tight tracking-[-0.04em]">
              Welcome back.
            </h1>

            <p className="mt-1.5 text-xs leading-5 text-gray-500 sm:text-sm">
              Good to have you back in the community.
            </p>

            {/* ERROR MESSAGE */}

            {error && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700"
              >

                <Icon
                  name="alert"
                  size={16}
                  className="mt-0.5 shrink-0"
                />

                <p>{error}</p>

              </div>
            )}

            {/* LOGIN FORM */}

            <form
              onSubmit={handleLogin}
              className="mt-6 space-y-4"
            >

              {/* EMAIL FIELD */}

              <div>

                <label
                  htmlFor="email"
                  className="mb-1.5 block text-xs font-semibold"
                >
                  Email address
                </label>

                <div className="flex items-center gap-3 rounded-xl border border-(--border) bg-(--subtle) px-3.5 transition focus-within:border-(--accent) focus-within:bg-(--surface) focus-within:ring-2 focus-within:ring-(--accent)/10">

                  <Icon
                    name="mail"
                    size={17}
                    className="shrink-0 text-(--muted)"
                  />

                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setError("");
                    }}
                    placeholder="you@example.com"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={254}
                    required
                    disabled={loading}
                    className="h-12 w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-gray-400 disabled:opacity-60"
                  />

                </div>

              </div>

              {/* PASSWORD FIELD */}

              <div>

                <div className="mb-1.5 flex items-center justify-between gap-2">

                  <label
                    htmlFor="password"
                    className="text-xs font-semibold"
                  >
                    Password
                  </label>

                  <Link
                    href="/forgot-password"
                    className="text-[11px] font-semibold text-(--accent) hover:underline"
                  >
                    Forgot password?
                  </Link>

                </div>

                <div className="flex items-center gap-3 rounded-xl border border-(--border) bg-(--subtle) px-3.5 transition focus-within:border-(--accent) focus-within:bg-(--surface) focus-within:ring-2 focus-within:ring-(--accent)/10">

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
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    disabled={loading}
                    className="h-12 w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-gray-400 disabled:opacity-60"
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
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-(--muted) transition hover:bg-(--subtle) hover:text-(--accent) disabled:opacity-50"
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

              {/* SIGN IN BUTTON */}

              <button
                type="submit"
                disabled={loading}
                aria-busy={loading}
                className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-(--ink) text-sm font-semibold text-white transition hover:bg-(--ink) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#34785a] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >

                {loading ? (

                  <>

                    <Icon
                      name="loader"
                      size={17}
                      className="animate-spin"
                    />

                    Signing in...

                  </>

                ) : (

                  <>

                    Sign in

                    <Icon
                      name="arrow"
                      size={17}
                      className="text-(--gold) transition-transform group-"
                    />

                  </>

                )}

              </button>

            </form>

            {/* DIVIDER */}

            <div className="my-5 flex items-center gap-3">

              <div className="h-px flex-1 bg-(--subtle)" />

              <span className="text-[11px] text-gray-400">
                New to Consult?
              </span>

              <div className="h-px flex-1 bg-(--subtle)" />

            </div>

            {/* CREATE ACCOUNT */}

            <Link
              href="/signup"
              className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-(--subtle) text-sm font-bold text-(--foreground) transition hover:bg-[#c5e969] active:scale-[0.99]"
            >

              Create an account

              <Icon
                name="arrow"
                size={16}
                className="transition-transform group-"
              />

            </Link>

            {/* PRIVACY MESSAGE */}

            <div className="mt-5 flex items-center justify-center gap-1.5">

              <Icon
                name="shield"
                size={14}
                className="shrink-0 text-(--accent)"
              />

              <p className="text-[11px] text-gray-500">
                Your privacy comes first.
              </p>

            </div>

          </div>

          {/* BRAND TAGLINE */}

          <div className="mt-5 text-center">

            <p className="text-xs font-semibold tracking-tight text-(--accent)">
              Real experiences. Better decisions.
            </p>

            <p className="mt-1.5 text-[11px] text-gray-400">
              A community built for sellers.
            </p>

          </div>

        </div>

      </section>

      {/* FOOTER */}

      <footer className="relative z-10 px-4 py-4 text-center">

        <p className="text-[10px] text-gray-400">

        © {new Date().getFullYear()} Consult

          <span className="mx-2">·</span>

          Seller Community

        </p>

      </footer>

    </main>
  );
}
