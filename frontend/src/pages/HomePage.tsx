import { useEffect, useState } from "react";
import Link, { useRouter } from "@/lib/routing";
import {
  Plus,
  Settings,
  Moon,
  Sun,
  LogOut,
  UserRound,
  ArrowLeft,
  ChevronRight,
  LoaderCircle,
} from "lucide-react";

import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import NotificationBell from "@/components/NotificationBell";
import MatchedQuestions from "@/components/MatchedQuestions";

type Feed = "to_answer" | "like_you";

export default function HomePage() {
  const router = useRouter();
  const { dark, toggleTheme } = useTheme();

  const [feed, setFeed] = useState<Feed>("to_answer");
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (!active) return;

        if (authError) throw authError;

        if (!user) {
          router.replace("/login");
          return;
        }

        const { data, error: profileError } =
          await supabase
            .from("profiles")
            .select("id")
            .eq("id", user.id)
            .maybeSingle();

        if (!active) return;

        if (profileError) throw profileError;

        if (!data) {
          router.replace("/onboarding");
          return;
        }

        setLoading(false);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your profile."
        );

        setLoading(false);
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [router, retry]);

  async function logout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setError("");

    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      router.replace("/login");
    } catch {
      setError("Unable to log out. Please try again.");
      setLoggingOut(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoaderCircle
          size={24}
          className="animate-spin text-(--muted)"
        />
      </div>
    );
  }

  if (error && !settings) {
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <p>{error}</p>

        <button
          className="btn-primary mt-4"
          onClick={() => {
            setError("");
            setLoading(true);
            setRetry((value) => value + 1);
          }}
        >
          Try again
        </button>

        <Link
          href="/login"
          className="btn-secondary mt-4 ml-2"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="consult-home">

      {/* MINIMAL HEADER */}

      <header className="consult-header">
        <div className="consult-header-inner">

          <Link
            href="/home"
            onClick={() => setSettings(false)}
            className="consult-brand"
          >
            consult<span>.</span>
          </Link>

          <div className="consult-header-actions">

            <NotificationBell />

            <button
              className="consult-icon-button"
              onClick={toggleTheme}
              aria-label="Change theme"
              title="Change theme"
            >
              {dark ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            <button
              className="consult-icon-button"
              onClick={() => setSettings(!settings)}
              aria-label="Settings"
              title="Settings"
            >
              <Settings size={20} />
            </button>

          </div>
        </div>
      </header>

      <main className="consult-main">

        {settings ? (

          /* SETTINGS SCREEN */

          <section>

            <button
              className="consult-back"
              onClick={() => {
                setSettings(false);
                setError("");
              }}
            >
              <ArrowLeft size={18} />
              Back to feed
            </button>

            <h1 className="consult-heading">
              Settings
            </h1>

            <p className="consult-description">
              Manage your account and preferences.
            </p>

            <div className="consult-settings">

              <Link
                href="/onboarding"
                className="consult-setting-row"
              >
                <UserRound size={20} />

                <div className="flex-1">
                  <strong>My profile</strong>
                  <p>Edit your seller information and identity</p>
                </div>

                <ChevronRight size={17} />
              </Link>

              <button
                className="consult-setting-row"
                onClick={toggleTheme}
              >
                {dark ? <Sun size={20} /> : <Moon size={20} />}

                <div className="flex-1 text-left">
                  <strong>Appearance</strong>
                  <p>{dark ? "Dark mode" : "Light mode"}</p>
                </div>

                <ChevronRight size={17} />
              </button>

              <button
                className="consult-setting-row consult-logout"
                onClick={logout}
                disabled={loggingOut}
              >
                <LogOut size={20} />

                <div className="flex-1 text-left">
                  <strong>
                    {loggingOut ? "Logging out..." : "Log out"}
                  </strong>
                  <p>Sign out of your account</p>
                </div>
              </button>

            </div>

            {error && (
              <p role="alert" className="mt-4 text-sm text-red-500">
                {error}
              </p>
            )}

          </section>

        ) : (

          /* COMMUNITY FEED */

          <section>

            <div className="consult-feed-heading">

              <div>
                <h1 className="consult-heading">
                  Your feed
                </h1>

                <p className="consult-description">
                  Connect with fellow sellers.
                </p>
              </div>

              <Link
                href="/ask"
                className="consult-ask-button"
              >
                <Plus size={18} />
                Ask question
              </Link>

            </div>

            <div className="consult-tabs">

              <button
                className={feed === "to_answer" ? "active" : ""}
                aria-pressed={feed === "to_answer"}
                onClick={() => setFeed("to_answer")}
              >
                To Answer
              </button>

              <button
                className={feed === "like_you" ? "active" : ""}
                aria-pressed={feed === "like_you"}
                onClick={() => setFeed("like_you")}
              >
                Like You
              </button>

            </div>

            <div className="consult-feed">
              <MatchedQuestions
                key={feed}
                feed={feed}
              />
            </div>

          </section>

        )}

      </main>
    </div>
  );
}