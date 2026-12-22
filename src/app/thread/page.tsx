
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import PageShell from "@/components/PageShell";

type Answer = {
  id: string;
  content: string;
  display_name: string;
  vote_count: number;
  has_voted: boolean;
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

export default function ThreadPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;

  const [thread, setThread] = useState<Thread | null>(null);
  const [answer, setAnswer] = useState("");
  const [identity, setIdentity] = useState("anonymous");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [writing, setWriting] = useState(false);
  const [sort, setSort] = useState("helpful");
  const [notice, setNotice] = useState("");

  // Load question

  const loadThread = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    const { data, error } = await supabase.rpc(
      "get_thread",
      { p_question: id }
    );

    if (error || !data) {
      setMessage(error?.message || "Question not found.");
      return;
    }

    setThread(data);
  }, [id, router]);

  // Load profile

  useEffect(() => {
    async function initialize() {
      try {
        await loadThread();

        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) return;

        const { data } = await supabase
          .from("profiles")
          .select("default_identity")
          .eq("id", user.id)
          .maybeSingle();

        if (data) {
          setIdentity(
            data.default_identity === "public"
              ? "public"
              : "anonymous"
          );
        }
      } catch {
        setMessage("Unable to load discussion.");
      }
    }

    initialize();
  }, [loadThread]);

  // Post answer

  async function submitAnswer(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (busy || thread?.status !== "open") return;

    if (answer.trim().length < 3) {
      setMessage("Please write your answer.");
      return;
    }

    if (!reviewed) {
      setMessage("Please review your answer first.");
      return;
    }

    setBusy(true);
    setMessage("");
    setNotice("");

    try {
      const { error } = await supabase.rpc(
        "post_answer",
        {
          p_question: id,
          p_content: answer.trim(),
          p_identity: identity,
        }
      );

      if (error) {
        setMessage(error.message);
      } else {
        setAnswer("");
        setReviewed(false);
        setWriting(false);
        setNotice("Your answer has been posted.");
        await loadThread();
      }
    } catch {
      setMessage("Unable to confirm submission. Refresh before retrying.");
    } finally {
      setBusy(false);
    }
  }

  // Voting and accepting answers

  async function react(
    type: "vote" | "me_too" | "accept",
    answerId?: string
  ) {
    if (busy || !thread) return;

    if (type !== "me_too" && !answerId) return;

    if (
      type === "accept" &&
      (!thread.is_owner || thread.status !== "open")
    ) return;

    setBusy(true);
    setMessage("");
    setNotice("");

    try {
      const result =
        type === "vote"
          ? await supabase.rpc("toggle_vote", {
              p_answer: answerId,
            })
          : type === "me_too"
          ? await supabase.rpc("toggle_me_too", {
              p_question: id,
            })
          : await supabase.rpc("accept_answer", {
              p_question: id,
              p_answer: answerId,
            });

      if (result.error) {
        setMessage(result.error.message);
      } else {
        if (type === "accept") {
          setNotice("Question resolved.");
        }

        await loadThread();
      }
    } catch {
      setMessage("Unable to confirm action. Refresh before retrying.");
    } finally {
      setBusy(false);
    }
  }

  // Share discussion

  async function shareQuestion() {
    try {
      await navigator.clipboard.writeText(
        window.location.href
      );

      setNotice("Discussion link copied.");
    } catch {
      setMessage("Unable to copy link.");
    }
  }

  // Loading state

  if (!thread) {
    return (
      <PageShell title="Discussion">
        <div className="py-16 text-center">

          <p className="text-sm text-gray-500">
            {message || "Loading discussion..."}
          </p>

          {message && (
            <Link
              href="/home"
              className="mt-4 inline-block text-sm font-semibold text-green-800"
            >
              Back to community
            </Link>
          )}

        </div>
      </PageShell>
    );
  }

  // Sort answers

  const answers = [...(thread.answers || [])].sort(
    (a, b) => {
      const aAccepted =
        a.id === thread.accepted_answer_id;

      const bAccepted =
        b.id === thread.accepted_answer_id;

      if (aAccepted !== bAccepted) {
        return aAccepted ? -1 : 1;
      }

      if (sort === "helpful") {
        return b.vote_count - a.vote_count;
      }

      return 0;
    }
  );

  const buttonStyle =
    "rounded-full px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50";

  return (
    <PageShell title="Discussion">

      <div className="mx-auto max-w-3xl text-[#183c35]">

        {/* Back navigation */}

        <Link
          href="/home"
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-green-900"
        >
          ← Community
        </Link>

        <div className="mt-5 overflow-hidden rounded-2xl border border-gray-200 bg-white">

          {/* Question */}

          <article className="p-5 sm:p-8">

            {/* Author */}

            <div className="flex items-center gap-3">

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e8efe5] text-base font-bold">
                {(thread.display_name || "S")
                  .charAt(0)
                  .toUpperCase()}
              </div>

              <div className="min-w-0 flex-1">

                <p className="break-words text-sm font-semibold">
                  {thread.display_name}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  {thread.platform} · {thread.category}
                </p>

              </div>

              <button
                type="button"
                onClick={shareQuestion}
                className="rounded-full px-3 py-2 text-xs text-gray-500 hover:bg-gray-100"
              >
                Share ↗
              </button>

            </div>

            {/* Topic */}

            <div className="mt-5 flex flex-wrap items-center gap-3">

              <span className="rounded-md bg-[#edf3e8] px-3 py-1 text-xs font-medium text-green-800">
                {thread.topic}
              </span>

              <span className="text-xs capitalize text-gray-400">
                {thread.status === "resolved"
                  ? "✓ Resolved"
                  : thread.status}
              </span>

            </div>

            {/* Title */}

            <h1 className="mt-4 break-words text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
              {thread.title}
            </h1>

            {/* Description */}

            <p className="mt-5 whitespace-pre-wrap break-words text-[15px] leading-7 text-gray-600">
              {thread.description}
            </p>

            {/* Question actions */}

            <div className="mt-6 flex flex-wrap items-center gap-2">

              <button
                type="button"
                disabled={busy}
                aria-pressed={thread.has_me_too}
                onClick={() => react("me_too")}
                className={`${buttonStyle} ${
                  thread.has_me_too
                    ? "bg-[#d6f77b] text-[#183c35]"
                    : "bg-gray-100 hover:bg-gray-200"
                }`}
              >
                ↑ {thread.me_too_count} Me too
              </button>

              <a
                href="#answers"
                className="rounded-full px-3 py-2 text-sm text-gray-500 hover:bg-gray-100"
              >
                {answers.length} Answers
              </a>

              {thread.status === "open" && (
                <button
                  type="button"
                  onClick={() => setWriting(true)}
                  className="ml-auto rounded-full bg-[#183c35] px-5 py-2.5 text-sm font-medium text-white hover:bg-green-900"
                >
                  Write answer
                </button>
              )}

            </div>

          </article>

          {/* Messages */}

          {message && (
            <div
              role="alert"
              className="mx-5 mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {message}

              <button
                type="button"
                aria-label="Dismiss error"
                onClick={() => setMessage("")}
                className="float-right"
              >
                ×
              </button>

            </div>
          )}

          {notice && (
            <div
              role="status"
              className="mx-5 mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800"
            >
              {notice}

              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setNotice("")}
                className="float-right"
              >
                ×
              </button>

            </div>
          )}

          {/* Answer composer */}

          {thread.status === "open" && (

            <section className="border-t border-gray-100 p-5 sm:px-8">

              {!writing ? (

                <button
                  type="button"
                  onClick={() => setWriting(true)}
                  className="w-full rounded-full border border-gray-200 bg-gray-50 px-5 py-3.5 text-left text-sm text-gray-400 transition-colors hover:border-green-700 hover:bg-white"
                >
                  Join the discussion...
                </button>

              ) : (

                <form onSubmit={submitAnswer}>

                  <div className="flex flex-wrap items-center justify-between gap-3">

                    <h2 className="font-semibold">
                      Your answer
                    </h2>

                    <select
                      aria-label="Posting identity"
                      value={identity}
                      disabled={busy}
                      onChange={(e) => {
                        setIdentity(e.target.value);
                        setReviewed(false);
                      }}
                      className="rounded-full border border-gray-200 bg-gray-50 px-3 py-2 text-xs outline-none"
                    >
                      <option value="anonymous">
                        Anonymous
                      </option>

                      <option value="public">
                        Public name
                      </option>

                    </select>

                  </div>

                  <textarea
                    autoFocus
                    required
                    minLength={3}
                    maxLength={5000}
                    rows={5}
                    value={answer}
                    disabled={busy}
                    onChange={(e) => {
                      setAnswer(e.target.value);
                      setReviewed(false);
                    }}
                    placeholder="Share your experience. What worked for you?"
                    className="mt-4 w-full resize-y rounded-xl border border-gray-200 bg-white p-4 text-sm leading-7 outline-none focus:border-green-700"
                  />

                  <p className="mt-2 text-right text-xs text-gray-400">
                    {answer.length}/5000
                  </p>

                  <label className="mt-4 flex items-start gap-3">

                    <input
                      type="checkbox"
                      required
                      checked={reviewed}
                      disabled={busy}
                      onChange={(e) =>
                        setReviewed(e.target.checked)
                      }
                      className="mt-0.5 h-4 w-4 accent-green-800"
                    />

                    <span className="text-xs leading-relaxed text-gray-500">
                      I have removed sensitive and private information.
                    </span>

                  </label>

                  <div className="mt-5 flex justify-end gap-3">

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setWriting(false)}
                      className="rounded-full px-5 py-2.5 text-sm text-gray-500 hover:bg-gray-100"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={
                        busy ||
                        !reviewed ||
                        answer.trim().length < 3
                      }
                      className="rounded-full bg-[#183c35] px-5 py-2.5 text-sm font-medium text-white hover:bg-green-900 disabled:opacity-40"
                    >
                      {busy ? "Posting..." : "Post answer"}
                    </button>

                  </div>

                </form>

              )}

            </section>

          )}

          {/* Answers heading */}

          <div
            id="answers"
            className="flex scroll-mt-24 items-center justify-between gap-3 border-y border-gray-100 px-5 py-4 sm:px-8"
          >

            <h2 className="text-base font-bold">
              {answers.length}{" "}
              {answers.length === 1 ? "Answer" : "Answers"}
            </h2>

            <select
              aria-label="Sort answers"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-full bg-gray-100 px-3 py-2 text-xs font-medium outline-none"
            >
              <option value="helpful">
                Most helpful
              </option>

              <option value="original">
                Original order
              </option>

            </select>

          </div>

          {/* No answers */}

          {answers.length === 0 && (

            <div className="px-5 py-14 text-center">

              <p className="font-semibold">
                No answers yet
              </p>

              <p className="mt-2 text-sm text-gray-500">
                {thread.status === "open"
                  ? "Be the first to share your experience."
                  : "This discussion is closed."}
              </p>

            </div>

          )}

          {/* Answer list */}

          <div className="divide-y divide-gray-100">

            {answers.map((item) => {

              const accepted =
                thread.accepted_answer_id === item.id;

              return (

                <article
                  key={item.id}
                  className="p-5 sm:p-8"
                >

                  {accepted && (

                    <div className="mb-4 flex items-center gap-2 text-xs font-semibold text-green-700">
                      ✓ Accepted answer
                    </div>

                  )}

                  <div className="flex items-start gap-3">

                    {/* Avatar */}

                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e8efe5] text-sm font-semibold">
                      {(item.display_name || "S")
                        .charAt(0)
                        .toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">

                      <p className="break-words text-sm font-semibold">
                        {item.display_name}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        Community member
                      </p>

                      {/* Answer content */}

                      <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-gray-600">
                        {item.content}
                      </p>

                      {/* Answer actions */}

                      <div className="mt-4 flex flex-wrap items-center gap-2">

                        <button
                          type="button"
                          disabled={busy}
                          aria-pressed={item.has_voted}
                          onClick={() =>
                            react("vote", item.id)
                          }
                          className={`${buttonStyle} ${
                            item.has_voted
                              ? "bg-[#d6f77b] text-[#183c35]"
                              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                          }`}
                        >
                          ↑ {item.vote_count} Helpful
                        </button>

                        {thread.is_owner &&
                          thread.status === "open" && (

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    "Accept this answer and resolve the question?"
                                  )
                                ) {
                                  react("accept", item.id);
                                }
                              }}
                              className="rounded-full px-3 py-2 text-xs font-semibold text-green-800 hover:bg-green-50 disabled:opacity-50"
                            >
                              ✓ Accept answer
                            </button>

                          )}

                      </div>

                    </div>

                  </div>

                </article>

              );
            })}

          </div>

          {/* Closed discussion */}

          {thread.status !== "open" && (

            <div className="border-t border-gray-100 bg-[#f7f9f5] p-5 text-center">

              <p className="text-sm font-semibold text-green-800">
                {thread.status === "resolved"
                  ? "✓ This question has been resolved."
                  : "This discussion is closed."}
              </p>

            </div>

          )}

        </div>

        <div className="py-8 text-center">

          <Link
            href="/home"
            className="text-xs font-medium text-gray-500 hover:text-green-800"
          >
            Explore more discussions →
          </Link>

        </div>

      </div>

    </PageShell>
  );
}
