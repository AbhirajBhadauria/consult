import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link, { useRouter } from "@/lib/routing";
import { supabase } from "@/lib/supabase";
import ThemeToggle from "@/components/ThemeToggle";

import {
  ArrowLeft,
  Check,
  Plus,
  UserRound,
  Shield,
  LoaderCircle,
} from "lucide-react";

import "./Onboarding.css";

const platforms = [
  "Amazon",
  "Flipkart",
  "Meesho",
  "Shopify",
  "Myntra",
  "Other",
];

const categories = [
  "Fashion",
  "Electronics",
  "Beauty and Personal Care",
  "Home and Kitchen",
  "Food and Grocery",
  "Accessories",
  "Sports and Fitness",
  "Other",
];

export default function OnboardingPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [publicName, setPublicName] = useState("");

  const [selectedPlatforms, setSelectedPlatforms] =
    useState<string[]>([]);

  const [selectedCategories, setSelectedCategories] =
    useState<string[]>([]);

  const [anonymous, setAnonymous] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);

  const complete = Boolean(
    name.trim() &&
    publicName.trim() &&
    selectedPlatforms.length > 0 &&
    selectedCategories.length > 0
  );

  // MULTIPLE PLATFORM SELECTION

  function togglePlatform(value: string) {
    setSelectedPlatforms((previous) =>
      previous.includes(value)
        ? previous.filter((item) => item !== value)
        : [...previous, value]
    );
  }

  // MULTIPLE CATEGORY SELECTION

  function toggleCategory(value: string) {
    setSelectedCategories((previous) =>
      previous.includes(value)
        ? previous.filter((item) => item !== value)
        : [...previous, value]
    );
  }

  // LOAD EXISTING PROFILE

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (!active) return;

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        const { data, error: profileError } =
          await supabase
            .from("profiles")
            .select(
              "full_name,public_name,platform,platforms,category,categories,default_identity"
            )
            .eq("id", user.id)
            .maybeSingle();

        if (!active) return;

        if (profileError) throw profileError;

        if (data) {
          setName(data.full_name || "");
          setPublicName(data.public_name || "");

          setSelectedPlatforms(
            Array.isArray(data.platforms) &&
              data.platforms.length > 0
              ? data.platforms
              : data.platform
                ? [data.platform]
                : []
          );

          setSelectedCategories(
            Array.isArray(data.categories) &&
              data.categories.length > 0
              ? data.categories
              : data.category
                ? [data.category]
                : []
          );

          setAnonymous(
            data.default_identity !== "public"
          );
        }
      } catch (err) {
        if (active) {
          setLoadFailed(true);

          setError(
            typeof err === "object" &&
              err !== null &&
              "message" in err
              ? String(err.message)
              : "Unable to load profile."
          );
        }
      } finally {
        if (active) {
          setInitialLoading(false);
        }
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [router]);

  // SAVE PROFILE

  async function saveProfile(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading || initialLoading || loadFailed) {
      return;
    }

    if (!complete) {
      setError("Please complete all fields.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { error: profileError } =
        await supabase.from("profiles").upsert(
          {
            id: user.id,

            full_name: name.trim(),
            public_name: publicName.trim(),

            platform: selectedPlatforms[0],
            platforms: selectedPlatforms,

            category: selectedCategories[0],
            categories: selectedCategories,

            default_identity: anonymous
              ? "anonymous"
              : "public",
          },
          {
            onConflict: "id",
          }
        );

      if (profileError) throw profileError;

      router.replace("/home");
    } catch (err) {
      setError(
        typeof err === "object" &&
          err !== null &&
          "message" in err
          ? String(err.message)
          : "Unable to save profile."
      );
    } finally {
      setLoading(false);
    }
  }

  // PROFILE AVATAR

  const initials = (
    publicName.trim() ||
    name.trim() ||
    "Seller"
  )
    .split(/\s+/)
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="ob-page">

      {/* HEADER */}

      <header className="ob-header">
        <div className="ob-header-inner">

          <Link href="/home" className="ob-brand">
            consult<span>.</span>
          </Link>

          <ThemeToggle />

        </div>
      </header>

      {/* MAIN CONTENT */}

      <main className="ob-main">

        <Link href="/home" className="ob-back">
          <ArrowLeft size={16} />
          Back to home
        </Link>

        <div className="ob-heading">

          <div>
            <h1>Your profile</h1>

            <p>
              Manage your seller identity and preferences.
            </p>
          </div>

          <div className="ob-avatar">
            {initials}
          </div>

        </div>

        {/* ERROR MESSAGE */}

        {error && (
          <div className="ob-error" role="alert">
            {error}
          </div>
        )}

        {/* LOADING */}

        {initialLoading ? (

          <div className="ob-loading">

            <LoaderCircle
              size={24}
              className="animate-spin"
            />

            Loading profile...

          </div>

        ) : (

          <form onSubmit={saveProfile}>

            <fieldset
              className="ob-form"
              disabled={loading || loadFailed}
            >

              <div className="ob-columns">

                {/* PERSONAL INFORMATION */}

                <section className="ob-section">

                  <h2>Personal information</h2>

                  <div className="ob-field">

                    <label htmlFor="full-name">
                      Full name
                    </label>

                    <input
                      id="full-name"
                      value={name}
                      onChange={(e) =>
                        setName(e.target.value)
                      }
                      placeholder="Your full name"
                      autoComplete="name"
                      required
                    />

                  </div>

                  <div className="ob-field">

                    <label htmlFor="display-name">
                      Public display name
                    </label>

                    <input
                      id="display-name"
                      value={publicName}
                      onChange={(e) =>
                        setPublicName(e.target.value)
                      }
                      placeholder="Your display name"
                      required
                    />

                    <small>
                      Visible when you post publicly.
                    </small>

                  </div>

                </section>

                {/* BUSINESS INFORMATION */}

                <section className="ob-section">

                  <h2>Business information</h2>

                  {/* SELLING PLATFORMS */}

                  <div className="ob-field">

                    <label id="platform-label">
                      Selling platforms
                    </label>

                    <small>
                      Select all platforms you sell on.
                    </small>

                    <div
                      className="ob-platforms"
                      role="group"
                      aria-labelledby="platform-label"
                    >

                      {Array.from(
                        new Set([
                          ...platforms,
                          ...selectedPlatforms,
                        ])
                      ).map((item) => {

                        const selected =
                          selectedPlatforms.includes(item);

                        return (
                          <button
                            key={item}
                            type="button"
                            aria-pressed={selected}
                            onClick={() =>
                              togglePlatform(item)
                            }
                            className={`ob-chip ${
                              selected ? "selected" : ""
                            }`}
                          >

                            {selected ? (
                              <Check size={15} />
                            ) : (
                              <Plus size={15} />
                            )}

                            {item}

                          </button>
                        );
                      })}

                    </div>

                    <small>
                      {selectedPlatforms.length} selected
                    </small>

                  </div>

                  {/* PRODUCT CATEGORIES */}

                  <div className="ob-field">

                    <label id="category-label">
                      Product categories
                    </label>

                    <small>
                      Select all categories you sell in.
                    </small>

                    <div
                      className="ob-platforms"
                      role="group"
                      aria-labelledby="category-label"
                    >

                      {Array.from(
                        new Set([
                          ...categories,
                          ...selectedCategories,
                        ])
                      ).map((item) => {

                        const selected =
                          selectedCategories.includes(item);

                        return (
                          <button
                            key={item}
                            type="button"
                            aria-pressed={selected}
                            onClick={() =>
                              toggleCategory(item)
                            }
                            className={`ob-chip ${
                              selected ? "selected" : ""
                            }`}
                          >

                            {selected ? (
                              <Check size={15} />
                            ) : (
                              <Plus size={15} />
                            )}

                            {item}

                          </button>
                        );
                      })}

                    </div>

                    <small>
                      {selectedCategories.length} selected
                    </small>

                  </div>

                </section>

              </div>

              {/* POSTING IDENTITY */}

              <section className="ob-section ob-identity-section">

                <h2>Posting identity</h2>

                <p className="ob-muted">
                  Choose your default posting identity.
                </p>

                <div className="ob-identities">

                  {/* PUBLIC */}

                  <button
                    type="button"
                    aria-pressed={!anonymous}
                    onClick={() => setAnonymous(false)}
                    className={`ob-identity ${
                      !anonymous ? "selected" : ""
                    }`}
                  >

                    <UserRound size={22} />

                    <div>

                      <strong>Public</strong>

                      <small>
                        Use your display name
                      </small>

                    </div>

                    {!anonymous && <Check size={18} />}

                  </button>

                  {/* ANONYMOUS */}

                  <button
                    type="button"
                    aria-pressed={anonymous}
                    onClick={() => setAnonymous(true)}
                    className={`ob-identity ${
                      anonymous ? "selected" : ""
                    }`}
                  >

                    <Shield size={22} />

                    <div>

                      <strong>Anonymous</strong>

                      <small>
                        Hide your display name
                      </small>

                    </div>

                    {anonymous && <Check size={18} />}

                  </button>

                </div>

              </section>

              {/* SAVE PROFILE */}

              <div className="ob-footer">

                <span>
                  You can update your preferences anytime.
                </span>

                <button
                  type="submit"
                  className="ob-save"
                  disabled={
                    !complete || loading || loadFailed
                  }
                >

                  {loading && (
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                  )}

                  {loading ? "Saving..." : "Save profile"}

                </button>

              </div>

            </fieldset>

          </form>

        )}

      </main>

    </div>
  );
}