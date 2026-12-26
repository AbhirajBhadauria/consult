import VoiceDictation from "@/components/VoiceDictation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import { apiFetch } from "@/lib/api";
import { supabase } from "@/lib/supabase";

import { useRouter } from "@/lib/routing";
import Link from "@/lib/routing";

import ThemeToggle from "@/components/ThemeToggle";
import SimilarQuestions from "@/components/SimilarQuestions";
import AudioRecorder from "../components/AudioRecorder";
import QuestionMultiSelect from "../components/QuestionMultiSelect";
import "./AskPage.css";

const AI_ENDPOINT = "/api/ai/improve";
const REVIEW_ENDPOINT = "/api/questions/review";

const platforms = [
  "Meesho",
  "Amazon",
  "Flipkart",
  "Shopify",
  "Other",
  "Myntra",
  "Instagram",
  "Own Website",
];

const topics = [
  "Shipping",
  "Returns and RTO",
  "Payments",
  "GST and Tax",
  "Product Listing",
  "Marketing",
  "Account Issues",
  "Other",
];

type Identity = "public" | "anonymous";

type Mode = "write" | "preview" | "ai";

type PrivacyMode = "open" | "masked" | "very_masked";

type AIResult = {
  title: string;
  description: string;
  platform: string;
  topic: string;
  clarifications: string[];
};

type QuestionReview = {
  review_id: string;
  title: string;
  description: string;
  expires_at: string;
  platforms: string[];
  topics: string[];
  warning?: string | null;
  aiApplied?: boolean;
};

const selectClass =
  "max-w-full rounded-lg border border-(--border) bg-(--surface) px-3 py-2 text-xs font-medium outline-none focus:border-(--accent) disabled:opacity-50";

// Remove common private information

function maskPrivateInfo(value: string): string {
  return value
    .replace(
      /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
      "[email removed]"
    )
    .replace(
      /(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g,
      "[phone removed]"
    );
}

// Validate the server-approved selections in their original order.
function sameSelections(actual: unknown, expected: string[]): actual is string[] {
  return (
    Array.isArray(actual) &&
    actual.length === expected.length &&
    actual.every((item, index) => item === expected[index])
  );
}

// Main component

export default function AskPage() {
  const router = useRouter();

  // Question fields

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedPlatforms, setSelectedPlatforms] =
    useState<string[]>([]);
  const [selectedTopics, setSelectedTopics] =
    useState<string[]>([]);

  // Primary values for legacy consumers.
  const platform = selectedPlatforms[0] || "";
  const topic = selectedTopics[0] || "";

  // User profile

  const [identity, setIdentity] =
    useState<Identity>("anonymous");

  const [publicName, setPublicName] =
    useState("Seller");

  const [anonymousName, setAnonymousName] =
    useState("Anonymous Seller");

  // Page states

  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const [mode, setMode] =
    useState<Mode>("write");

  // Privacy review states

  const [reviewed, setReviewed] = useState(false);

  const [privacy, setPrivacy] =
    useState<PrivacyMode>("masked");

  const [review, setReview] =
    useState<QuestionReview | null>(null);

  const [reviewLoading, setReviewLoading] =
    useState(false);

  const [reviewExpired, setReviewExpired] =
    useState(false);

  // AI states

  const [aiQuestion, setAiQuestion] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState("");

  const [suggestion, setSuggestion] =
    useState<AIResult | null>(null);

  const busy =
    loading || aiLoading || reviewLoading;

  // Load seller profile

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

        const { data, error } = await supabase
          .from("profiles")
          .select(
            "public_name,anonymous_name,default_identity,platform"
          )
          .eq("id", user.id)
          .maybeSingle();

        if (!active) return;

        if (error) {
          setMessage(error.message);
          return;
        }

        if (!data) {
          router.replace("/onboarding");
          return;
        }

        setPublicName(
          data.public_name || "Seller"
        );

        setAnonymousName(
          data.anonymous_name || "Anonymous Seller"
        );

        setIdentity(
          data.default_identity === "public"
            ? "public"
            : "anonymous"
        );

        setSelectedPlatforms((previous) =>
          previous.length > 0
            ? previous
            : platforms.includes(data.platform || "")
              ? [data.platform as string]
              : []
        );

        setReady(true);

      } catch {
        if (active) {
          setMessage("Unable to load your profile.");
        }
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [router]);

  // Track privacy review expiration

  useEffect(() => {
    if (!review) return;

    const remaining =
      new Date(review.expires_at).getTime() -
      Date.now();

    if (
      !Number.isFinite(remaining) ||
      remaining <= 0
    ) {
      setReviewExpired(true);
      setReviewed(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setReviewExpired(true);
      setReviewed(false);
    }, remaining);

    return () => {
      window.clearTimeout(timer);
    };
  }, [review]);

  // Derived values

  const displayName =
    identity === "public"
      ? publicName
      : anonymousName;

  const hasPrivateInfo =
    maskPrivateInfo(title) !== title ||
    maskPrivateInfo(description) !== description;

  const validQuestion =
    title.trim().length >= 5 &&
    title.length <= 150 &&
    description.trim().length >= 10 &&
    description.length <= 5000 &&
    selectedPlatforms.length > 0 &&
    selectedTopics.length > 0 &&
    selectedPlatforms.every((item) => platforms.includes(item)) &&
    selectedTopics.every((item) => topics.includes(item));

  const canGenerateReview =
    ready &&
    !busy &&
    mode !== "ai" &&
    validQuestion;

  const canPost =
    canGenerateReview &&
    reviewed &&
    !!review &&
    sameSelections(review.platforms, selectedPlatforms) &&
    sameSelections(review.topics, selectedTopics) &&
    !reviewExpired &&
    new Date(review.expires_at).getTime() >
      Date.now();

  // Reset privacy review when question changes

  function resetReview() {
    setReviewed(false);
    setReview(null);
    setReviewExpired(false);
    setMessage("");
  }

  function removePrivateInfo() {
    setTitle(
      maskPrivateInfo(title).slice(0, 150)
    );

    setDescription(
      maskPrivateInfo(description).slice(0, 5000)
    );

    resetReview();
  }

  // Switch editor mode

  function changeMode(nextMode: Mode) {
    if (busy) return;

    if (nextMode === "ai" && !aiQuestion) {
      setAiQuestion(
        [title, description]
          .filter(Boolean)
          .join("\n\n")
          .slice(0, 3000)
      );
    }

    setMode(nextMode);
  }

  // Improve question using Gemini

  async function improveQuestion() {
    if (!ready || busy) return;

    const question =
      maskPrivateInfo(aiQuestion.trim());

    if (
      question.length < 10 ||
      question.length > 3000
    ) {
      setAiMessage(
        "Enter a question of 10–3000 characters."
      );
      return;
    }

    setAiLoading(true);
    setAiMessage("");
    setSuggestion(null);

    try {
      const response = await apiFetch(
        AI_ENDPOINT,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            question,
          }),
        }
      );

      const data = await response
        .json()
        .catch(() => null);

      if (!response.ok) {
        setAiMessage(
          typeof data?.error === "string"
            ? data.error
            : "Unable to improve your question."
        );
        return;
      }

      if (
        !data ||
        typeof data.title !== "string" ||
        typeof data.description !== "string" ||
        !platforms.includes(data.platform) ||
        !topics.includes(data.topic)
      ) {
        setAiMessage("Invalid AI response.");
        return;
      }

      const result: AIResult = {
        title: data.title,
        description: data.description,
        platform: data.platform,
        topic: data.topic,

        clarifications: Array.isArray(
          data.clarifications
        )
          ? data.clarifications
              .filter(
                (item: unknown): item is string =>
                  typeof item === "string"
              )
              .slice(0, 2)
          : [],
      };

      setSuggestion(result);

    } catch {
      setAiMessage(
        "Unable to connect to Consult AI."
      );
    } finally {
      setAiLoading(false);
    }
  }

  // Apply AI suggestion

  function applySuggestion() {
    if (!suggestion || busy) return;

    setTitle(
      maskPrivateInfo(suggestion.title)
        .slice(0, 150)
    );

    setDescription(
      maskPrivateInfo(suggestion.description)
        .slice(0, 5000)
    );

    // Retain existing selections when accepting an AI suggestion.
    setSelectedPlatforms((previous) =>
      [...new Set([...previous, suggestion.platform])]
    );
    setSelectedTopics((previous) =>
      [...new Set([...previous, suggestion.topic])]
    );

    setSuggestion(null);
    setAiMessage("");
    setMode("write");

    resetReview();
  }

  // Generate secure privacy review

  async function generateReview() {
    if (!canGenerateReview) return;

    setReviewed(false);
    setReview(null);
    setReviewExpired(false);
    setReviewLoading(true);
    setMessage("");

    try {
      const response = await apiFetch(
        REVIEW_ENDPOINT,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            title: title.trim(),
            description: description.trim(),
            platforms: selectedPlatforms,
            topics: selectedTopics,
            identity,
            mode: privacy,
          }),
        }
      );

      const data = await response
        .json()
        .catch(() => null);

      if (!response.ok) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Unable to generate privacy preview."
        );
      }

      if (
        !data ||
        typeof data.review_id !== "string" ||
        typeof data.title !== "string" ||
        typeof data.description !== "string" ||
        typeof data.expires_at !== "string" ||
        !Number.isFinite(
          new Date(data.expires_at).getTime()
        )
      ) {
        throw new Error(
          "Invalid privacy review response."
        );
      }

      if (
        new Date(data.expires_at).getTime() <=
        Date.now()
      ) {
        throw new Error(
          "Privacy preview expired. Generate it again."
        );
      }

      if (
        !sameSelections(data.platforms, selectedPlatforms) ||
        !sameSelections(data.topics, selectedTopics)
      ) {
        throw new Error(
          "Question selections do not match the privacy review. Generate it again."
        );
      }

      setReview({
        review_id: data.review_id,
        platforms: [...data.platforms],
        topics: [...data.topics],
        title: data.title,
        description: data.description,
        expires_at: data.expires_at,

        warning:
          typeof data.warning === "string"
            ? data.warning
            : null,

        aiApplied: data.aiApplied === true,
      });

    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Privacy review failed."
      );
    } finally {
      setReviewLoading(false);
    }
  }

  // Publish reviewed question

  async function postQuestion(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (busy || !ready) return;

    if (!canPost || !review) {
      setMessage(
        "Complete your question and approve the privacy preview."
      );
      return;
    }

    if (
      new Date(review.expires_at).getTime() <=
      Date.now()
    ) {
      setReviewExpired(true);
      setReviewed(false);

      setMessage(
        "Privacy preview expired. Generate it again."
      );

      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const { data, error } =
        await supabase.rpc(
          "publish_reviewed_question",
          {
            p_review_id: review.review_id,
            p_approved: true,
          }
        );

      if (error) {
        setMessage(error.message);
        return;
      }

      if (
        typeof data !== "string" ||
        !data
      ) {
        setMessage(
          "No question ID returned. Check your feed before retrying."
        );
        return;
      }

      router.push(`/thread/${data}`);

    } catch {
      setMessage(
        "Unable to confirm publication. Check your community feed."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ask-page">

      {/* Header */}

      <header className="ask-header">
        <div className="ask-header-inner">

          <Link
            href="/home"
            className="ask-brand"
          >
            consult<span>.</span>
          </Link>

          <ThemeToggle />

        </div>
      </header>

      <div className="mx-auto w-full max-w-3xl text-(--foreground)">

        {/* Page heading */}

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">

          <div>

            <Link
              href="/home"
              className="text-xs text-(--muted) hover:text-(--foreground)"
            >
              ← Back to home
            </Link>

            <h1 className="mt-1 text-2xl font-bold tracking-tight">
              Ask a question
            </h1>

          </div>

        </div>

        {/* Profile loading */}

        {!ready ? (

          <div className="rounded-xl border border-(--border) bg-(--surface) p-6 text-center">

            {message ? (
              <>
                <p
                  role="alert"
                  className="text-sm text-red-600"
                >
                  {message}
                </p>

                <button
                  type="button"
                  onClick={() =>
                    window.location.reload()
                  }
                  className="mt-2 text-xs font-semibold text-(--accent)"
                >
                  Try again
                </button>
              </>
            ) : (
              <>
                <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-(--border) border-t-[#34785a]" />

                <p className="mt-2 text-xs text-(--muted)">
                  Loading your profile...
                </p>
              </>
            )}

          </div>

        ) : (

          <form
            onSubmit={postQuestion}
            className="overflow-hidden rounded-xl border border-(--border) bg-(--surface)"
          >

            {/* User identity */}

            <div className="flex flex-wrap items-center gap-2 px-4 py-3">

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-(--subtle) text-sm font-bold">

                {identity === "anonymous" ? (
                  <svg
                    width="19"
                    height="19"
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
                  displayName.charAt(0).toUpperCase()
                )}

              </div>

              <div className="min-w-0 flex-1">

                <p className="break-words text-sm font-semibold">
                  {displayName}
                </p>

                <p className="text-[11px] text-(--muted)">
                  Consult community
                </p>

              </div>

              <select
                aria-label="Posting identity"
                value={identity}
                disabled={busy}

                onChange={(e) => {
                  setIdentity(
                    e.target.value === "public"
                      ? "public"
                      : "anonymous"
                  );

                  resetReview();
                }}

                className={selectClass}
              >

                <option value="anonymous">
                  Anonymous
                </option>

                <option value="public">
                  Public name
                </option>

              </select>

            </div>

            {/* Editor tabs */}

            <div className="flex items-center gap-1 border-b border-(--border) px-4 pb-2">

              <button
                type="button"
                disabled={busy}
                aria-pressed={mode === "write"}
                onClick={() => changeMode("write")}

                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  mode === "write"
                    ? "bg-(--subtle) text-(--foreground)"
                    : "text-(--muted) hover:bg-(--subtle)"
                }`}
              >
                Write
              </button>

              <button
                type="button"
                disabled={busy}
                aria-pressed={mode === "preview"}
                onClick={() => changeMode("preview")}

                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  mode === "preview"
                    ? "bg-(--subtle) text-(--foreground)"
                    : "text-(--muted) hover:bg-(--subtle)"
                }`}
              >
                Preview
              </button>

              <button
                type="button"
                disabled={busy}
                aria-pressed={mode === "ai"}
                onClick={() => changeMode("ai")}

                className={`ml-auto rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  mode === "ai"
                    ? "bg-(--ink) text-white"
                    : "bg-(--subtle) text-(--foreground) hover:bg-(--subtle)"
                }`}
              >
                ✦ Ask with AI
              </button>

            </div>

            {/* Main content */}

            <div className="space-y-3 p-4">

              {/* Write mode */}

              {mode === "write" && (

                <div className="overflow-hidden rounded-lg border border-(--border) focus-within:border-(--accent)">

                  <div className="px-3 pt-3">

                    <input
                      aria-label="Question title"
                      required
                      minLength={5}
                      maxLength={150}

                      value={title}
                      disabled={busy}

                      onChange={(e) => {
                        setTitle(e.target.value);
                        resetReview();
                      }}

                      placeholder="What is your question?"

                      className="w-full bg-transparent text-lg font-semibold tracking-tight outline-none placeholder:text-(--muted)"
                    />

                    <p className="mt-1 text-right text-[10px] text-(--muted)">
                      {title.length}/150
                    </p>

                  </div>

                  <div className="mx-3 my-2 border-t border-(--border)" />

                  <textarea
                    aria-label="Question description"
                    required
                    minLength={10}
                    maxLength={5000}
                    rows={5}

                    value={description}
                    disabled={busy}

                    onChange={(e) => {
                      setDescription(e.target.value);
                      resetReview();
                    }}

                    placeholder="Explain your problem and add relevant details..."

                    className="block w-full resize-y bg-transparent px-3 py-1 text-sm leading-6 outline-none placeholder:text-(--muted)"
                  />


<VoiceDictation
  disabled={busy}
  onTranscript={(text) => {
    setDescription((previous) =>
      [previous, text]
        .filter(Boolean)
        .join("\n")
        .slice(0, 5000)
    );
    resetReview();
  }}
/>



                  {/* Writing tools */}

                  <div className="flex flex-wrap items-center gap-2 border-t border-(--border) bg-(--subtle) px-3 py-1.5">

                    <button
                      type="button"
                      disabled={busy}

                      onClick={() => {
                        setDescription((previous) =>
                          (previous + "\n• ")
                            .slice(0, 5000)
                        );

                        resetReview();
                      }}

                      className="rounded px-2 py-1 text-xs font-semibold text-(--muted) hover:bg-(--subtle)"
                    >
                      • List
                    </button>

                    <button
                      type="button"
                      disabled={busy}

                      onClick={() => {
                        setDescription((previous) =>
                          (
                            previous +
                            "\n\nWhat I have tried:\n"
                          ).slice(0, 5000)
                        );

                        resetReview();
                      }}

                      className="rounded px-2 py-1 text-xs text-(--muted) hover:bg-(--subtle)"
                    >
                      + Context
                    </button>

                    <span className="ml-auto text-[10px] text-(--muted)">
                      {description.length}/5000
                    </span>

                  </div>

                </div>

              )}

              {/* Preview mode */}

              {mode === "preview" && (

                <div className="min-h-44 rounded-lg border border-(--border) p-3">

                  <div className="mb-2 flex flex-wrap gap-1.5">

                    {selectedPlatforms.map((item) => (
                      <span key={`platform-${item}`} className="rounded-full bg-(--subtle) px-2 py-1 text-[10px] font-medium">
                        {item}
                      </span>
                    ))}

                    {selectedTopics.map((item) => (
                      <span key={`topic-${item}`} className="rounded-full bg-(--subtle) px-2 py-1 text-[10px] text-(--muted)">
                        {item}
                      </span>
                    ))}

                  </div>

                  <h2 className="break-words text-lg font-bold">
                    {title || "Your question title"}
                  </h2>

                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-(--muted)">
                    {description ||
                      "Your description appears here."}
                  </p>

                  <p className="mt-3 border-t border-(--border) pt-2 text-[10px] text-(--muted)">
                    Preview · Not published yet
                  </p>

                </div>

              )}

              {/* AI mode */}

              {mode === "ai" && (

                <div className="space-y-2">

                  <div className="flex flex-wrap items-center justify-between gap-1">

                    <h2 className="text-sm font-semibold">
                      ✦ Consult AI
                    </h2>

                    <span className="text-[10px] text-(--muted)">
                      English · Hindi · Hinglish
                    </span>

                  </div>

                  <textarea
                    aria-label="Question for AI"
                    rows={4}
                    maxLength={3000}

                    value={aiQuestion}
                    disabled={busy}

                    onChange={(e) => {
                      setAiQuestion(e.target.value);
                      setSuggestion(null);
                      setAiMessage("");
                    }}

                    placeholder="Describe your problem naturally. Avoid sharing private information..."

                    className="block w-full resize-y rounded-lg border border-(--border) bg-(--subtle) p-3 text-sm leading-6 outline-none focus:border-(--accent)"
                  />


<VoiceDictation
  disabled={busy}
  onTranscript={(text) => {
    setAiQuestion((previous) =>
      [previous, text]
        .filter(Boolean)
        .join(" ")
        .slice(0, 3000)
    );
    setSuggestion(null);
    setAiMessage("");
  }}
/>



                  {/* Voice recording */}

                  <AudioRecorder
                    disabled={busy}

                    onTranscript={(text: string) => {
                      setAiQuestion((previous) =>
                        (previous + " " + text)
                          .trim()
                          .slice(0, 3000)
                      );

                      setSuggestion(null);
                      setAiMessage("");
                    }}
                  />

                  <div className="flex items-center justify-between gap-2">

                    <span className="text-[10px] text-(--muted)">
                      {aiQuestion.length}/3000
                    </span>

                    <button
                      type="button"

                      disabled={
                        busy ||
                        aiQuestion.trim().length < 10
                      }

                      onClick={improveQuestion}

                      className="flex items-center gap-2 rounded-full bg-(--ink) px-4 py-2 text-xs font-semibold text-white hover:bg-(--ink) disabled:cursor-not-allowed disabled:opacity-40"
                    >

                      {aiLoading && (
                        <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      )}

                      {aiLoading
                        ? "Improving..."
                        : "✦ Improve question"}

                    </button>

                  </div>

                  {aiMessage && (

                    <p
                      role="alert"
                      className="rounded-md bg-red-50 p-2 text-xs text-red-700"
                    >
                      {aiMessage}
                    </p>

                  )}

                  {/* AI-generated suggestion */}

                  {suggestion && (

                    <div className="space-y-2 rounded-lg border border-(--border) bg-(--subtle) p-3">

                      <p className="text-[10px] font-bold uppercase tracking-wider text-(--accent)">
                        AI suggestion
                      </p>

                      <div className="flex flex-wrap gap-1.5">

                        <span className="rounded-full bg-(--surface) px-2 py-1 text-[10px]">
                          {suggestion.platform}
                        </span>

                        <span className="rounded-full bg-(--surface) px-2 py-1 text-[10px]">
                          {suggestion.topic}
                        </span>

                      </div>

                      <h3 className="break-words text-lg font-bold">
                        {suggestion.title}
                      </h3>

                      <p className="whitespace-pre-wrap break-words text-sm leading-6 text-(--muted)">
                        {suggestion.description}
                      </p>

                      {suggestion.clarifications.length > 0 && (

                        <div className="border-t border-(--border) pt-2">

                          <p className="text-xs font-semibold">
                            Consider adding
                          </p>

                          {suggestion.clarifications.map(
                            (item, index) => (

                              <p
                                key={index}
                                className="mt-1 break-words text-xs text-(--muted)"
                              >
                                • {item}
                              </p>

                            )
                          )}

                        </div>

                      )}

                      <div className="flex justify-end gap-2 pt-1">

                        <button
                          type="button"
                          disabled={busy}

                          onClick={() =>
                            setSuggestion(null)
                          }

                          className="rounded-full px-3 py-2 text-xs text-(--muted) hover:bg-(--subtle)"
                        >
                          Discard
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={applySuggestion}

                          className="rounded-full bg-(--surface) px-4 py-2 text-xs font-semibold hover:bg-(--subtle)"
                        >
                          Use question →
                        </button>

                      </div>

                    </div>

                  )}

                </div>

              )}

              {/* Platform and topic */}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">

                <QuestionMultiSelect
                  label="Select platform"
                  options={platforms}
                  value={selectedPlatforms}
                  disabled={busy}
                  className={selectClass}
                  onChange={(values) => {
                    setSelectedPlatforms(values);
                    resetReview();
                  }}
                />

                <QuestionMultiSelect
                  label="Select topic"
                  options={topics}
                  value={selectedTopics}
                  disabled={busy}
                  className={selectClass}
                  onChange={(values) => {
                    setSelectedTopics(values);
                    resetReview();
                  }}
                />

              </div>

              {/* Privacy warning */}

              {hasPrivateInfo && (

                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 p-2.5"
                >

                  <p className="text-xs text-amber-800">
                    Possible private information detected.
                  </p>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={removePrivateInfo}

                    className="text-xs font-semibold text-amber-900 underline"
                  >
                    Remove
                  </button>

                </div>

              )}

              {/* Similar questions */}

              <SimilarQuestions
                title={title}
                description={description}
                platform={platform}
                topic={topic}
                platforms={selectedPlatforms}
                topics={selectedTopics}
              />

              {/* Secure privacy review */}

              <section className="space-y-3 rounded-lg border border-(--border) p-3">

                <div className="flex flex-wrap items-center justify-between gap-2">

                  <h3 className="text-sm font-semibold">
                    Privacy protection
                  </h3>

                  <select
                    aria-label="Privacy level"

                    value={privacy}
                    disabled={busy}

                    onChange={(e) => {
                      setPrivacy(
                        e.target.value as PrivacyMode
                      );

                      resetReview();
                    }}

                    className={selectClass}
                  >

                    <option value="open">
                      Open
                    </option>

                    <option value="masked">
                      Masked (recommended)
                    </option>

                    <option value="very_masked">
                      Very masked
                    </option>

                  </select>

                </div>

                <p className="text-xs leading-5 text-(--muted)">

                  {privacy === "open" &&
                    "Keep useful business details while removing personal identifiers."}

                  {privacy === "masked" &&
                    "Remove personal identifiers and generalize sensitive business details."}

                  {privacy === "very_masked" &&
                    "Remove most business identifiers and sensitive information."}

                </p>

                <button
                  type="button"
                  disabled={!canGenerateReview}
                  onClick={generateReview}

                  className="flex items-center gap-2 rounded-full bg-(--ink) px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                >

                  {reviewLoading && (
                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  )}

                  {reviewLoading
                    ? "Preparing preview..."
                    : review
                      ? "Regenerate privacy preview"
                      : "Generate privacy preview"}

                </button>

                {/* Exact preview */}

                {review && (

                  <div className="space-y-2 rounded-lg border border-(--border) bg-(--subtle) p-3">

                    <div className="flex flex-wrap items-center justify-between gap-2">

                      <p className="text-xs font-semibold">
                        Exact public preview
                      </p>

                      {review.aiApplied && (

                        <span className="text-[10px] font-semibold text-(--accent)">
                          AI masking applied
                        </span>

                      )}

                    </div>

                    {review.warning && (

                      <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-800">
                        {review.warning}
                      </p>

                    )}

                    {reviewExpired && (

                      <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-800">
                        Preview expired. Generate it again before posting.
                      </p>

                    )}

                    <div className="flex flex-wrap gap-1.5">

                      {review.platforms.map((item) => (
                        <span key={`platform-${item}`} className="rounded-full bg-(--surface) px-2 py-1 text-[10px]">
                          {item}
                        </span>
                      ))}

                      {review.topics.map((item) => (
                        <span key={`topic-${item}`} className="rounded-full bg-(--surface) px-2 py-1 text-[10px]">
                          {item}
                        </span>
                      ))}

                      <span className="rounded-full bg-(--surface) px-2 py-1 text-[10px]">
                        {displayName}
                      </span>

                    </div>

                    <h3 className="break-words text-sm font-semibold">
                      {review.title}
                    </h3>

                    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-(--muted)">
                      {review.description}
                    </p>

                    {/* Privacy confirmation */}

                    <label className="flex cursor-pointer items-start gap-2 border-t border-(--border) pt-3">

                      <input
                        type="checkbox"
                        checked={reviewed}
                        disabled={busy || reviewExpired}

                        onChange={(e) => {
                          setReviewed(e.target.checked);
                          setMessage("");
                        }}

                        className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#34785a]"
                      />

                      <span className="text-xs leading-5 text-(--muted)">
                        I approve this exact preview and
                        confirm it contains no private
                        information that I do not want
                        shared.
                      </span>

                    </label>

                  </div>

                )}

              </section>

              {/* Error message */}

              {message && (

                <p
                  role="alert"
                  className="rounded-md bg-red-50 p-2 text-xs text-red-700"
                >
                  {message}
                </p>

              )}

            </div>

            {/* Footer */}

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-(--border) bg-(--subtle) px-4 py-2.5">

              <div className="flex items-center gap-1.5 text-[11px] text-(--muted)">

                <svg
                  width="14"
                  height="14"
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

                {identity === "anonymous"
                  ? "Anonymous post"
                  : "Public post"}

              </div>

              <div className="ml-auto flex items-center gap-2">

                <Link
                  href="/home"
                  className="rounded-full px-3 py-2 text-xs font-medium text-(--muted) hover:bg-(--subtle)"
                >
                  Cancel
                </Link>

                <button
                  type="submit"
                  disabled={!canPost}

                  className="flex items-center gap-2 rounded-full bg-(--ink) px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-(--ink) disabled:cursor-not-allowed disabled:opacity-40"
                >

                  {loading && (
                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  )}

                  {loading
                    ? "Posting..."
                    : "Post question →"}

                </button>

              </div>

            </footer>

          </form>

        )}

        {/* Guidelines */}

        <p className="mt-2 text-center text-[11px] text-(--muted)">
          Be specific. Be respectful. Protect your privacy.
        </p>

      </div>

    </div>
  );
}
