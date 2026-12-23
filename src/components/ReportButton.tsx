
"use client";

import { useState } from "react";
import { Flag, X, Loader2, CheckCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";

type ReportButtonProps = {
  type: "question" | "answer";
  id: string;
};

const reasons = [
  "Spam",
  "Harassment",
  "Misleading Information",
  "Personal Information",
  "Inappropriate Content",
  "Other",
];

export default function ReportButton({
  type,
  id,
}: ReportButtonProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function submitReport() {
    if (!reason || !id || loading) return;

    setLoading(true);
    setError("");

    try {
      const { data, error: reportError } =
        await supabase.rpc("report_content", {
          p_type: type,
          p_id: id,
          p_reason: reason,
          p_details: details.trim(),
        });

      if (reportError) throw reportError;

      if (data !== true) {
        throw new Error("Report submission failed.");
      }

      setSubmitted(true);
    } catch (err) {
      if (
        typeof err === "object" &&
        err !== null &&
        "message" in err
      ) {
        setError(String(err.message));
      } else {
        setError("Unable to submit report.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <>

      <button
        type="button"
        onClick={() => {
          setError("");
          setOpen(true);
        }}
        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs text-gray-500 hover:bg-red-50 hover:text-red-600"
      >
        <Flag size={14} />
        {submitted ? "Reported" : "Report"}
      </button>

      {open && (

        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">

          <section
            role="dialog"
            aria-modal="true"
            aria-label="Report content"
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-4 text-[#183c35] shadow-xl"
          >

            <div className="flex items-center justify-between">

              <h2 className="text-lg font-bold">
                Report {type}
              </h2>

              <button
                type="button"
                disabled={loading}
                aria-label="Close report"
                onClick={() => setOpen(false)}
                className="rounded-lg p-2 hover:bg-gray-100"
              >
                <X size={20} />
              </button>

            </div>

            {submitted ? (

              <div className="py-6 text-center">

                <CheckCircle
                  size={42}
                  className="mx-auto text-green-600"
                />

                <h3 className="mt-3 font-bold">
                  Report submitted
                </h3>

                <p className="mt-2 text-xs text-gray-500">
                  The moderation team will review your report.
                </p>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="mt-5 w-full rounded-lg bg-[#183c35] py-3 text-sm font-semibold text-white"
                >
                  Done
                </button>

              </div>

            ) : (

              <>

                <p className="mt-1 text-xs text-gray-500">
                  Select a reason for reporting this content.
                </p>

                <div className="mt-3 space-y-2">

                  {reasons.map((item) => (

                    <label
                      key={item}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-xs ${
                        reason === item
                          ? "border-[#34785a] bg-[#edf3e8]"
                          : "border-gray-200"
                      }`}
                    >

                      <input
                        type="radio"
                        name={`report-${type}-${id}`}
                        checked={reason === item}
                        disabled={loading}
                        onChange={() => setReason(item)}
                        className="accent-[#34785a]"
                      />

                      {item}

                    </label>

                  ))}

                </div>

                <label className="mt-3 block text-xs font-semibold">

                  Additional details (optional)

                  <textarea
                    value={details}
                    disabled={loading}
                    onChange={(event) =>
                      setDetails(event.target.value)
                    }
                    maxLength={1000}
                    rows={3}
                    placeholder="Explain the issue..."
                    className="mt-2 w-full resize-none rounded-lg border border-gray-200 p-3 text-sm outline-none focus:border-[#34785a]"
                  />

                </label>

                <p className="text-right text-[10px] text-gray-400">
                  {details.length}/1000
                </p>

                {error && (
                  <p
                    role="alert"
                    className="mt-2 rounded-lg bg-red-50 p-3 text-xs text-red-700"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  disabled={!reason || loading}
                  onClick={submitReport}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[#183c35] py-3 text-xs font-semibold text-white disabled:opacity-50"
                >

                  {loading && (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  )}

                  {loading
                    ? "Submitting..."
                    : "Submit report"}

                </button>

              </>

            )}

          </section>

        </div>

      )}

    </>
  );
}
