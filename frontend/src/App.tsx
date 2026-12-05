import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HomeLandingPage } from "./pages/HomeLandingPage";
import { HomeDashboard } from "./pages/Home";
import { LiveChallenge } from "./pages/LiveChallenge";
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
import { JoinPrivateChallengePage } from "./pages/JoinPrivateChallengePage";
import { LobbyPage } from "./pages/LobbyPage";
import { RequireAuth } from "./components/auth/RequireAuth";
import { YourActivityPage } from "./pages/YourActivityPage";
import { RoutePreviewPage } from "./pages/RoutePreviewPage";
import { ProfilePage } from "./pages/ProfilePage";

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
        <Route path="/challenge-map" element={<LiveChallenge />} />
        <Route path="/challenges/:id/in-game" element={<LiveChallenge />} />
        <Route path="/profile" element={<ProfilePage />} />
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
        <Route
          path="/challenges/join/private"
          element={
            <RequireAuth>
              <JoinPrivateChallengePage />
            </RequireAuth>
          }
        />
        <Route path="/challenges/:id/vote" element={<VotingPage />} />
        <Route
          path="/challenges/:id/leaderboard"
          element={<LeaderboardPage />}
        />
        <Route path="/challenges/:id/activity" element={<YourActivityPage />} />
        <Route path="/challenges/:id/preview" element={<RoutePreviewPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
