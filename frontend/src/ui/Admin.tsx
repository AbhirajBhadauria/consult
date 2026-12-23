import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ShieldCheck, UsersRound, MessageSquare, Flag, CheckCircle2, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { useAuth } from "./context";
import { Alert, Button, Card, Dialog, Empty, Field, Input, Layout, LoadError, Loading, PageHeader, Pill, Select, Textarea } from "./design";
import { api, dateText, rpc, useAsyncAction, useLoad, type Verification } from "./data";
type User = {
    id: string;
    full_name: string;
    platform: string;
    category: string;
    is_suspended: boolean;
    created_at?: string;
};
type Content = {
    id: string;
    title: string;
    content: string;
    is_hidden: boolean;
    created_at?: string;
};
type Report = {
    id: string;
    content_type: "question" | "answer";
    question_id: string;
    answer_id: string | null;
    title: string;
    content: string;
    platform?: string;
    reason: string;
    details?: string;
    status: string;
    created_at: string;
    is_hidden: boolean;
};
type Dashboard = {
    total_sellers: number;
    total_questions: number;
    total_answers: number;
    resolved_questions: number;
    open_questions: number;
    total_votes: number;
    new_sellers: number;
    new_questions: number;
    recent_questions: {
        id: string;
        title: string;
        status: string;
        platform: string;
        created_at: string;
        is_hidden: boolean;
    }[];
};
type Decision = {
    title: string;
    name: string;
    args: Record<string, unknown>;
    reasonKey: string;
};
const nav = [["/admin", "Overview"], ["/admin/users", "Sellers"], ["/admin/moderation", "Content"], ["/admin/reports", "Reports"], ["/admin/tools", "Verification"]];
function Results({ data, children }: {
    data: {
        loading: boolean;
        error: string;
        refresh: () => void;
    };
    children: React.ReactNode;
}) { return data.loading ? <Loading /> : data.error ? <LoadError error={data.error} onRetry={data.refresh}/> : <>{children}</>; }
export default function Admin() { const { admin } = useAuth(); const loc = useLocation(); return !admin ? <Layout><Card><Empty icon={ShieldCheck} title="Administrator access required" description="This area is restricted to authorised administrators."/></Card></Layout> : <Layout><PageHeader title="Administration" description="Manage the seller community and keep discussions trustworthy."/><nav className="admin-nav">{nav.map(([to, label]) => <NavLink key={to} end={to === "/admin"} to={to}>{label}</NavLink>)}</nav>{loc.pathname === "/admin/users" ? <Sellers /> : loc.pathname === "/admin/moderation" ? <Moderation /> : loc.pathname === "/admin/reports" ? <Reports /> : loc.pathname === "/admin/tools" ? <Verifications /> : <Overview />}</Layout>; }
function useDecision(refresh: () => void) { const [decision, setDecision] = useState<Decision | null>(null), [reason, setReason] = useState(""); const a = useAsyncAction(); const open = (d: Decision) => { setDecision(d); setReason(""); a.setError(""); a.setNotice(""); }; const dialog = decision && <Dialog title={decision.title} onClose={() => setDecision(null)}><form className="form-stack" onSubmit={e => { e.preventDefault(); void a.run(async () => { await rpc(decision.name, { ...decision.args, [decision.reasonKey]: reason.trim() }); setDecision(null); refresh(); a.setNotice("Action recorded."); }); }}><Field label="Reason (required)"><Textarea required minLength={5} maxLength={500} rows={4} value={reason} onChange={e => setReason(e.target.value)}/></Field><Alert>{a.error}</Alert><Button type="submit" disabled={a.busy || reason.trim().length < 5}>Confirm action</Button></form></Dialog>; return { open, dialog, notice: a.notice }; }
function Overview() { const data = useLoad(() => rpc<Dashboard>("get_admin_dashboard")); const d = data.data; return <Results data={data}>{d && <><div className="admin-stats">{[["Sellers", d.total_sellers], ["Questions", d.total_questions], ["Answers", d.total_answers], ["Resolved", d.resolved_questions], ["Open", d.open_questions], ["Helpful votes", d.total_votes]].map(([label, value]) => <Card key={label}><span className="muted">{label}</span><strong>{value}</strong></Card>)}</div><Card><h2>Recent activity</h2><p className="muted">{d.new_sellers} new sellers and {d.new_questions} new questions in the last 7 days.</p>{d.recent_questions?.length ? d.recent_questions.map(q => <div className="record-row" key={q.id}><div><Link to={"/thread/" + q.id} className="text-link">{q.title}</Link><p className="hint">{q.platform} · {dateText(q.created_at)}</p></div><Pill tone={q.status === "resolved" ? "success" : "neutral"}>{q.is_hidden ? "Hidden" : q.status}</Pill></div>) : <Empty title="No questions yet"/>}</Card></>}</Results>; }
function Sellers() { const data = useLoad(() => rpc<User[]>("get_admin_users")); const [search, setSearch] = useState(""), d = useDecision(data.refresh); const rows = (data.data || []).filter(x => [x.full_name, x.platform, x.category].some(v => v?.toLowerCase().includes(search.toLowerCase()))); return <><Alert kind="success">{d.notice}</Alert><Card><h2>Seller accounts</h2><Input aria-label="Search sellers" placeholder="Search sellers" value={search} onChange={e => setSearch(e.target.value)}/><Results data={data}>{rows.length ? rows.map(x => <div className="record-row" key={x.id}><div><b>{x.full_name}</b><p className="hint">{x.platform} · {x.category}</p><Pill>{x.is_suspended ? "Suspended" : "Active"}</Pill></div><Button variant="secondary" onClick={() => d.open({ title: x.is_suspended ? "Restore account" : "Suspend account", name: "admin_set_suspension", args: { p_user_id: x.id, p_suspended: !x.is_suspended }, reasonKey: "p_reason" })}>{x.is_suspended ? "Restore" : "Suspend"}</Button></div>) : <Empty title="No sellers match your search"/>}</Results></Card>{d.dialog}</>; }
function Pager({ page, setPage, more }: {
    page: number;
    setPage: (v: number) => void;
    more: boolean;
}) { return (page > 0 || more) && <div className="pagination"><Button variant="secondary" disabled={!page} onClick={() => setPage(page - 1)}><ChevronLeft size={16}/> Previous</Button><span>Page {page + 1}</span><Button variant="secondary" disabled={!more} onClick={() => setPage(page + 1)}>Next <ChevronRight size={16}/></Button></div>; }
function Moderation() { const [kind, setKind] = useState("questions"), [search, setSearch] = useState(""), [hidden, setHidden] = useState("all"), [page, setPage] = useState(0); const data = useLoad(() => rpc<Content[]>("get_admin_content", { p_type: kind, p_search: search, p_hidden: hidden === "all" ? null : hidden === "hidden", p_offset: page * 50 }), [kind, search, hidden, page]); const d = useDecision(data.refresh); return <><Alert kind="success">{d.notice}</Alert><Card><h2>Content moderation</h2><div className="filter-row"><Select value={kind} onChange={e => { setKind(e.target.value); setPage(0); }} aria-label="Content type"><option value="questions">Questions</option><option value="answers">Answers</option></Select><Select value={hidden} onChange={e => { setHidden(e.target.value); setPage(0); }} aria-label="Visibility"><option value="all">All content</option><option value="hidden">Hidden</option><option value="visible">Visible</option></Select></div><Input value={search} placeholder="Search content" aria-label="Search content" onChange={e => { setSearch(e.target.value); setPage(0); }}/><Results data={data}>{data.data?.length ? data.data.map(x => <div className="record-row outcome-row" key={x.id}><div className="inline-between"><b>{x.title}</b><Pill>{x.is_hidden ? "Hidden" : "Visible"}</Pill></div><p className="body-copy">{x.content}</p><Button variant="secondary" onClick={() => d.open({ title: x.is_hidden ? "Restore content" : "Hide content", name: "admin_set_content_visibility", args: { p_type: kind, p_id: x.id, p_hidden: !x.is_hidden }, reasonKey: "p_reason" })}>{x.is_hidden ? "Restore" : "Hide content"}</Button></div>) : <Empty title="No matching content"/>}</Results></Card><Pager page={page} setPage={setPage} more={(data.data?.length || 0) >= 50}/>{d.dialog}</>; }
function Reports() { const [status, setStatus] = useState("pending"), [search, setSearch] = useState(""), [page, setPage] = useState(0); const data = useLoad(() => rpc<{
    pending_count: number;
    reviewed_count: number;
    dismissed_count: number;
    reports: Report[];
}>("get_admin_reports", { p_status: status, p_search: search, p_offset: page * 50 }), [status, search, page]); const d = useDecision(data.refresh); const rows = data.data?.reports || []; return <><Alert kind="success">{d.notice}</Alert><Card><h2>Community reports</h2><div className="filter-row"><Select aria-label="Report status" value={status} onChange={e => { setStatus(e.target.value); setPage(0); }}>{["pending", "reviewed", "dismissed", "all"].map(s => <option key={s}>{s}</option>)}</Select><Input aria-label="Search reports" placeholder="Search reports" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }}/></div><Results data={data}><p className="muted">{data.data?.pending_count || 0} pending reports</p>{rows.length ? rows.map(r => <div className="record-row outcome-row" key={r.id}><div className="inline-between"><b>{r.title}</b><Pill>{r.status}</Pill></div><p>{r.content}</p><Alert kind="info">{r.reason}{r.details && ": " + r.details}</Alert><p className="hint">{r.content_type} · {dateText(r.created_at)} · {r.is_hidden ? "Hidden" : "Visible"}</p><div className="button-row"><Link className="text-link" to={"/thread/" + r.question_id}>Open discussion</Link>{r.status === "pending" && ["reviewed", "dismissed"].map(s => <Button key={s} variant="secondary" onClick={() => d.open({ title: s === "reviewed" ? "Mark report reviewed" : "Dismiss report", name: "admin_review_report", args: { p_report_id: r.id, p_status: s }, reasonKey: "p_reason" })}>{s === "reviewed" ? "Mark reviewed" : "Dismiss"}</Button>)}<Button variant="secondary" onClick={() => d.open({ title: r.is_hidden ? "Restore reported content" : "Hide reported content", name: "admin_set_content_visibility", args: { p_type: r.content_type === "question" ? "questions" : "answers", p_id: r.content_type === "question" ? r.question_id : r.answer_id, p_hidden: !r.is_hidden }, reasonKey: "p_reason" })}>{r.is_hidden ? "Restore" : "Hide content"}</Button></div></div>) : <Empty title="No reports found"/>}</Results></Card><Pager page={page} setPage={setPage} more={rows.length >= 50}/>{d.dialog}</>; }
function Verifications() { const [status, setStatus] = useState("pending"), [page, setPage] = useState(0), [evidence, setEvidence] = useState(""); const data = useLoad(() => rpc<Verification[]>("get_admin_verifications", { p_status: status, p_offset: page * 50 }), [status, page]); const d = useDecision(data.refresh), a = useAsyncAction(); return <><Alert kind="success">{d.notice}</Alert><Alert>{a.error}</Alert><Card><h2>Seller verification</h2><Select aria-label="Verification status" value={status} onChange={e => { setStatus(e.target.value); setPage(0); }}>{["pending", "approved", "rejected", "all"].map(s => <option key={s}>{s}</option>)}</Select><Results data={data}>{data.data?.length ? data.data.map(v => <div className="record-row outcome-row" key={v.id}><div className="inline-between"><b>{v.platform} · {v.category}</b><Pill>{v.status}</Pill></div><p className="hint">{dateText(v.submitted_at)} {v.review_note && " · " + v.review_note}</p><div className="button-row"><Button variant="secondary" disabled={a.busy || !v.object_path} onClick={() => void a.run(async () => { const r = await api<{
    signedUrl: string;
}>("/api/verification/evidence", { objectPath: v.object_path }); setEvidence(r.signedUrl); })}>View private evidence</Button>{v.status === "pending" && ["approved", "rejected"].map(s => <Button key={s} variant="secondary" onClick={() => d.open({ title: s === "approved" ? "Approve verification" : "Reject verification", name: "review_verification", args: { p_request: v.id, p_status: s }, reasonKey: "p_reason" })}>{s === "approved" ? "Approve" : "Reject"}</Button>)}</div></div>) : <Empty title="No verification requests"/>}</Results></Card><Pager page={page} setPage={setPage} more={(data.data?.length || 0) >= 50}/>{evidence && <Dialog title="Private seller evidence" onClose={() => setEvidence("")}><img className="evidence-image" src={evidence} alt="Seller-provided marketplace verification screenshot"/></Dialog>}{d.dialog}</>; }
