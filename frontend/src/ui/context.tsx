import { createContext, useContext, useEffect, useMemo, useState, useCallback, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { rpc, type Profile, errorText } from "./data";
type Theme = "light" | "dark" | "system";
const ThemeContext = createContext({ theme: "system" as Theme, dark: false, setTheme: (_: Theme) => { }, toggle: () => { } });
export function ThemeProvider({ children }: {
    children: ReactNode;
}) {
    const [theme, setTheme] = useState<Theme>(() => { try {
        const x = localStorage.getItem("consult-theme");
        return x === "dark" || x === "light" ? x : "system";
    }
    catch {
        return "system";
    } });
    const [systemDark, setSystemDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
    useEffect(() => { const m = window.matchMedia("(prefers-color-scheme: dark)"); const f = () => setSystemDark(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
    const dark = theme === "dark" || (theme === "system" && systemDark);
    useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; document.documentElement.style.colorScheme = dark ? "dark" : "light"; try {
        localStorage.setItem("consult-theme", theme);
    }
    catch { } }, [dark, theme]);
    const value = useMemo(() => ({ theme, dark, setTheme, toggle: () => setTheme(dark ? "light" : "dark") }), [theme, dark]);
    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export const useTheme = () => useContext(ThemeContext);
type AuthState = {
    session: Session | null;
    profile: Profile | null;
    admin: boolean;
    loading: boolean;
    profileLoading: boolean;
    error: string;
    refresh: () => void;
    logout: () => Promise<void>;
};
const AuthContext = createContext<AuthState>({ session: null, profile: null, admin: false, loading: true, profileLoading: true, error: "", refresh: () => { }, logout: async () => { } });
export function AuthProvider({ children }: {
    children: ReactNode;
}) {
    const [session, setSession] = useState<Session | null>(null), [loading, setLoading] = useState(true), [profile, setProfile] = useState<Profile | null>(null), [profileLoading, setProfileLoading] = useState(true), [admin, setAdmin] = useState(false), [error, setError] = useState(""), [revision, setRevision] = useState(0), [loadedId, setLoadedId] = useState<string | undefined>(undefined);
    useEffect(() => { let active = true; supabase.auth.getSession().then(({ data, error }) => { if (active) {
        setSession(data.session);
        if (error)
            setError(error.message);
        setLoading(false);
    } }).catch(e => { if (active) {
        setError(errorText(e));
        setLoading(false);
    } }); const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { if (active) {
        setSession(session);
        setLoading(false);
    } }); return () => { active = false; subscription.unsubscribe(); }; }, []);
    const id = session?.user.id;
    useEffect(() => { let live = true; setError(""); if (!id) {
        setProfile(null);
        setAdmin(false);
        setLoadedId(undefined);
        setProfileLoading(false);
        return;
    } setProfileLoading(true); Promise.all([supabase.from("profiles").select("*").eq("id", id).maybeSingle(), rpc<boolean>("is_admin").catch(() => false)]).then(([p, a]) => { if (live) {
        setAdmin(Boolean(a));
        if (p.error) {
            setProfile(null);
            setError(p.error.message);
        }
        else
            setProfile(p.data as Profile | null);
    } }).catch(e => { if (live)
        setError(errorText(e)); }).finally(() => { if (live) {
        setLoadedId(id);
        setProfileLoading(false);
    } }); return () => { live = false; }; }, [id, revision]);
    const refresh = useCallback(() => setRevision(i => i + 1), []);
    const logout = async () => { const { error } = await supabase.auth.signOut(); if (error)
        throw Error(error.message); setSession(null); setProfile(null); setAdmin(false); };
    return <AuthContext.Provider value={{ session, profile, admin, loading, profileLoading: !!id && loadedId !== id, error, refresh, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
const SavedContext = createContext({ ids: [] as string[], toggle: (_: string) => { } });
export function SavedProvider({ children }: {
    children: ReactNode;
}) { const { session } = useAuth(); const key = "consult-saved-v2-" + (session?.user.id || "guest"); const [ids, setIds] = useState<string[]>([]); useEffect(() => { try {
    const x = JSON.parse(localStorage.getItem(key) || "[]");
    setIds(Array.isArray(x) ? x.filter((s: unknown) => typeof s === "string") : []);
}
catch {
    setIds([]);
} }, [key]); const toggle = (id: string) => setIds(old => { const next = old.includes(id) ? old.filter(x => x !== id) : [...old, id]; try {
    localStorage.setItem(key, JSON.stringify(next));
}
catch { } return next; }); return <SavedContext.Provider value={{ ids, toggle }}>{children}</SavedContext.Provider>; }
export const useSaved = () => useContext(SavedContext);
