import { apiFetch } from "@/lib/api";

import SimilarQuestions from "@/components/SimilarQuestions";
import AudioRecorder from "@/components/AudioRecorder";


import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "@/lib/routing";
import Link from "@/lib/routing";

import { supabase } from "@/lib/supabase";
import PageShell from "@/components/PageShell";

const AI_ENDPOINT = "/api/ai/improve";

const platforms = [
  "Meesho",
  "Amazon",
  "Flipkart",
  "Shopify",
  "Other", "Myntra", "Instagram", "Own Website",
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

type AIResult = {
  title: string;
  description: string;
  platform: string;
  topic: string;
  clarifications: string[];
};

const selectClass =
  "max-w-full rounded-lg border border-[#dce4d8] bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#34785a] disabled:opacity-50";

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

export default function AskPage() {
  const router = useRouter();

  // Question fields

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [platform, setPlatform] = useState("");
  const [topic, setTopic] = useState("");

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
  const [reviewed, setReviewed] = useState(false);
  const [privacy,setPrivacy]=useState<"open"|"masked"|"very_masked">("masked");
  const [review,setReview]=useState<{review_id:string;title:string;description:string;expires_at:string;warning?:string|null}|null>(null);
  const [reviewLoading,setReviewLoading]=useState(false);
  const [message, setMessage] = useState("");
  const [mode, setMode] = useState<Mode>("write");

  // AI states

  const [aiQuestion, setAiQuestion] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState("");

  const [suggestion, setSuggestion] =
    useState<AIResult | null>(null);

  const busy = loading || aiLoading || reviewLoading;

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

        setPublicName(data.public_name || "Seller");

        setAnonymousName(
          data.anonymous_name || "Anonymous Seller"
        );

        setIdentity(
          data.default_identity === "public"
            ? "public"
            : "anonymous"
        );

        setPlatform(
          platforms.includes(data.platform || "")
            ? data.platform || ""
            : ""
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

  // Derived values

  const displayName =
    identity === "public"
      ? publicName
      : anonymousName;

  const hasPrivateInfo =
    maskPrivateInfo(title) !== title ||
    maskPrivateInfo(description) !== description;

  const canPost =
    ready &&
    !busy &&
    mode !== "ai" &&
    title.trim().length >= 5 &&
    title.length <= 150 &&
    description.trim().length >= 10 &&
    description.length <= 5000 &&
    platforms.includes(platform) &&
    topics.includes(topic) &&
    reviewed && !!review && new Date(review.expires_at).getTime()>Date.now();

  function resetReview() {
    setReviewed(false);
    setReview(null);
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

  // AI question improvement

  async function improveQuestion() {
    if (!ready || busy) return;

    const question = maskPrivateInfo(
      aiQuestion.trim()
    );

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
      const response = await apiFetch(AI_ENDPOINT, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({ question }),
      });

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
      maskPrivateInfo(suggestion.title).slice(0, 150)
    );

    setDescription(
      maskPrivateInfo(
        suggestion.description
      ).slice(0, 5000)
    );

    setPlatform(suggestion.platform);
    setTopic(suggestion.topic);
    setSuggestion(null);
    setAiMessage("");
    setMode("write");

    resetReview();
  }

  async function generateReview() {
    if(busy||!ready)return;
    setReviewed(false);setReview(null);setReviewLoading(true);setMessage("");
    try{
      const res=await apiFetch("/api/questions/review",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title,description,platform,topic,identity,mode:privacy})});
      const payload=await res.json();
      if(!res.ok||!payload.review_id)throw Error(payload.error||"Unable to create review.");
      setReview(payload);
    }catch(e){setMessage(e instanceof Error?e.message:"Privacy review failed.");}
    finally{setReviewLoading(false);}
  }

  // Publish question

  async function postQuestion(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (busy || !ready) return;

    if (!canPost) {
      setMessage(
        "Complete your question and privacy review."
      );
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const { data, error } = await supabase.rpc(
        "publish_reviewed_question",
        {p_review_id:review!.review_id,p_approved:true}
      );

      if (error) {
        setMessage(error.message);
        return;
      }

      if (!data) {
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
    <PageShell title="Ask a Question">

      <div className="mx-auto w-full max-w-3xl text-[#102e25]">

        {/* Header */}

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">

          <div>
            <Link
              href="/home"
              className="text-xs text-[#64756a] hover:text-[#102e25]"
            >
              ← Community
            </Link>

            <h1 className="mt-1 text-2xl font-bold tracking-tight">
              Create a post
            </h1>
          </div>

          <Link
            href="/library"
            className="text-xs font-medium text-[#64756a] hover:underline"
          >
            Knowledge library
          </Link>

        </div>

        {/* Profile loading */}

        {!ready ? (

          <div className="rounded-xl border border-[#dce4d8] bg-white p-6 text-center">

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
                  onClick={() => window.location.reload()}
                  className="mt-2 text-xs font-semibold text-[#34785a]"
                >
                  Try again
                </button>
              </>
            ) : (
              <>
                <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-[#dce4d8] border-t-[#34785a]" />

                <p className="mt-2 text-xs text-[#64756a]">
                  Loading your profile...
                </p>
              </>
            )}

          </div>

        ) : (

          <form
            onSubmit={postQuestion}
            className="overflow-hidden rounded-xl border border-[#dce4d8] bg-white shadow-sm"
          >

            {/* User identity */}

            <div className="flex flex-wrap items-center gap-2 px-4 py-3">

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#edf3e8] text-sm font-bold">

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

                <p className="text-[11px] text-[#64756a]">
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

            {/* Compact editor tabs */}

            <div className="flex items-center gap-1 border-b border-[#e5e9e2] px-4 pb-2">

              <button
                type="button"
                disabled={busy}
                aria-pressed={mode === "write"}
                onClick={() => changeMode("write")}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  mode === "write"
                    ? "bg-[#edf3e8] text-[#102e25]"
                    : "text-[#64756a] hover:bg-[#f7f8f4]"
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
                    ? "bg-[#edf3e8] text-[#102e25]"
                    : "text-[#64756a] hover:bg-[#f7f8f4]"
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
                    ? "bg-[#102e25] text-white"
                    : "bg-[#d6f77b] text-[#102e25] hover:bg-[#c8ed60]"
                }`}
              >
                ✦ Ask with AI
              </button>

            </div>

            {/* Main content */}

            <div className="space-y-3 p-4">

              {/* Write mode */}

              {mode === "write" && (

                <div className="overflow-hidden rounded-lg border border-[#dce4d8] focus-within:border-[#80a94a]">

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
                      className="w-full bg-transparent text-lg font-semibold tracking-tight outline-none placeholder:text-[#9ba69d]"
                    />

                    <p className="mt-1 text-right text-[10px] text-[#879389]">
                      {title.length}/150
                    </p>

                  </div>

                  <div className="mx-3 my-2 border-t border-[#e5e9e2]" />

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
                    className="block w-full resize-y bg-transparent px-3 py-1 text-sm leading-6 outline-none placeholder:text-[#9ba69d]"
                  />

                  {/* Writing tools */}

                  <div className="flex flex-wrap items-center gap-2 border-t border-[#e5e9e2] bg-[#fafbf9] px-3 py-1.5">

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setDescription((previous) =>
                          (previous + "\n• ").slice(0, 5000)
                        );

                        resetReview();
                      }}
                      className="rounded px-2 py-1 text-xs font-semibold text-[#64756a] hover:bg-[#edf3e8]"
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
                      className="rounded px-2 py-1 text-xs text-[#64756a] hover:bg-[#edf3e8]"
                    >
                      + Context
                    </button>

                    <span className="ml-auto text-[10px] text-[#879389]">
                      {description.length}/5000
                    </span>

                  </div>

                </div>

              )}

              {/* Preview mode */}

              {mode === "preview" && (

                <div className="min-h-44 rounded-lg border border-[#dce4d8] p-3">

                  <div className="mb-2 flex flex-wrap gap-1.5">

                    {platform && (
                      <span className="rounded-full bg-[#edf3e8] px-2 py-1 text-[10px] font-medium">
                        {platform}
                      </span>
                    )}

                    {topic && (
                      <span className="rounded-full bg-[#f0f2ee] px-2 py-1 text-[10px] text-[#64756a]">
                        {topic}
                      </span>
                    )}

                  </div>

                  <h2 className="break-words text-lg font-bold">
                    {title || "Your question title"}
                  </h2>

                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-[#52665b]">
                    {description ||
                      "Your description appears here."}
                  </p>

                  <p className="mt-3 border-t border-[#e5e9e2] pt-2 text-[10px] text-[#879389]">
                    Preview · Not published yet
                  </p>

                </div>

              )}

              {/* Integrated AI mode */}

              {mode === "ai" && (

                <div className="space-y-2">

                  <div className="flex flex-wrap items-center justify-between gap-1">

                    <h2 className="text-sm font-semibold">
                      ✦ Consult AI
                    </h2>

                    <span className="text-[10px] text-[#879389]">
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
                    className="block w-full resize-y rounded-lg border border-[#dce4d8] bg-[#f7f8f4] p-3 text-sm leading-6 outline-none focus:border-[#34785a]"
                  />

                  <AudioRecorder disabled={busy} onTranscript={text=>{setAiQuestion(old=>(old+" "+text).trim().slice(0,3000));setSuggestion(null);}}/>
                  <div className="flex items-center justify-between gap-2">

                    <span className="text-[10px] text-[#879389]">
                      {aiQuestion.length}/3000
                    </span>

                    <button
                      type="button"
                      disabled={
                        busy ||
                        aiQuestion.trim().length < 10
                      }
                      onClick={improveQuestion}
                      className="flex items-center gap-2 rounded-full bg-[#102e25] px-4 py-2 text-xs font-semibold text-white hover:bg-[#285b47] disabled:cursor-not-allowed disabled:opacity-40"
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

                  {/* AI-generated question */}

                  {suggestion && (

                    <div className="space-y-2 rounded-lg border border-[#dce4d8] bg-[#f7faf4] p-3">

                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#34785a]">
                        AI suggestion
                      </p>

                      <div className="flex flex-wrap gap-1.5">

                        <span className="rounded-full bg-[#e4eddf] px-2 py-1 text-[10px]">
                          {suggestion.platform}
                        </span>

                        <span className="rounded-full bg-[#e4eddf] px-2 py-1 text-[10px]">
                          {suggestion.topic}
                        </span>

                      </div>

                      <h3 className="break-words text-lg font-bold">
                        {suggestion.title}
                      </h3>

                      <p className="whitespace-pre-wrap break-words text-sm leading-6 text-[#52665b]">
                        {suggestion.description}
                      </p>

                      {suggestion.clarifications.length > 0 && (

                        <div className="border-t border-[#dce4d8] pt-2">

                          <p className="text-xs font-semibold">
                            Consider adding
                          </p>

                          {suggestion.clarifications.map(
                            (item, index) => (
                              <p
                                key={index}
                                className="mt-1 break-words text-xs text-[#64756a]"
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
                          onClick={() => setSuggestion(null)}
                          className="rounded-full px-3 py-2 text-xs text-[#64756a] hover:bg-[#edf3e8]"
                        >
                          Discard
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={applySuggestion}
                          className="rounded-full bg-[#d6f77b] px-4 py-2 text-xs font-semibold hover:bg-[#c8ed60]"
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

                <select
                  aria-label="Selling platform"
                  required
                  value={platform}
                  disabled={busy}
                  onChange={(e) => {
                    setPlatform(e.target.value);
                    resetReview();
                  }}
                  className={selectClass}
                >

                  <option value="">
                    Select platform
                  </option>

                  {platforms.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}

                </select>

                <select
                  aria-label="Question topic"
                  required
                  value={topic}
                  disabled={busy}
                  onChange={(e) => {
                    setTopic(e.target.value);
                    resetReview();
                  }}
                  className={selectClass}
                >

                  <option value="">
                    Select topic
                  </option>

                  {topics.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}

                </select>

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

              <SimilarQuestions title={title} description={description} platform={platform} topic={topic}/>
              <section className="space-y-3 rounded-xl border border-[#dce4d8] p-3">
                <label className="block text-sm font-semibold">Privacy level
                  <select className="ml-2 rounded border p-2" value={privacy} disabled={busy} onChange={e=>{setPrivacy(e.target.value as typeof privacy);resetReview()}}>
                    <option value="open">Open (remove identifiers)</option><option value="masked">Masked (recommended)</option><option value="very_masked">Very masked</option>
                  </select>
                </label>
                <button type="button" disabled={busy||title.trim().length<5||description.trim().length<10||!platform||!topic} onClick={()=>void generateReview()} className="rounded-lg bg-[#102e25] px-4 py-2 text-sm text-white disabled:opacity-40">{reviewLoading?"Preparing preview…":"Generate privacy preview"}</button>
                {review&&<div className="space-y-2 rounded-lg bg-[#f7faf4] p-3">
                  <h3 className="font-bold">Exact public preview</h3>
                  {review.warning&&<p className="text-xs text-amber-800">{review.warning}</p>}
                  <p className="font-semibold break-words">{review.title}</p><p className="whitespace-pre-wrap break-words text-sm">{review.description}</p>
                  <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={reviewed} disabled={busy} onChange={e=>setReviewed(e.target.checked)}/>I approve this exact preview and confirm it contains no private details I do not want shared.</label>
                </div>}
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

            {/* Compact footer */}

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e5e9e2] bg-[#fafbf9] px-4 py-2.5">

              <div className="flex items-center gap-1.5 text-[11px] text-[#64756a]">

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
                  className="rounded-full px-3 py-2 text-xs font-medium text-[#64756a] hover:bg-[#edf3e8]"
                >
                  Cancel
                </Link>

                <button
                  type="submit"
                  disabled={!canPost}
                  className="flex items-center gap-2 rounded-full bg-[#102e25] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#285b47] disabled:cursor-not-allowed disabled:opacity-40"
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

        {/* Minimal guidelines */}

        <p className="mt-2 text-center text-[11px] text-[#879389]">
          Be specific. Be respectful. Protect your privacy.
        </p>

      </div>

    </PageShell>
  );
}
