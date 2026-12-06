import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { BackLink } from "../components/common/BackLink";
import { BottomNav } from "../components/common/BottomNav";
import { Button } from "../components/common/Button";
import { PageHeader } from "../components/common/PageHeader";
import { fetchGameByJoinCode, joinGame } from "../api/games/join";
import { AuthError, TOKEN_KEY } from "../lib/auth";
import "./CreateChallenge.css";
import type { FoundGame } from "../api/games/join";
import { ChallengeFoundCard } from "../components/challenges/ChallengeFoundCard";
import { fetchLobby } from "../api/games/lobby";
import type { LobbyApiPlayer } from "../api/games/lobby.types";

export function JoinPrivateChallengePage() {
  const navigate = useNavigate();
  const [joinCode, setJoinCode] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [foundGame, setFoundGame] = useState<FoundGame | null>(null);
  const [players, setPlayers] = useState<LobbyApiPlayer[]>([]);

  async function handleFindChallenge(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const code = joinCode.trim();
    if (code.length < 4) {
      setFormError("Enter the lobby code from your invite.");
      return;
    }

    setSubmitting(true);

    try {
      const game = await fetchGameByJoinCode(code);
      if (game.status !== "ACTIVE") {
        setFormError("This challenge is no longer active.");
        return;
      }
      const lobby = await fetchLobby(String(game.id), code);
      setPlayers(lobby.participants);
      setFoundGame(game);
    } catch (error) {
      if (error instanceof AuthError) {
        localStorage.removeItem(TOKEN_KEY);
        navigate("/login", {
          replace: true,
          state: { from: "/challenges/join/private" },
        });
        return;
      }
      setFormError(
        error instanceof Error ? error.message : "Could not join this lobby.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleJoinChallenge() {
    if (!foundGame) {
      return;
    }

    const code = joinCode.trim();

    try {
      const id = foundGame.id;
      await joinGame(id, code);
      navigate(`/challenges/${id}/lobby`, { replace: true });
    } catch (error) {
      if (error instanceof AuthError) {
        localStorage.removeItem(TOKEN_KEY);
        navigate("/login", {
          replace: true,
          state: { from: "/challenges/join/private" },
        });
        return;
      }
      setFormError(
        error instanceof Error ? error.message : "Could not join this lobby.",
      );
    }
  }

  return (
    <div className="create-challenge-page">
      <BackLink pathDestination="/home" pathName="Home" />

      <PageHeader
        title="Adventures are better with friends."
        subtitle="Enter the invite code shared by your host."
      />

      <form className="create-challenge-form" onSubmit={handleFindChallenge}>
        {formError ? (
          <p className="create-form-error" role="alert">
            {formError}
          </p>
        ) : null}
        <label className="create-field">
          Invite code
          <input
            type="text"
            name="joinCode"
            autoComplete="off"
            spellCheck={false}
            value={joinCode}
            onChange={(event) => {
              setJoinCode(event.target.value.toUpperCase());
              setFoundGame(null);
              setPlayers([]);
            }}
            placeholder="e.g. A1B2C3"
          />
        </label>
        <Button type="submit" disabled={submitting} variant="secondary">
          {submitting ? "Finding..." : "Find challenge"}
        </Button>
      </form>
      {foundGame && <ChallengeFoundCard game={foundGame} players={players} />}
      {foundGame && (
        <>
          <p className="join-private-note">
            Joining takes you to the lobby. Your activity won’t start yet.
          </p>
          <Button
            onClick={handleJoinChallenge}
            variant="primary"
            disabled={submitting}
          >
            {submitting ? "Joining..." : "Join Challenge"}
          </Button>
        </>
      )}
      <BottomNav />
    </div>
  );
}
