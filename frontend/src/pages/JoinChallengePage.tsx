import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { BackLink } from "../components/common/BackLink";
import { BottomNav } from "../components/common/BottomNav";
import { Button } from "../components/common/Button";
import { ButtonLink } from "../components/common/ButtonLink";
import { PageHeader } from "../components/common/PageHeader";
import { fetchGameIdByJoinCode, joinGame } from "../api/games/join";
import { AuthError, TOKEN_KEY } from "../lib/auth";
import "./CreateChallenge.css";

export function JoinChallengePage() {
  const navigate = useNavigate();
  const [joinCode, setJoinCode] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const code = joinCode.trim();
    if (code.length < 4) {
      setFormError("Enter the lobby code from your invite.");
      return;
    }

    setSubmitting(true);
    try {
      const gameId = await fetchGameIdByJoinCode(code);
      await joinGame(gameId, code);
      navigate(`/challenges/${gameId}/lobby`, { replace: true });
    } catch (error) {
      if (error instanceof AuthError) {
        localStorage.removeItem(TOKEN_KEY);
        navigate("/login", { replace: true, state: { from: "/challenges/join" } });
        return;
      }
      setFormError(
        error instanceof Error ? error.message : "Could not join this lobby.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="create-challenge-page">
      <BackLink pathDestination="/home" pathName="Home" />
      <PageHeader
        title="Join a challenge"
        subtitle="Enter the lobby code from your friend's invite."
      />

      <form className="create-challenge-form" onSubmit={handleSubmit}>
        {formError ? (
          <p className="create-form-error" role="alert">
            {formError}
          </p>
        ) : null}
        <label className="create-field">
          Lobby code
          <input
            type="text"
            name="joinCode"
            autoComplete="off"
            spellCheck={false}
            value={joinCode}
            onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
            placeholder="e.g. A1B2C3"
          />
        </label>
        <Button type="submit" variant="primary" disabled={submitting}>
          {submitting ? "Joining..." : "Join lobby"}
        </Button>
      </form>

      <ButtonLink
        text="Browse public challenges"
        variant="secondary"
        path="/challenges"
      />

      <BottomNav />
    </div>
  );
}
import { GlobeIcon, LockIcon } from "@phosphor-icons/react";
import { JoinChallengeCard } from "../components/challenges/JoinChallengeCard";
import { BackLink } from "../components/common/BackLink";
import { BottomNav } from "../components/common/BottomNav";
import { PageHeader } from "../components/common/PageHeader";
import pointMapUrl from "../assets/point-map.lottie?url";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import "./JoinChallenge.css";

export function JoinChallengePage() {
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  return (
    <div className="join-challenge-page">
      <BackLink pathDestination="/home" pathName="Home" />
      <PageHeader
        title="Join a Challenge"
        subtitle="How would you like to join?"
      />
      <JoinChallengeCard
        title="Join a Private Challenge"
        subtitle="Enter an invite code to join a friend's challenge."
        path="/challenges/join/private"
        icon={LockIcon}
      />
      <JoinChallengeCard
        title="Join a Public Challenge"
        subtitle="Browse public challenges and find one to join."
        path="/challenges"
        icon={GlobeIcon}
      />
      <div className="join-challenge-page-lower-illustration">
        <div className="join-challenge-page-canvas" aria-hidden="true">
          <DotLottieReact
            src={pointMapUrl}
            loop={!prefersReducedMotion}
            autoplay={!prefersReducedMotion}
          />
        </div>
        <p className="join-challenge-page-canvas-tagline">
          Get moving. Draw routes. Compete with friends!
        </p>
      </div>
      <BottomNav />
    </div>
  );
}
