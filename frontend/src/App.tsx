import "./App.css";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import { HomeLandingPage } from "./pages/HomeLandingPage";
import { HomeDashboard } from "./pages/Home";
import { ChallengesPage } from "./pages/ChallengesPage";

import { VotingPage } from "./pages/VotingPage";
import { LoginPage } from "./pages/Login";
import { ForgotPasswordPage } from "./pages/ForgotPassword";
import { ResetPasswordPage } from "./pages/ResetPassword";
import { RegisterPage } from "./pages/Register";
import { PlanRoute } from "./pages/PlanRoute";
import { LeaderboardPage } from "./pages/LeaderboardPage";
import { CreateChallengePage } from "./pages/CreateChallengePage";
import { JoinChallengePage } from "./pages/JoinChallengePage";
import { LobbyPage } from "./pages/LobbyPage";
import { RequireAuth } from "./components/auth/RequireAuth";
import { YourActivityPage } from "./pages/YourActivityPage";
import { RoutePreviewPage } from "./pages/RoutePreviewPage";

// Pages behind login sit inside this wrapper: with no saved token the
// visitor is sent to /login instead of seeing the page. (An expired
// token is handled by the page itself - Home removes it and redirects.)
function RequireAuth({ children }: { children: ReactNode }) {
  const token = localStorage.getItem("vango_token");
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeLandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route
          path="/home"
          element={
            <RequireAuth>
              <HomeDashboard />
            </RequireAuth>
          }
        />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/challenges" element={<ChallengesPage />} />
        <Route path="/plan-route" element={<PlanRoute />} />
        <Route path="/challenge-map" element={<Navigate to="/challenges" replace />} />
        <Route path="/profile" element={""} />
        <Route
          path="/challenges/new"
          element={
            <RequireAuth>
              <CreateChallengePage />
            </RequireAuth>
          }
        />
        <Route
          path="/challenges/join"
          element={
            <RequireAuth>
              <JoinChallengePage />
            </RequireAuth>
          }
        />
        <Route
          path="/challenges/:id/lobby"
          element={
            <RequireAuth>
              <LobbyPage />
            </RequireAuth>
          }
        />
        <Route path="/challenges/:id/plan-route" element={<PlanRoute />} />
        <Route path="/challenges/:id/vote" element={<VotingPage />} />
        <Route path="/challenges/:id/leaderboard" element={<LeaderboardPage />} />
        <Route path="/challenges/:id/activity" element={<YourActivityPage/>} />
        <Route path="/challenges/:id/preview" element={<RoutePreviewPage />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;