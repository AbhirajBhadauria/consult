import { useEffect, useState, useRef } from "react";
import Link from "@/lib/routing";
import { useParams } from "@/lib/routing";

import { supabase } from "@/lib/supabase";
import ReportButton from "@/components/ReportButton";
import AnswerSummary from "@/components/AnswerSummary";

// TYPES

type Identity = "public" | "anonymous";

type Answer = {
  id: string;
  content: string;
  display_name: string;
  vote_count: number;
  has_voted: boolean;
  owner_helpful?:boolean;
  is_author?:boolean;
  public_library_opt_in?:boolean;
  seller_card?:{platform:string;category:string;order_band:string;region:string;verified:boolean;experience:string;reputation?:{accepted_answers:number;successful_outcomes:number;helpful_votes:number}};
};

type Thread = {
  id: string;
  title: string;
  description: string;
  display_name: string;
  platform: string;
  category: string;
  topic: string;
  status: string;
  is_owner: boolean;
  accepted_answer_id: string | null;
  me_too_count: number;
  has_me_too: boolean;
  answers: Answer[];
};

// STYLES

const card =
  "rounded-xl border border-[#dce4d8] bg-white";

const actionButton =
  "rounded-full px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

const privatePattern =
  /(?:\+91[\s-]?)?[6-9]\d{9}\b|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

// HELPERS

function getError(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error
  ) {
    return String(error.message);
  }

  return "Something went wrong. Please try again.";
}

function normalizeThread(data: unknown): Thread {
  const result: unknown = Array.isArray(data)
    ? data[0]
    : data;

  if (
    !result ||
    typeof result !== "object" ||
    Array.isArray(result)
  ) {
    throw new Error("Discussion not found.");
  }

  const row = result as Thread;

  if (
    typeof row.id !== "string" ||
    typeof row.title !== "string"
  ) {
    throw new Error("Invalid discussion response.");
  }

  return {
    ...row,
    answers: Array.isArray(row.answers)
      ? row.answers.filter(
          (item) =>
            item &&
            typeof item.id === "string" &&
            typeof item.content === "string"
        )
      : [],
  };
}

function Avatar({ name }: { name: string }) {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#edf3e8] text-sm font-bold text-[#34785a]">
      {(name || "Seller").charAt(0).toUpperCase()}
    </div>
  );
}

// MAIN PAGE

export default function ThreadPage() {
  const params = useParams();

  const id =
    typeof params?.id === "string"
      ? params.id
      : "";

  return <Discussion key={id} id={id} />;
}

function Discussion({ id }: { id: string }) {
  const [thread, setThread] =
    useState<Thread | null>(null);

  const [answer, setAnswer] = useState("");

  const [identity, setIdentity] =
    useState<Identity>("anonymous");

  const [reviewed, setReviewed] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);

  const [sort, setSort] =
    useState<"helpful" | "original">("helpful");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState("");

  const [refresh, setRefresh] = useState(0);

  const actionLock = useRef(false);

  // LOAD DISCUSSION

  useEffect(() => {
    let active = true;

    async function fetchThread() {
      try {
        if (!id) {
          throw new Error("Invalid discussion ID.");
        }

        const { data, error: fetchError } =
          await supabase.rpc("get_thread", {
            p_question: id,
          });

        if (fetchError) {
          throw fetchError;
        }

        const result = normalizeThread(data);

        if (active) {
          setThread(result);
          setError("");
        }

      } catch (err) {
        if (active) {
          setThread(null);
          setError(getError(err));
        }

      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchThread();

    return () => {
      active = false;
    };
  }, [id, refresh]);

  // NOTIFICATION

  useEffect(() => {
    if (!success) return;

    const timer = window.setTimeout(() => {
      setSuccess("");
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [success]);

  // REFRESH

  function refreshThread() {
    setLoading(true);
    setError("");
    setRefresh((previous) => previous + 1);
  }

  // COMMON ACTION HANDLER

  async function runAction(
    operation: () => Promise<void>
  ) {
    if (actionLock.current || loading) return;

    actionLock.current = true;

    setBusy(true);
    setMessage("");
    setSuccess("");

    try {
      await operation();

      const { data, error: fetchError } =
        await supabase.rpc("get_thread", {
          p_question: id,
        });

      if (fetchError) {
        throw fetchError;
      }

      setThread(normalizeThread(data));

    } catch (err) {
      setMessage(getError(err));

    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  // POST ANSWER

  async function postAnswer() {
    if (
      !thread ||
      thread.status !== "open" ||
      actionLock.current
    ) {
      return;
    }

    const content = answer.trim();

    if (
      content.length < 3 ||
      content.length > 5000
    ) {
      setMessage(
        "Answer must contain 3 to 5000 characters."
      );
      return;
    }

    if (privatePattern.test(content)) {
      setMessage(
        "Remove personal phone numbers and email addresses."
      );
      return;
    }

    if (!reviewed) {
      setMessage(
        "Please confirm the privacy checkbox."
      );
      return;
    }

    const questionId = thread.id;

    await runAction(async () => {
      const { error: postError } =
        await supabase.rpc("post_answer", {
          p_question: questionId,
          p_content: content,
          p_identity: identity,
        });

      if (postError) {
        throw postError;
      }

      setAnswer("");
      setReviewed(false);
      setEditorOpen(false);
      setSuccess("Answer posted successfully.");
    });
  }

  async function markOwnerHelpful(answerId:string,helpful:boolean){
    const {error}=await supabase.rpc("set_owner_helpful",{p_answer:answerId,p_helpful:helpful});
    if(error){window.alert(error.message);return;}
    refreshThread();
  }
  // HELPFUL VOTE

  async function toggleVote(answerId: string) {
    await runAction(async () => {
      const { error: voteError } =
        await supabase.rpc("toggle_vote", {
          p_answer: answerId,
        });

      if (voteError) {
        throw voteError;
      }
    });
  }

  // ME TOO

  async function toggleMeToo() {
    if (!thread) return;

    const questionId = thread.id;

    await runAction(async () => {
      const { error: reactionError } =
        await supabase.rpc("toggle_me_too", {
          p_question: questionId,
        });

      if (reactionError) {
        throw reactionError;
      }
    });
  }

  // ACCEPT ANSWER

  async function acceptAnswer(answerId: string) {
    if (
      !thread ||
      !thread.is_owner ||
      thread.status !== "open" ||
      actionLock.current
    ) {
      return;
    }

    const confirmed = window.confirm(
      "Accept this answer as the solution?"
    );

    if (!confirmed) return;

    const questionId = thread.id;

    await runAction(async () => {
      const { error: acceptError } =
        await supabase.rpc("accept_answer", {
          p_question: questionId,
          p_answer: answerId,
        });

      if (acceptError) {
        throw acceptError;
      }

      setSuccess("Discussion marked as resolved.");
    });
  }

  // SHARE

  async function shareThread() {
    try {
      const url =
        `${window.location.origin}/thread/${id}`;

      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setSuccess("Discussion link copied.");
      } else {
        window.prompt("Copy discussion link:", url);
      }

    } catch {
      setMessage("Unable to copy discussion link.");
    }
  }

  // SORT ANSWERS

  const answers = [
    ...(thread?.answers ?? []),
  ].sort((a, b) => {
    const aAccepted =
      a.id === thread?.accepted_answer_id;

    const bAccepted =
      b.id === thread?.accepted_answer_id;

    if (aAccepted !== bAccepted) {
      return aAccepted ? -1 : 1;
    }

    if (sort === "helpful") {
      if(Boolean(a.owner_helpful)!==Boolean(b.owner_helpful))return Number(Boolean(b.owner_helpful))-Number(Boolean(a.owner_helpful));
      return (
        Number(b.vote_count || 0) -
        Number(a.vote_count || 0)
      );
    }

    return 0;
  });

  const isOpen = thread?.status === "open";

  const hasPrivateInfo =
    privatePattern.test(answer);

  const canPost =
    isOpen &&
    !busy &&
    !loading &&
    answer.trim().length >= 3 &&
    answer.trim().length <= 5000 &&
    reviewed &&
    !hasPrivateInfo;

  // USER INTERFACE

  return (
    <div className="min-h-screen bg-[#f7f8f4] text-[#102e25]">

      {/* HEADER */}

      <header className="sticky top-0 z-30 border-b border-[#dce4d8] bg-white">

        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">

          <Link
            href="/home"
            className="text-3xl font-black tracking-tighter"
          >
            consult
            <span className="text-[#80a94a]">.</span>
          </Link>

          <nav className="flex items-center gap-4">

            <Link
              href="/home"
              className="hidden text-xs font-medium text-gray-500 hover:text-[#102e25] sm:block"
            >
              Community
            </Link>

            <Link
              href="/library"
              className="hidden text-xs font-medium text-gray-500 hover:text-[#102e25] sm:block"
            >
              Library
            </Link>

            <Link
              href="/ask"
              className="rounded-full bg-[#102e25] px-4 py-2.5 text-xs font-semibold text-white"
            >
              + Ask question
            </Link>

          </nav>

        </div>

      </header>

      {/* PAGE LAYOUT */}

      <div className="mx-auto grid max-w-5xl items-start gap-3 px-3 py-3 sm:px-5 lg:grid-cols-[minmax(0,1fr)_240px]">

        <main className="min-w-0 space-y-3">

          {/* BACK AND REFRESH */}

          <div className="flex items-center justify-between">

            <Link
              href="/home"
              className="text-xs font-medium text-gray-500 hover:text-[#34785a]"
            >
              ← Back to community
            </Link>

            <button
              type="button"
              disabled={loading || busy}
              onClick={refreshThread}
              className="rounded-lg border border-[#dce4d8] bg-white px-3 py-2 text-xs disabled:opacity-50"
            >
              {loading ? "Loading..." : "↻ Refresh"}
            </button>

          </div>

          {/* LOADING */}

          {loading && (
            <div
              role="status"
              className={`${card} animate-pulse space-y-4 p-5`}
            >
              <div className="h-10 w-10 rounded-full bg-gray-100" />

              <div className="h-6 w-4/5 rounded bg-gray-200" />

              <div className="h-3 w-full rounded bg-gray-100" />

              <div className="h-3 w-2/3 rounded bg-gray-100" />

              <div className="h-10 rounded-lg bg-gray-100" />
            </div>
          )}

          {/* ERROR */}

          {!loading && error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              <p>{error}</p>

              <button
                type="button"
                onClick={refreshThread}
                className="mt-3 text-xs font-bold underline"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && thread && (
            <>

              {/* QUESTION CARD */}

              <article className={`${card} overflow-hidden`}>

                <div className="p-4 sm:p-5">

                  {/* AUTHOR */}

                  <div className="flex items-center gap-3">

                    <Avatar
                      name={thread.display_name || "Seller"}
                    />

                    <div className="min-w-0 flex-1">

                      <p className="break-words text-xs font-bold">
                        {thread.display_name || "Seller"}
                      </p>

                      <p className="mt-1 text-[11px] text-gray-400">
                        {thread.category || "Community seller"}
                      </p>

                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-[10px] font-semibold ${
                        thread.status === "resolved"
                          ? "bg-green-50 text-green-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {thread.status === "resolved"
                        ? "Resolved"
                        : thread.status === "open"
                          ? "Open"
                          : thread.status}
                    </span>

                  </div>

                  {/* TAGS */}

                  <div className="mt-3 flex flex-wrap gap-2">

                    <span className="rounded-md bg-[#edf3e8] px-2.5 py-1 text-[10px] font-semibold text-[#34785a]">
                      {thread.platform || "Other"}
                    </span>

                    <span className="rounded-md bg-gray-100 px-2.5 py-1 text-[10px] text-gray-600">
                      {thread.topic || "General"}
                    </span>

                  </div>

                  {/* QUESTION */}

                  <h1 className="mt-3 break-words text-xl font-bold leading-tight tracking-tight sm:text-2xl">
                    {thread.title}
                  </h1>

                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-gray-600">
                    {thread.description}
                  </p>

                  {/* ACTIONS */}

                  <div className="mt-4 flex flex-wrap items-center gap-2">

                    <button
                      type="button"
                      disabled={busy}
                      aria-pressed={thread.has_me_too}
                      onClick={() => void toggleMeToo()}
                      className={`${actionButton} ${
                        thread.has_me_too
                          ? "bg-[#102e25] text-white"
                          : "bg-[#edf3e8] text-[#34785a] hover:bg-[#dce8d8]"
                      }`}
                    >
                      Me too · {thread.me_too_count || 0}
                    </button>

                    <a
                      href="#answers"
                      className={`${actionButton} bg-gray-100 text-gray-600`}
                    >
                      {thread.answers.length} Answers
                    </a>

                    <button
                      type="button"
                      onClick={() => void shareThread()}
                      className={`${actionButton} text-gray-500 hover:bg-gray-100`}
                    >
                      Share
                    </button>

                    <div className="ml-auto">
                      <ReportButton
                        type="question"
                        id={thread.id}
                      />
                    </div>

                  </div>

                </div>

                {/* ANSWER COMPOSER */}

                {isOpen && (
                  <section
                    id="write-answer"
                    className="scroll-mt-20 border-t border-[#edf0eb] p-3 sm:p-4"
                  >

                    {!editorOpen ? (

                      <div className="flex items-center gap-2">

                        <Avatar
                          name={
                            identity === "anonymous"
                              ? "Anonymous"
                              : "Seller"
                          }
                        />

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setEditorOpen(true)}
                          className="min-w-0 flex-1 rounded-full border border-[#dce4d8] bg-[#f7f8f4] px-3 py-2.5 text-left text-xs text-gray-400"
                        >
                          {answer
                            ? "Continue writing..."
                            : "Share your experience..."}
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setEditorOpen(true)}
                          className="rounded-full bg-[#d6f77b] px-4 py-2.5 text-xs font-bold"
                        >
                          Answer
                        </button>

                      </div>

                    ) : (

                      <div className="space-y-3">

                        <div className="flex items-center justify-between">

                          <h2 className="text-sm font-bold">
                            Write an answer
                          </h2>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setEditorOpen(false)}
                            className="text-xs text-gray-500"
                          >
                            Close ×
                          </button>

                        </div>

                        {/* POSTING IDENTITY */}

                        <div className="flex items-center gap-3">

                          <Avatar
                            name={
                              identity === "anonymous"
                                ? "Anonymous"
                                : "Seller"
                            }
                          />

                          <div>

                            <p className="text-[10px] text-gray-400">
                              Answering as
                            </p>

                            <select
                              value={identity}
                              disabled={busy}
                              aria-label="Posting identity"
                              onChange={(event) => {
                                setIdentity(
                                  event.target.value === "public"
                                    ? "public"
                                    : "anonymous"
                                );

                                setReviewed(false);
                              }}
                              className="mt-1 rounded-lg border border-[#dce4d8] bg-white px-3 py-1.5 text-xs font-medium outline-none"
                            >
                              <option value="anonymous">
                                Anonymous seller
                              </option>

                              <option value="public">
                                Public profile
                              </option>
                            </select>

                          </div>

                        </div>

                        {/* ANSWER INPUT */}

                        <textarea
                          value={answer}
                          disabled={busy}
                          maxLength={5000}
                          rows={5}
                          aria-label="Write your answer"
                          placeholder="Share practical advice or explain what worked for you..."
                          onChange={(event) => {
                            setAnswer(event.target.value);
                            setReviewed(false);
                            setMessage("");
                          }}
                          className="w-full resize-y rounded-xl border border-[#dce4d8] bg-[#fafbf9] p-3 text-sm leading-6 outline-none focus:border-[#34785a]"
                        />

                        <div className="flex justify-between text-[10px] text-gray-400">
                          <span>Minimum 3 characters</span>
                          <span>{answer.length}/5000</span>
                        </div>

                        {hasPrivateInfo && (
                          <div
                            role="alert"
                            className="rounded-lg bg-red-50 p-3 text-xs text-red-700"
                          >
                            Remove phone numbers and email
                            addresses before posting.
                          </div>
                        )}

                        {/* PRIVACY CHECK */}

                        <label className="flex cursor-pointer items-start gap-2 rounded-lg bg-[#f7f8f4] p-3">

                          <input
                            type="checkbox"
                            checked={reviewed}
                            disabled={busy}
                            onChange={(event) =>
                              setReviewed(event.target.checked)
                            }
                            className="mt-1 accent-[#34785a]"
                          />

                          <span className="text-[11px] leading-5 text-gray-600">
                            I confirm that my answer contains
                            no private customer details or
                            confidential business information.
                          </span>

                        </label>

                        {/* SUBMIT */}

                        <div className="flex items-center justify-between gap-2">

                          <span className="text-[11px] text-gray-400">
                            {identity === "anonymous"
                              ? "Posting anonymously"
                              : "Posting publicly"}
                          </span>

                          <button
                            type="button"
                            disabled={!canPost}
                            onClick={() => void postAnswer()}
                            className="rounded-full bg-[#102e25] px-5 py-2.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {busy ? "Please wait..." : "Post answer"}
                          </button>

                        </div>

                      </div>

                    )}

                  </section>
                )}

                {/* CLOSED DISCUSSION */}

                {!isOpen && (
                  <div className="flex items-center justify-between gap-2 border-t border-[#dce4d8] bg-[#edf3e8] px-4 py-3 text-xs font-semibold text-[#34785a]">

                    <span>
                      {thread.status === "resolved"
                        ? "✓ Discussion resolved"
                        : "Discussion closed"}
                    </span>

                    <a
                      href="#answers"
                      className="underline"
                    >
                      View answers
                    </a>

                  </div>
                )}

              </article>

              {/* ACTION ERROR */}

              {message && (
                <div
                  role="alert"
                  className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
                >
                  <span>{message}</span>

                  <button
                    type="button"
                    aria-label="Dismiss error"
                    onClick={() => setMessage("")}
                  >
                    ×
                  </button>
                </div>
              )}

              {/* ANSWERS */}

              <section
                id="answers"
                className={`${card} scroll-mt-20 overflow-hidden`}
              >

                <div className="flex items-center justify-between gap-3 border-b border-[#edf0eb] px-4 py-3">

                  <h2 className="text-sm font-bold">
                    {answers.length}{" "}
                    {answers.length === 1
                      ? "Answer"
                      : "Answers"}
                  </h2>

                  <select
                    value={sort}
                    aria-label="Sort answers"
                    onChange={(event) =>
                      setSort(
                        event.target.value === "original"
                          ? "original"
                          : "helpful"
                      )
                    }
                    className="rounded-lg border border-[#dce4d8] bg-white px-3 py-2 text-xs outline-none"
                  >
                    <option value="helpful">
                      Most helpful
                    </option>

                    <option value="original">
                      Original order
                    </option>
                  </select>

                </div>

                {thread.is_owner&&thread.status==="resolved"&&<div className="p-3 text-sm"><Link href="/seller-tools" className="underline">30-day outcome check-in</Link><button className="ml-3 underline" onClick={()=>void supabase.rpc("set_public_library_opt_in",{p_question:thread.id,p_opt_in:true}).then(({error})=>window.alert(error?.message||"Public library sharing enabled only when the answer author also consents."))}>Opt in to public library</button><button className="ml-3 underline" onClick={()=>void supabase.rpc("set_public_library_opt_in",{p_question:thread.id,p_opt_in:false}).then(({error})=>window.alert(error?.message||"Public sharing disabled."))}>Opt out</button></div>}
                {thread.answers.length>=3&&<div className="p-4"><AnswerSummary questionId={thread.id} answerCount={thread.answers.length}/></div>}
                {/* ANSWER LIST */}

                <div className="divide-y divide-[#edf0eb]">

                  {answers.map((item) => {
                    const accepted =
                      thread.accepted_answer_id === item.id;

                    return (
                      <article
                        key={item.id}
                        id={"answer-"+item.id}
                        className={`p-4 ${
                          accepted
                            ? "border-l-4 border-l-[#34785a] bg-[#f8fcf5]"
                            : ""
                        }`}
                      >

                        {accepted && (
                          <p className="mb-3 text-xs font-bold text-[#34785a]">
                            ✓ Accepted solution
                          </p>
                        )}

                        <div className="flex items-start gap-3">

                          {/* VOTE BUTTON */}

                          <button
                            type="button"
                            disabled={busy}
                            aria-pressed={item.has_voted}
                            aria-label="Mark answer helpful"
                            onClick={() =>
                              void toggleVote(item.id)
                            }
                            className={`flex w-10 shrink-0 flex-col items-center gap-1 rounded-xl py-2.5 disabled:opacity-50 ${
                              item.has_voted
                                ? "bg-[#102e25] text-white"
                                : "bg-[#edf3e8] text-[#34785a]"
                            }`}
                          >
                            <span className="text-xl font-bold leading-none">
                              ↑
                            </span>

                            <span className="text-xs font-bold">
                              {item.vote_count || 0}
                            </span>

                          </button>

                          {/* ANSWER BODY */}

                          <div className="min-w-0 flex-1">

                            <div className="flex items-center gap-2">

                              <Avatar
                                name={item.display_name || "Seller"}
                              />

                              <div>

                                <p className="break-words text-xs font-bold">
                                  {item.display_name || "Seller"}
                                </p>

                                <p className="mt-0.5 text-[10px] text-gray-400">
                                  {item.seller_card ? [item.seller_card.category,item.seller_card.platform,item.seller_card.order_band,item.seller_card.region,item.seller_card.verified?"Verified seller":"",item.seller_card.reputation?.accepted_answers?item.seller_card.reputation.accepted_answers+" accepted solutions":""].filter(Boolean).join(" · ") : "Community seller"}
                                </p>

                              </div>

                            </div>

                            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-gray-600">
                              {item.content}
                            </p>

                            {/* ANSWER ACTIONS */}

                            <div className="mt-3 flex flex-wrap items-center gap-2">

                              <span className="text-[11px] text-gray-400">
                                {item.has_voted
                                  ? "Marked helpful"
                                  : `${item.vote_count || 0} helpful votes`}
                              </span>

                              {item.is_author&&<button type="button" disabled={busy} onClick={()=>void supabase.rpc("set_answer_public_library_opt_in",{p_answer:item.id,p_opt_in:!item.public_library_opt_in}).then(({error})=>{if(error)window.alert(error.message);else refreshThread()})} className="rounded-full border px-2 py-1 text-xs">{item.public_library_opt_in?"Withdraw public-library consent":"Allow public-library sharing"}</button>}
                              {thread.is_owner&&<button type="button" disabled={busy} onClick={()=>void markOwnerHelpful(item.id,!item.owner_helpful)} className="rounded-full border px-2 py-1 text-xs">{item.owner_helpful?"✓ Owner marked helpful":"Mark helpful (owner)"}</button>}
                              {thread.is_owner &&
                                isOpen &&
                                !accepted && (

                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      void acceptAnswer(item.id)
                                    }
                                    className="rounded-full border border-green-200 px-3 py-1.5 text-[11px] font-semibold text-green-700 hover:bg-green-50 disabled:opacity-50"
                                  >
                                    ✓ Accept solution
                                  </button>

                                )}

                              <div className="ml-auto">

                                <ReportButton
                                  type="answer"
                                  id={item.id}
                                />

                              </div>

                            </div>

                          </div>

                        </div>

                      </article>
                    );
                  })}

                  {/* EMPTY STATE */}

                  {answers.length === 0 && (
                    <div className="px-4 py-10 text-center">

                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#edf3e8] text-xl font-bold text-[#34785a]">
                        ?
                      </div>

                      <h3 className="mt-3 text-sm font-bold">
                        No answers yet
                      </h3>

                      <p className="mt-1 text-xs text-gray-500">
                        {isOpen
                          ? "Be the first to share a solution."
                          : "No answers are available."}
                      </p>

                      {isOpen && (
                        <a
                          href="#write-answer"
                          onClick={() => setEditorOpen(true)}
                          className="mt-3 inline-block rounded-full bg-[#edf3e8] px-4 py-2 text-xs font-semibold text-[#34785a]"
                        >
                          Write an answer
                        </a>
                      )}

                    </div>
                  )}

                </div>

              </section>

              <footer className="py-3 text-center text-[10px] text-gray-400">
                Consult · Real experiences. Better decisions.
              </footer>

            </>
          )}

        </main>

        {/* RIGHT SIDEBAR */}

        <aside className="hidden space-y-3 lg:sticky lg:top-[68px] lg:block">

          {thread && !loading && !error && (
            <section className={`${card} p-4`}>

              <h2 className="text-sm font-bold">
                Discussion details
              </h2>

              <div className="mt-3 grid grid-cols-2 gap-2">

                <div className="rounded-lg bg-[#f7f8f4] p-3">

                  <p className="text-xl font-bold">
                    {thread.answers.length}
                  </p>

                  <p className="text-[10px] text-gray-500">
                    Answers
                  </p>

                </div>

                <div className="rounded-lg bg-[#f7f8f4] p-3">

                  <p className="text-xl font-bold">
                    {thread.me_too_count || 0}
                  </p>

                  <p className="text-[10px] text-gray-500">
                    Me too
                  </p>

                </div>

              </div>

              <div className="mt-3 flex justify-between gap-2 border-t border-[#edf0eb] pt-3 text-xs">

                <span className="text-gray-500">
                  Platform
                </span>

                <span className="font-semibold">
                  {thread.platform || "Other"}
                </span>

              </div>

            </section>
          )}

          {/* GUIDELINES */}

          <section className={`${card} p-4`}>

            <h2 className="text-sm font-bold">
              Community guidelines
            </h2>

            <div className="mt-3 space-y-3">

              {[
                "Share genuine experiences.",
                "Respect other sellers.",
                "Protect private information.",
                "Avoid promotional spam.",
                "Report inappropriate content.",
              ].map((rule, index) => (

                <div
                  key={rule}
                  className="flex items-start gap-2"
                >

                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#edf3e8] text-[10px] font-bold text-[#34785a]">
                    {index + 1}
                  </span>

                  <p className="text-[11px] leading-5 text-gray-500">
                    {rule}
                  </p>

                </div>

              ))}

            </div>

          </section>

          {/* LIBRARY */}

          <section className="rounded-xl bg-[#102e25] p-4 text-white">

            <p className="text-xl font-black text-[#d6f77b]">
              consult.
            </p>

            <h2 className="mt-3 text-sm font-bold">
              Knowledge Library
            </h2>

            <p className="mt-2 text-xs leading-5 text-white/70">
              Discover practical solutions from
              experienced online sellers.
            </p>

            <Link
              href="/library"
              className="mt-3 block rounded-lg bg-[#d6f77b] px-3 py-2.5 text-center text-xs font-bold text-[#102e25]"
            >
              Explore library →
            </Link>

          </section>

        </aside>

      </div>

      {/* SUCCESS TOAST */}

      {success && (
        <div
          role="status"
          className="fixed bottom-4 left-4 right-4 z-50 flex items-center gap-3 rounded-xl bg-[#102e25] px-4 py-3 text-white shadow-lg sm:left-auto sm:max-w-sm"
        >

          <span className="font-bold text-[#d6f77b]">
            ✓
          </span>

          <p className="flex-1 text-xs font-medium">
            {success}
          </p>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setSuccess("")}
          >
            ×
          </button>

        </div>
      )}

    </div>
  );
}
