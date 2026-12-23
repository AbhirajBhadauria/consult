import { useEffect, useState, type ReactNode, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, ShieldCheck, Mail, CheckCircle2, MessageSquare, BookOpen } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "./context";
import { Alert, Brand, Button, Field, Input, ThemeToggle, Loading, LinkButton } from "./design";
import { useAsyncAction } from "./data";
export function AuthShell({ children, title, description }: {
    children: ReactNode;
    title: string;
    description: string;
}) {
    return <div className="auth-page"><header className="auth-header"><Brand /><ThemeToggle /></header><div className="auth-layout"><aside className="auth-aside"><div className="auth-aside-content"><span className="auth-brand-label">A community for online sellers</span><h2>Real questions.<br />Trusted experience.</h2><p>Learn from sellers who have been through the same challenges as you.</p><div className="auth-benefit"><MessageSquare size={23}/><div><b>Get practical answers</b><span>Advice from real businesses.</span></div></div><div className="auth-benefit"><ShieldCheck size={23}/><div><b>Stay in control of your privacy</b><span>Share only what you choose.</span></div></div><div className="auth-benefit"><BookOpen size={23}/><div><b>Build on shared knowledge</b><span>Discover solutions that have worked.</span></div></div></div></aside><main className="auth-main"><div className="auth-card"><h1>{title}</h1><p className="auth-subtitle">{description}</p>{children}</div></main></div><footer className="auth-footer"><Link to="/knowledge">Explore public knowledge</Link><span>Consult · Built for sellers</span></footer></div>;
}
function PasswordInput({ value, onChange, label = "Password", autoComplete = "current-password" }: {
    value: string;
    onChange: (v: string) => void;
    label?: string;
    autoComplete?: string;
}) { const [visible, setVisible] = useState(false); return <Field label={label}><div className="password-field"><Input required type={visible ? "text" : "password"} value={value} onChange={e => onChange(e.target.value)} autoComplete={autoComplete}/><button className="password-toggle" type="button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(x => !x)}>{visible ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></Field>; }
export function Login() { const auth = useAuth(), navigate = useNavigate(), loc = useLocation(), a = useAsyncAction(); const [email, setEmail] = useState(""), [password, setPassword] = useState(""); const requested = (loc.state as {
    from?: string;
} | null)?.from; const dest = requested?.startsWith("/") && !requested.startsWith("//") ? requested : "/home"; async function submit(e: FormEvent) { e.preventDefault(); await a.run(async () => { const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password }); if (error)
    throw error; navigate(dest, { replace: true }); }); } if (auth.session && !auth.loading)
    return <Navigate to={dest} replace/>; return <AuthShell title="Welcome back" description="Sign in to your Consult account."><form className="form-stack" onSubmit={submit}><Field label="Email address"><Input required type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)}/></Field><PasswordInput value={password} onChange={setPassword}/><Link className="text-link forgot-link" to="/forgot-password">Forgot password?</Link><Alert>{a.error}</Alert><Button disabled={a.busy} type="submit" className="full-width">{a.busy ? "Signing in…" : "Sign in"}<ArrowRight size={17}/></Button></form><p className="auth-switch">New to Consult? <Link to="/signup">Create an account</Link></p></AuthShell>; }
export function EmailFlow({ recovery = false }: {
    recovery?: boolean;
}) {
    const [email, setEmail] = useState(""), [sent, setSent] = useState(""), [code, setCode] = useState(""), [until, setUntil] = useState(0), [now, setNow] = useState(Date.now());
    const a = useAsyncAction(), navigate = useNavigate();
    const seconds = Math.max(0, Math.ceil((until - now) / 1000));
    useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
    async function send(e?: FormEvent) { e?.preventDefault(); await a.run(async () => { const address = (sent || email).trim().toLowerCase(); const { error } = recovery ? await supabase.auth.resetPasswordForEmail(address) : await supabase.auth.signInWithOtp({ email: address, options: { shouldCreateUser: true } }); if (error)
        throw error; setSent(address); setUntil(Date.now() + 60000); setNow(Date.now()); a.setNotice("Verification email sent. Check your inbox and spam folder."); }); }
    async function verify(e: FormEvent) { e.preventDefault(); await a.run(async () => { if (!/^[0-9]{8}$/.test(code)) throw Error("Enter a valid eight-digit verification code."); const { data, error } = await supabase.auth.verifyOtp({ email: sent, token: code, type: recovery ? "recovery" : "email" }); if (error)
        throw error; if (!data.session || !data.user)
        throw Error("Verification did not create a session. Please try again."); if (!recovery) {
        const { data: existing, error: profileError } = await supabase.from("profiles").select("id").eq("id", data.user.id).maybeSingle();
        if (profileError)
            throw profileError;
        if (existing) {
            navigate("/home", { replace: true });
            return;
        }
    } navigate("/set-password", { replace: true, state: { recovery } }); }); }
    return <AuthShell title={sent ? "Check your email" : recovery ? "Reset your password" : "Join Consult"} description={sent ? "Enter the eight-digit code sent to " + sent + "." : recovery ? "We’ll send a verification code to your email." : "Create your account using your email address."}>{sent ? <form className="form-stack" onSubmit={verify}><div className="email-illustration"><Mail size={28}/></div><Field label="Verification code"><Input required className="otp-input" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{8}" maxLength={8} placeholder="00000000" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 8))}/></Field><Alert>{a.error}</Alert><Alert kind="success">{a.notice}</Alert><Button type="submit" disabled={a.busy || code.length !== 8}>{a.busy ? "Verifying…" : "Verify email"}</Button><div className="inline-between"><Button type="button" variant="ghost" disabled={a.busy || seconds > 0} onClick={() => void send()}>{seconds > 0 ? "Resend in " + seconds + "s" : "Resend code"}</Button><Button type="button" variant="ghost" onClick={() => { setSent(""); setCode(""); a.setError(""); a.setNotice(""); }}>Change email</Button></div></form> : <form className="form-stack" onSubmit={send}><Field label="Email address"><Input required type="email" placeholder="you@example.com" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)}/></Field><Alert>{a.error}</Alert><Button disabled={a.busy}>{a.busy ? "Sending…" : "Send verification code"}<ArrowRight size={17}/></Button><p className="hint"><ShieldCheck size={15}/> Email verification only. No phone number required.</p></form>}<p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p></AuthShell>;
}
export function SetPassword() { const [password, setPassword] = useState(""), [confirm, setConfirm] = useState(""); const auth = useAuth(), a = useAsyncAction(), navigate = useNavigate(); async function save(e: FormEvent) { e.preventDefault(); await a.run(async () => { if (password.length < 8)
    throw Error("Use at least 8 characters."); if (password !== confirm)
    throw Error("Passwords do not match."); const { error } = await supabase.auth.updateUser({ password }); if (error)
    throw error; navigate(auth.profile ? "/home" : "/onboarding", { replace: true }); }); } return <AuthShell title="Set your password" description="Choose a secure password for your Consult account.">{auth.loading ? <Loading /> : !auth.session ? <><Alert>Verify your email before setting a password.</Alert><LinkButton to="/signup">Verify email</LinkButton></> : <form className="form-stack" onSubmit={save}><PasswordInput value={password} onChange={setPassword} label="New password" autoComplete="new-password"/><p className="hint">At least 8 characters.</p><PasswordInput value={confirm} onChange={setConfirm} label="Confirm password" autoComplete="new-password"/><Alert>{a.error}</Alert><Button type="submit" disabled={a.busy}>{a.busy ? "Saving…" : "Continue"}<ArrowRight size={17}/></Button></form>}</AuthShell>; }
