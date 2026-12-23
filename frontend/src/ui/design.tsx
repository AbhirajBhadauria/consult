import { useEffect, useRef, useState, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Bookmark, BookOpen, Check, ChevronDown, CircleHelp, House, Info, LayoutGrid, LogOut, Menu, Moon, Plus, Search, ShieldCheck, Sun, UserRound, UsersRound, Bell, PenLine, SlidersHorizontal, MessageSquare, Flag, X, LoaderCircle, CheckCircle2, AlertCircle, ExternalLink, Settings2, GraduationCap } from "lucide-react";
import { useAuth, useSaved, useTheme } from "./context";
import { ago, errorText, rpc, useLoad, type NotificationData, type Question, type SellerCard, topics, platforms } from "./data";
export function Brand({ to = "/" }: {
    to?: string;
}) { return <Link className="brand" to={to} aria-label="Consult home"><span className="brand-mark"><MessageSquare size={19} strokeWidth={2.3}/><span className="brand-dot"/></span><span>consult<span className="brand-period">.</span></span></Link>; }
export function Button({ variant = "primary", className = "", children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "secondary" | "ghost" | "danger";
    children: ReactNode;
}) { return <button className={`btn btn-${variant} ${className}`} {...props}>{children}</button>; }
export function LinkButton({ to, children, variant = "primary", className = "" }: {
    to: string;
    children: ReactNode;
    variant?: "primary" | "secondary" | "ghost";
    className?: string;
}) { return <Link to={to} className={`btn btn-${variant} ${className}`}>{children}</Link>; }
export function IconButton({ label, children, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
    label: string;
    children: ReactNode;
}) { return <button type="button" aria-label={label} title={label} className={`icon-btn ${className}`} {...props}>{children}</button>; }
export function Card({ children, className = "" }: {
    children: ReactNode;
    className?: string;
}) { return <section className={`panel ${className}`}>{children}</section>; }
export function Field({ label, children, hint }: {
    label: string;
    children: ReactNode;
    hint?: string;
}) { return <label className="field"><span className="field-label">{label}</span>{children}{hint && <span className="hint">{hint}</span>}</label>; }
export function Input(props: InputHTMLAttributes<HTMLInputElement>) { return <input {...props} className={`input ${props.className || ""}`}/>; }
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea {...props} className={`input textarea ${props.className || ""}`}/>; }
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) { return <select {...props} className={`input select ${props.className || ""}`}/>; }
export function SelectFilter({ label, options, value, onChange, allLabel = "All" }: {
    label: string;
    options: string[];
    value: string;
    onChange: (v: string) => void;
    allLabel?: string;
}) { return <label className="filter-select"><span className="sr-only">{label}</span><select aria-label={label} value={value} onChange={e => onChange(e.target.value)}><option value="all">{allLabel}</option>{options.map(x => <option key={x} value={x}>{x}</option>)}</select><ChevronDown size={14}/></label>; }
export function Alert({ children, kind = "error" }: {
    children?: ReactNode;
    kind?: "error" | "info" | "success" | "warning";
}) { if (!children)
    return null; const Icon = kind === "error" ? AlertCircle : kind === "success" ? CheckCircle2 : Info; return <div className={`alert alert-${kind}`} role={kind === "error" ? "alert" : "status"}><Icon size={17}/><div>{children}</div></div>; }
export function Loading({ label = "Loading…" }: {
    label?: string;
}) { return <div className="loading" role="status"><LoaderCircle size={18} className="spin"/>{label}</div>; }
export function Empty({ title, description, action, icon: Icon = MessageSquare }: {
    title: string;
    description?: string;
    action?: ReactNode;
    icon?: typeof MessageSquare;
}) { return <div className="empty"><span className="empty-icon"><Icon size={24}/></span><h3>{title}</h3>{description && <p>{description}</p>}{action}</div>; }
export function LoadError({ error, onRetry }: {
    error: string;
    onRetry: () => void;
}) { return <Card><Alert>{error}</Alert><Button variant="secondary" onClick={onRetry}>Try again</Button></Card>; }
export function PageHeader({ title, description, actions }: {
    title: string;
    description?: string;
    actions?: ReactNode;
}) { return <div className="page-heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{actions && <div className="heading-actions">{actions}</div>}</div>; }
export function Tabs<T extends string>({ items, value, onChange }: {
    items: {
        value: T;
        label: string;
        count?: number;
    }[];
    value: T;
    onChange: (v: T) => void;
}) { return <div className="tabs" role="tablist">{items.map(x => <button type="button" key={x.value} role="tab" aria-selected={value === x.value} className={value === x.value ? "active" : ""} onClick={() => onChange(x.value)}>{x.label}{x.count !== undefined && <span>{x.count}</span>}</button>)}</div>; }
export function Pill({ children, tone = "neutral" }: {
    children: ReactNode;
    tone?: "neutral" | "accent" | "success" | "warning";
}) { return <span className={`pill pill-${tone}`}>{children}</span>; }
export function Avatar({ name = "Seller", size = "md", anonymous = false }: {
    name?: string;
    size?: "sm" | "md" | "lg";
    anonymous?: boolean;
}) { return <span className={`avatar avatar-${size}`} aria-hidden="true">{anonymous ? <UserRound size={size === "lg" ? 23 : 17}/> : name.trim().slice(0, 1).toUpperCase() || "S"}</span>; }
export function SellerIdentity({ card, name = "Anonymous seller", date, compact = false }: {
    card?: SellerCard;
    name?: string;
    date?: string;
    compact?: boolean;
}) { const details = [card?.category, card?.platforms?.length ? card.platforms.join(" · ") : card?.platform, card?.order_band && card.order_band !== "Not shared" ? card.order_band + " orders/mo" : null, card?.region].filter(Boolean); return <div className={`seller-identity ${compact ? "compact" : ""}`}><Avatar name={name} anonymous={name.toLowerCase().includes("anonymous")}/><div className="seller-meta"><div className="seller-name">{name}{card?.verified && <span className="verified" title="Verified seller"><ShieldCheck size={15}/> <span>Verified</span></span>}{date && <span className="muted meta-date"> · {ago(date)}</span>}</div>{details.length > 0 && <div className="seller-detail">{details.join(" · ")}</div>}</div></div>; }
export function QuestionCard({ question, library = false, match = false }: {
    question: Question;
    library?: boolean;
    match?: boolean;
}) { const { ids, toggle } = useSaved(); const saved = ids.includes(question.id); return <article className="question-card panel"><div className="question-top"><SellerIdentity card={question.seller_card} name={question.display_name || (question.seller_card ? "Anonymous seller" : "Seller discussion")} date={question.created_at} compact/><IconButton label={saved ? "Remove saved question" : "Save question"} className={saved ? "is-saved" : ""} aria-pressed={saved} onClick={() => toggle(question.id)}><Bookmark size={19} fill={saved ? "currentColor" : "none"}/></IconButton></div><div className="question-tags">{question.platform && <Pill>{question.platform}</Pill>}{question.topic && <Pill>{question.topic}</Pill>}{question.status === "resolved" && <Pill tone="success"><Check size={12}/> Resolved</Pill>}</div><Link className="question-title" to={"/thread/" + question.id}>{question.title}</Link>{question.description && <p className="question-description">{question.description}</p>}{library && question.accepted_solution && <div className="solution-preview"><b><CheckCircle2 size={15}/> Accepted solution</b><p>{question.accepted_solution}</p>{question.solution_date && <small className="hint">{new Date(question.solution_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}{Date.now() - Date.parse(question.solution_date) > 180 * 86400000 ? " · Review freshness" : ""}</small>}</div>}{match && question.match_reasons && question.match_reasons.length > 0 && <p className="match-reason"><UsersRound size={15}/>{question.match_reasons.slice(0, 2).join(" · ")}</p>}<div className="question-actions"><Link className="action-link" to={"/thread/" + question.id}><MessageSquare size={17}/>{question.answer_count ?? 0} {(question.answer_count ?? 0) === 1 ? "answer" : "answers"}</Link>{question.me_too_count !== undefined && <span className="action-link"><UsersRound size={17}/>{question.me_too_count} Me too</span>}{question.helpful_count !== undefined && <span className="action-link"><CheckCircle2 size={17}/>{question.helpful_count} helpful</span>}<Link className="action-link action-end" to={"/thread/" + question.id}>{question.status === "resolved" ? "Read solution" : "View discussion"}<ArrowUpRight size={15}/></Link></div></article>; }
export function ThemeToggle() { const { dark, toggle } = useTheme(); return <IconButton label={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={toggle}>{dark ? <Sun size={20}/> : <Moon size={20}/>}</IconButton>; }
export function Dialog({ title, children, onClose }: {
    title: string;
    children: ReactNode;
    onClose: () => void;
}) { const ref = useRef<HTMLDialogElement>(null); useEffect(() => { const d = ref.current; d?.showModal(); return () => d?.close(); }, []); return <dialog ref={ref} className="dialog" onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === ref.current)
    onClose(); }}><div className="dialog-inner"><div className="dialog-title"><h2>{title}</h2><IconButton label="Close" onClick={onClose}><X size={20}/></IconButton></div>{children}</div></dialog>; }
export function ReportAction({ id, type }: {
    id: string;
    type: "question" | "answer";
}) { const [open, setOpen] = useState(false), [reason, setReason] = useState(""), [details, setDetails] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState(""), [done, setDone] = useState(false); async function send(e: React.FormEvent) { e.preventDefault(); if (busy || !reason)
    return; setBusy(true); setError(""); try {
    await rpc("report_content", { p_type: type, p_id: id, p_reason: reason, p_details: details.trim() });
    setDone(true);
    setOpen(false);
}
catch (e) {
    setError(errorText(e));
}
finally {
    setBusy(false);
} } return <><button type="button" className="action-link" disabled={done} onClick={() => setOpen(true)}><Flag size={16}/>{done ? "Reported" : "Report"}</button>{open && <Dialog title={"Report " + type} onClose={() => setOpen(false)}><form className="form-stack" onSubmit={send}><Field label="Reason"><Select required value={reason} onChange={e => setReason(e.target.value)}><option value="">Select a reason</option>{["Spam", "Harassment", "Misleading Information", "Personal Information", "Inappropriate Content", "Other"].map(x => <option key={x}>{x}</option>)}</Select></Field><Field label="Additional details (optional)"><Textarea maxLength={1000} rows={4} value={details} onChange={e => setDetails(e.target.value)}/></Field><Alert>{error}</Alert><Button type="submit" disabled={busy || !reason}>{busy ? "Submitting…" : "Submit report"}</Button></form></Dialog>}</>; }
const primaryNav = [{ to: "/home", label: "Home", icon: House }, { to: "/matching", label: "Answer", icon: CircleHelp }, { to: "/ask", label: "Ask a question", icon: PenLine }, { to: "/library", label: "Library", icon: BookOpen }, { to: "/saved", label: "Saved", icon: Bookmark }];
export function Header({ publicView = false }: {
    publicView?: boolean;
}) { const auth = useAuth(); const loc = useLocation(), navigate = useNavigate(); const [query, setQuery] = useState(""), [menu, setMenu] = useState(false), [mobileSearch, setMobileSearch] = useState(false); const unread = useLoad(() => auth.session ? rpc<NotificationData>("get_notifications", { p_limit: 1, p_offset: 0 }) : Promise.resolve({ unread_count: 0, notifications: [] }), [auth.session?.user.id, loc.pathname]); useEffect(() => { setMenu(false); setMobileSearch(false); }, [loc.pathname]); useEffect(() => { const f = () => unread.refresh(); window.addEventListener("consult-notifications", f); return () => window.removeEventListener("consult-notifications", f); }, [unread.refresh]); function search(e: React.FormEvent) { e.preventDefault(); navigate((auth.session ? "/library" : "/knowledge") + "?q=" + encodeURIComponent(query.trim())); setMobileSearch(false); } return <header className="topbar"><div className="topbar-inner"><Brand to={auth.session ? "/home" : "/"}/><form className={`global-search ${mobileSearch ? "mobile-search-open" : ""}`} onSubmit={search}><Search size={19}/><input aria-label="Search discussions" placeholder="Search questions and solutions" value={query} onChange={e => setQuery(e.target.value)}/>{query && <button aria-label="Clear search" type="button" onClick={() => setQuery("")}><X size={16}/></button>}</form><div className="header-actions"><IconButton label="Search" className="mobile-search-toggle" onClick={() => setMobileSearch(v => !v)}><Search size={21}/></IconButton><ThemeToggle />{auth.session ? <><LinkButton to="/ask" className="header-ask"><Plus size={19}/> Ask question</LinkButton><Link className="icon-btn notification-icon" to="/notifications" aria-label="Notifications"><Bell size={21}/>{(unread.data?.unread_count || 0) > 0 && <span className="unread-dot">{Math.min(unread.data!.unread_count, 99)}</span>}</Link><div className="menu-anchor"><IconButton label="Account menu" className="profile-toggle" aria-expanded={menu} onClick={() => setMenu(x => !x)}><Avatar name={auth.profile?.full_name || "Seller"} size="sm"/><ChevronDown size={13}/></IconButton>{menu && <><button aria-label="Close account menu" className="menu-backdrop" onClick={() => setMenu(false)}/><div className="drop-menu"><div className="drop-user"><b>{auth.profile?.full_name || "Seller"}</b><span>{auth.session.user.email}</span></div><Link to="/profile"><UserRound size={17}/> Profile</Link><Link to="/saved"><Bookmark size={17}/> Saved</Link>{auth.admin && <Link to="/admin"><ShieldCheck size={17}/> Admin dashboard</Link>}<button onClick={async () => { try {
    await auth.logout();
    navigate("/login");
}
catch (e) {
    window.alert(errorText(e));
} }}><LogOut size={17}/> Sign out</button></div></>}</div></> : <><Link className="header-signin" to="/login">Sign in</Link><LinkButton to="/signup" className="join-button">Join Consult</LinkButton></>}</div></div></header>; }
function Sidebar() { const { admin, profile } = useAuth(); return <aside className="sidebar"><nav aria-label="Main navigation">{primaryNav.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? "selected" : ""}`}><Icon size={20}/>{label}</NavLink>)}</nav><div className="nav-section"><span className="nav-section-label">Your marketplace{(profile?.platforms || []).length > 1 ? "s" : ""}</span>{(profile?.platforms?.length ? profile.platforms : profile?.platform ? [profile.platform] : platforms.slice(0, 3)).map(p => <Link className="nav-link topic-nav" key={p} to={"/library?platform=" + encodeURIComponent(p)}><span className="platform-icon">{p.slice(0, 1)}</span>{p}</Link>)}</div><div className="nav-section"><span className="nav-section-label">Account</span><NavLink to="/profile" className={({ isActive }) => `nav-link ${isActive ? "selected" : ""}`}><UserRound size={20}/>My profile</NavLink><NavLink to="/notifications" className={({ isActive }) => `nav-link ${isActive ? "selected" : ""}`}><Bell size={20}/>Notifications</NavLink>{admin && <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? "selected" : ""}`}><ShieldCheck size={20}/>Admin dashboard</NavLink>}</div><div className="sidebar-footer"><Link to="/knowledge">Public library <ExternalLink size={13}/></Link><span>Consult for sellers</span></div></aside>; }
function MobileNav() { const items = [{ to: "/home", label: "Home", icon: House }, { to: "/matching", label: "Answer", icon: CircleHelp }, { to: "/ask", label: "Ask", icon: Plus }, { to: "/library", label: "Library", icon: BookOpen }, { to: "/profile", label: "Profile", icon: UserRound }]; return <nav className="mobile-nav" aria-label="Mobile navigation">{items.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className={({ isActive }) => `${isActive ? "selected" : ""} ${to === "/ask" ? "mobile-ask" : ""}`}><span><Icon size={22}/></span><small>{label}</small></NavLink>)}</nav>; }
export function Gate({ profileRequired = true }: {
    profileRequired?: boolean;
}) { const a = useAuth(); const loc = useLocation(); if (a.loading || (a.session && a.profileLoading))
    return <div className="center-page"><Loading label="Opening Consult…"/></div>; if (!a.session)
    return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }}/>; if (a.error)
    return <div className="center-page"><LoadError error={a.error} onRetry={a.refresh}/></div>; if (profileRequired && !a.profile)
    return <Navigate to="/onboarding" replace/>; if (a.profile?.is_suspended)
    return <div className="center-page"><Card><h2>Account unavailable</h2><p>Your account is currently suspended.</p><Button onClick={() => void a.logout()}>Sign out</Button></Card></div>; return <Outlet />; }
export function AppFrame() { return <><Header /><div className="app-grid"><Sidebar /><main className="app-main" id="main-content"><Outlet /></main></div><MobileNav /></>; }
export function Layout({ children, aside }: {
    children: ReactNode;
    aside?: ReactNode;
}) { return <div className={`page-layout ${aside ? "has-rail" : ""}`}><div className="main-column">{children}</div>{aside && <aside className="right-rail">{aside}</aside>}</div>; }
export function BackLink({ to, label = "Back" }: {
    to: string;
    label?: string;
}) { return <Link className="back-link" to={to}><ArrowLeft size={17}/>{label}</Link>; }
export function CommunityRail() { const { profile } = useAuth(); return <><Card className="rail-panel"><div className="rail-title"><CircleHelp size={18}/> Your community</div><p>Ask a specific business question, or share something that worked for your store.</p><LinkButton to="/ask" className="full-width"><Plus size={17}/> Ask a question</LinkButton></Card><Card className="rail-panel"><div className="rail-title">Browse by topic</div><div className="rail-links">{topics.filter(x => x !== "Other").map(x => <Link to={"/library?topic=" + encodeURIComponent(x)} key={x}><span>{x}</span><ArrowUpRight size={15}/></Link>)}</div></Card><Card className="rail-panel privacy-note"><ShieldCheck size={21}/><div><b>Privacy comes first</b><p>Only information you approve appears in your question. Keep customer and business identifiers private.</p></div></Card>{profile && <Card className="rail-panel"><div className="rail-title">Your seller profile</div><p>{[profile.category, profile.platform].filter(Boolean).join(" · ") || "Add your business context."}</p><Link to="/profile" className="text-link">View seller card <ArrowUpRight size={15}/></Link></Card>}</>; }
