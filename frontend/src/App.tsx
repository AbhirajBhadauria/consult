import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { lazy, Suspense, useEffect } from "react";
import { ThemeProvider, AuthProvider, SavedProvider } from "./ui/context";
import { AppFrame, Gate, Loading } from "./ui/design";

const Login = lazy(() => import("./ui/Auth").then(m => ({ default: m.Login })));
const EmailFlow = lazy(() => import("./ui/Auth").then(m => ({ default: m.EmailFlow })));
const SetPassword = lazy(() => import("./ui/Auth").then(m => ({ default: m.SetPassword })));
const Home = lazy(() => import("./ui/Community").then(m => ({ default: m.Home })));
const Library = lazy(() => import("./ui/Community").then(m => ({ default: m.Library })));
const Saved = lazy(() => import("./ui/Community").then(m => ({ default: m.Saved })));
const Landing = lazy(() => import("./ui/Community").then(m => ({ default: m.Landing })));
const Playbooks = lazy(() => import("./ui/Community").then(m => ({ default: m.Playbooks })));
const Onboarding = lazy(() => import("./ui/Profile").then(m => ({ default: m.Onboarding })));
const Profile = lazy(() => import("./ui/Profile").then(m => ({ default: m.Profile })));
const Ask = lazy(() => import("./ui/Ask"));
const Thread = lazy(() => import("./ui/Thread"));
const Notifications = lazy(() => import("./ui/Notifications"));
const Admin = lazy(() => import("./ui/Admin"));

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <ThemeProvider>
      <AuthProvider>
        <SavedProvider>
          <Suspense fallback={<div className="center-page"><Loading label="Opening Consult…"/></div>}>
            <Routes>
              <Route path="/" element={<Landing/>}/>
              <Route path="/knowledge" element={<Library publicView/>}/>
              <Route path="/login" element={<Login/>}/>
              <Route path="/signup" element={<EmailFlow key="signup"/>}/>
              <Route path="/forgot-password" element={<EmailFlow key="recovery" recovery/>}/>
              <Route path="/set-password" element={<SetPassword/>}/>
              <Route element={<Gate profileRequired={false}/>}>
                <Route path="/onboarding" element={<Onboarding/>}/>
              </Route>
              <Route element={<Gate/>}>
                <Route element={<AppFrame/>}>
                  <Route path="/home" element={<Home/>}/>
                  <Route path="/matching" element={<Home matching/>}/>
                  <Route path="/ask" element={<Ask/>}/>
                  <Route path="/library" element={<Library/>}/>
                  <Route path="/saved" element={<Saved/>}/>
                  <Route path="/profile" element={<Profile/>}/>
                  <Route path="/seller-tools" element={<Navigate to="/profile" replace/>}/>
                  <Route path="/notifications" element={<Notifications/>}/>
                  <Route path="/thread/:id" element={<Thread/>}/>
                  <Route path="/playbooks" element={<Playbooks/>}/>
                  <Route path="/admin/*" element={<Admin/>}/>
                </Route>
              </Route>
              <Route path="/answer" element={<Navigate to="/matching" replace/>}/>
              <Route path="/similar" element={<Navigate to="/ask" replace/>}/>
              <Route path="/masking" element={<Navigate to="/ask" replace/>}/>
              <Route path="/accept" element={<Navigate to="/home" replace/>}/>
              <Route path="*" element={<Navigate to="/" replace/>}/>
            </Routes>
          </Suspense>
        </SavedProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
