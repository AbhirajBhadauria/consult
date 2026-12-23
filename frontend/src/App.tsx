import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { lazy, Suspense, useEffect } from "react";
const PublicLibraryPage=lazy(()=>import("./pages/PublicLibraryPage"));
const SellerToolsPage=lazy(()=>import("./pages/SellerToolsPage"));
const AdminToolsPage=lazy(()=>import("./pages/AdminToolsPage"));
const PlaybooksPage=lazy(()=>import("./pages/PlaybooksPage"));
const AdminModerationPage = lazy(() => import("./pages/AdminModerationPage"));
const AdminPage = lazy(() => import("./pages/AdminPage"));
const AdminReportsPage = lazy(() => import("./pages/AdminReportsPage"));
const AdminUsersPage = lazy(() => import("./pages/AdminUsersPage"));
const AskPage = lazy(() => import("./pages/AskPage"));
const ForgotPasswordPage = lazy(() => import("./pages/ForgotPasswordPage"));
const HomePage = lazy(() => import("./pages/HomePage"));
const LibraryPage = lazy(() => import("./pages/LibraryPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const MatchingPage = lazy(() => import("./pages/MatchingPage"));
const NotificationsPage = lazy(() => import("./pages/NotificationsPage"));
const OnboardingPage = lazy(() => import("./pages/OnboardingPage"));
const LandingPage = lazy(() => import("./pages/LandingPage"));
const SetPasswordPage = lazy(() => import("./pages/SetPasswordPage"));
const SignupPage = lazy(() => import("./pages/SignupPage"));
const ThreadPage = lazy(() => import("./pages/ThreadPage"));

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [pathname]);
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading Consult…</div>}>
    <Routes>
      <Route path="/knowledge" element={<PublicLibraryPage/>}/>
      <Route path="/seller-tools" element={<SellerToolsPage/>}/>
      <Route path="/admin/tools" element={<AdminToolsPage/>}/>
      <Route path="/playbooks" element={<PlaybooksPage/>}/>
      <Route path="/admin/moderation" element={<AdminModerationPage />} />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="/admin/reports" element={<AdminReportsPage />} />
      <Route path="/admin/users" element={<AdminUsersPage />} />
      <Route path="/ask" element={<AskPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/home" element={<HomePage />} />
      <Route path="/library" element={<LibraryPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/matching" element={<MatchingPage />} />
      <Route path="/notifications" element={<NotificationsPage />} />
      <Route path="/onboarding" element={<OnboardingPage />} />
      <Route path="/" element={<LandingPage />} />
      <Route path="/set-password" element={<SetPasswordPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/thread/:id" element={<ThreadPage />} />
      <Route path="/accept" element={<Navigate to="/home" replace />} />
      <Route path="/answer" element={<Navigate to="/matching" replace />} />
      <Route path="/masking" element={<Navigate to="/ask" replace />} />
      <Route path="/similar" element={<Navigate to="/ask" replace />} />
      <Route path="/thread" element={<Navigate to="/home" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
