import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { apiFetch } from "@/lib/api";
export const platforms = ["Meesho", "Amazon", "Flipkart", "Shopify", "Instagram", "Myntra", "Own Website", "Other"];
export const topics = ["Returns and RTO", "Shipping", "Payments", "GST and Tax", "Product Listing", "Marketing", "Account Issues", "Other"];
export const categories = ["Fashion and Clothing", "Electronics", "Beauty and Personal Care", "Home and Kitchen", "Accessories", "Jewellery", "Other"];
export const experiences = ["Just getting started", "Less than 1 year", "1-3 years", "More than 3 years"];
export const regions = ["North India", "South India", "East India", "West India", "Central India", "North East India"];
export type SellerCard = {
    platform?: string;
    platforms?: string[];
    category?: string;
    order_band?: string;
    region?: string;
    experience?: string;
    verified?: boolean;
    reputation?: {
        helpful_votes: number;
        accepted_answers: number;
        successful_outcomes: number;
    };
};
export type Profile = {
    id: string;
    full_name?: string;
    business_name?: string;
    platform?: string;
    platforms?: string[];
    category?: string;
    city?: string;
    monthly_orders?: string;
    business_region?: string;
    experience_band?: string;
    expertise?: string[];
    default_identity?: "anonymous" | "public";
    team_size?: string;
    shipping_method?: string;
    is_suspended?: boolean;
};
export type Question = {
    id: string;
    title: string;
    description?: string;
    platform?: string;
    category?: string;
    topic?: string;
    display_name?: string;
    seller_card?: SellerCard;
    status: string;
    answer_count?: number;
    helpful_count?: number;
    me_too_count?: number;
    created_at?: string;
    match_score?: number;
    match_reasons?: string[];
    accepted_solution?: string | null;
    solution_date?: string | null;
    outcome?: string | null;
    freshness?: string;
};
export type Answer = {
    id: string;
    content: string;
    display_name?: string;
    vote_count?: number;
    has_voted?: boolean;
    owner_helpful?: boolean;
    is_author?: boolean;
    public_library_opt_in?: boolean;
    seller_card?: SellerCard;
    created_at?: string;
};
export type Thread = Question & {
    is_owner: boolean;
    accepted_answer_id: string | null;
    has_me_too: boolean;
    answers: Answer[];
    privacy_mode?: string;
    public_library_opt_in?: boolean;
};
export type Notice = {
    id: string;
    type: string;
    title: string;
    message: string;
    question_id: string;
    answer_id?: string;
    is_read: boolean;
    created_at: string;
};
export type NotificationData = {
    unread_count: number;
    notifications: Notice[];
};
export type Outcome = {
    question_id: string;
    answer_id: string;
    title: string;
    due_at: string;
    ready: boolean;
    result?: string | null;
    notes?: string | null;
};
export type Verification = {
    id: string;
    status: string;
    submitted_at: string;
    reviewed_at?: string;
    review_note?: string;
    object_path?: string;
    platform?: string;
    category?: string;
};
export type Review = {
    review_id: string;
    title: string;
    description: string;
    platform: string;
    topic: string;
    mode: string;
    expires_at: string;
    aiApplied?: boolean;
    warning?: string | null;
};
export type Summary = {
    overview: string;
    recommendations: {
        text: string;
        answerIds: string[];
    }[];
    disagreements: string;
    answerCount: number;
    totalAnswers: number;
    generatedAt: string;
};
export function errorText(e: unknown): string { return e && typeof e === "object" && "message" in e ? String(e.message) : "Something went wrong. Please try again."; }
export async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> { const { data, error } = await supabase.rpc(name, args); if (error)
    throw new Error(error.message); return data as T; }
export async function api<T>(path: string, body: unknown): Promise<T> { const res = await apiFetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); const data = await res.json().catch(() => ({ error: "Unable to read server response." })); if (!res.ok)
    throw new Error(data.error || data.message || "Request failed."); return data as T; }
export function useLoad<T>(loader: () => Promise<T>, deps: unknown[] = []) {
    const [data, setData] = useState<T>();
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [revision, setRevision] = useState(0);
    const refresh = useCallback(() => setRevision(x => x + 1), []);
    useEffect(() => { let live = true; setLoading(true); setError(""); loader().then(x => { if (live)
        setData(x); }).catch(e => { if (live)
        setError(errorText(e)); }).finally(() => { if (live)
        setLoading(false); }); return () => { live = false; }; }, [...deps, revision]);
    return { data, error, loading, refresh, setData };
}
export function useAsyncAction() { const [busy, setBusy] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState(""); const run = async (fn: () => Promise<void>) => { if (busy)
    return; setBusy(true); setError(""); setNotice(""); try {
    await fn();
}
catch (e) {
    setError(errorText(e));
}
finally {
    setBusy(false);
} }; return { busy, error, notice, run, setNotice, setError }; }
export const list = <T,>(data: unknown): T[] => Array.isArray(data) ? data as T[] : [];
export function ago(value?: string) { if (!value)
    return ""; const n = new Date(value).getTime(); if (!Number.isFinite(n))
    return ""; const mins = Math.max(0, Math.round((Date.now() - n) / 60000)); return mins < 1 ? "Just now" : mins < 60 ? mins + "m ago" : mins < 1440 ? Math.floor(mins / 60) + "h ago" : mins < 10080 ? Math.floor(mins / 1440) + "d ago" : new Date(n).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); }
export function dateText(value?: string | null) { if (!value)
    return "—"; const d = new Date(value); return Number.isFinite(d.getTime()) ? d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"; }
export function fileBase64(file: Blob) { return new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result).split(",")[1]); r.onerror = () => reject(Error("Could not read file.")); r.readAsDataURL(file); }); }
