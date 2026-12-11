import { useEffect, useId, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowClockwiseIcon,
  CheckIcon,
  CircleNotchIcon,
  ClipboardIcon,
  CrownIcon,
  PlusIcon,
  ProhibitIcon,
  SignOutIcon,
  UploadSimpleIcon,
  WifiSlashIcon,
} from "@phosphor-icons/react";
import "./Lobby.css";
import { ChallengeNotFound } from "../components/common/ChallengeNotFound";
import { BackLink } from "../components/common/BackLink";
import { BottomNav } from "../components/common/BottomNav";
import { Button } from "../components/common/Button";
import { PageHeader } from "../components/common/PageHeader";
import { joinGame } from "../api/games/join";
import { setLobbyReady } from "../api/games/ready";
import { cancelLobby } from "../api/games/cancel";
import { leaveLobby } from "../api/games/leave";
import { startLobby } from "../api/games/start";
import { useLobbyPolling } from "../hooks/useLobbyPolling";
import { AuthError, TOKEN_KEY } from "../lib/auth";
import type { LobbyDetails, LobbyDialog } from "../types/lobby";
import { buildLobbyInviteMessage, copyText } from "../utils/lobbyInvite";
import { joinNames } from "../utils/lobbyMap";
import { getFirstName } from "../utils/getFirstName";
import { parseGameId } from "../utils/parseGameId";

export function LobbyPage() {
  const { id } = useParams<{ id: string }>();
  const numericId = parseGameId(id);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inviteCode = searchParams.get("code");
  const preview = searchParams.get("state");
  const [retryCount, setRetryCount] = useState(0);
  const [joinError, setJoinError] = useState<string | null>(null);
  const { lobby, phase, setLobby, refetch } = useLobbyPolling({
    gameId: numericId,
    joinCode: inviteCode,
    preview,
    retryCount,
  });
  const [copiedTick, setCopiedTick] = useState(0);
  const [toastMessage, setToastMessage] = useState("Code copied");
  const [dialog, setDialog] = useState<LobbyDialog | null>(null);
  const copied = copiedTick > 0;
  const players = lobby?.players ?? [];
  const you = players.find((player) => player.you);
  const isGuest = Boolean(you && !you.host);
  

  useEffect(() => {
    let ignore = false;

    async function ensureMember() {
      if (!numericId) {
        return;
      }
      setJoinError(null);
      try {
        await joinGame(numericId, inviteCode ?? undefined);
      } catch (error) {
        if (ignore) return;
        if (error instanceof AuthError) {
          localStorage.removeItem(TOKEN_KEY);
          navigate("/login", {
            replace: true,
            state: { from: `/challenges/${numericId}/lobby${inviteCode ? `?code=${inviteCode}` : ""}` },
          });
          return;
        }
        setJoinError(
          error instanceof Error ? error.message : "Could not join this lobby.",
        );
      }
    }

    void ensureMember();
    return () => {
      ignore = true;
    };
  }, [numericId, inviteCode, navigate]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopiedTick(0), 2600);
    return () => window.clearTimeout(timer);
  }, [copied, copiedTick]);

  useEffect(() => {
    if (!dialog) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDialog(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [dialog]);

  function showToast(message: string) {
    setToastMessage(message);
    setCopiedTick((tick) => tick + 1);
  }

  async function handleCopyCode() {
    const joinCode = lobby?.code;
    if (!joinCode) return;
    try {
      await copyText(joinCode);
      showToast("Code copied");
    } catch {
      showToast("Couldn't copy code");
    }
  }

  async function handleShare() {
    const joinCode = lobby?.code;
    if (!joinCode || !lobby) return;
    const invite = buildLobbyInviteMessage(lobby.name, joinCode);
    try {
      if (navigator.share) {
        await navigator.share({
          title: lobby.name,
          text: invite,
        });
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
    }
    try {
      await copyText(invite);
      showToast("Invite copied");
    } catch {
      showToast("Couldn't copy invite");
    }
  }

  useEffect(() => {
    if (!lobby?.startedAt || !isGuest) return;
    navigate(`/challenges/${id}/plan-route`, {
      state: { prompt: lobby.prompt },
    });
  }, [id, isGuest, lobby?.prompt, lobby?.startedAt, navigate]);

  useEffect(() => {
    if (lobby?.status !== "CANCELLED") return;
    navigate("/challenges", {
      replace: true,
      state: isGuest ? { notice: "cancelled-by-host" } : undefined,
    });
  }, [isGuest, lobby?.status, navigate]);

  async function handleStart() {
    if (you && !you.host) return;
    if (!numericId) {
      return;
    }
    try {
      await startLobby(String(numericId));
      navigate(`/challenges/${id}/plan-route`, {
        state: { prompt: lobby?.prompt },
      });
    } catch (error) {
      if (error instanceof AuthError) {
        localStorage.removeItem(TOKEN_KEY);
        navigate("/login", { state: { from: `/challenges/${id}/lobby` } });
        return;
      }
      showToast(error instanceof Error ? error.message : "Could not start this challenge");
    }
  }

  async function confirmCancel() {
    setDialog(null);
    if (numericId === null) return;
    try {
      await cancelLobby(String(numericId));
      refetch();
      navigate("/challenges");
    } catch (error) {
      if (error instanceof AuthError) {
        localStorage.removeItem(TOKEN_KEY);
        navigate("/login", { state: { from: `/challenges/${id}/lobby` } });
        return;
      }
      showToast(error instanceof Error ? error.message : "Could not cancel this challenge");
    }
  }

  async function confirmLeave() {
    setDialog(null);
    if (numericId === null) return;
    try {
      await leaveLobby(String(numericId));
      refetch();
      navigate("/challenges");
    } catch (error) {
      if (error instanceof AuthError) {
        localStorage.removeItem(TOKEN_KEY);
        navigate("/login", { state: { from: `/challenges/${id}/lobby` } });
        return;
      }
      showToast(error instanceof Error ? error.message : "Could not leave this lobby");
    }
  }

  async function handleReady() {
    if (!you || you.host) return;
    if (numericId === null) return;
    const nextReady = !you.ready;
    setLobby((current) =>
      current
        ? {
            ...current,
            players: current.players.map((player) =>
              player.you ? { ...player, ready: nextReady } : player,
            ),
          }
        : current,
    );
    try {
      await setLobbyReady(String(numericId), nextReady);
      refetch();
    } catch (error) {
      setLobby((current) =>
        current
          ? {
              ...current,
              players: current.players.map((player) =>
                player.you ? { ...player, ready: !nextReady } : player,
              ),
            }
          : current,
      );
      if (error instanceof AuthError) {
        localStorage.removeItem(TOKEN_KEY);
        navigate("/login", { state: { from: `/challenges/${id}/lobby` } });
        return;
      }
      showToast(error instanceof Error ? error.message : "Could not update ready status");
    }
  }

  if (numericId === null) {
    return <ChallengeNotFound />;
  }

  if (phase === "error") {
    return (
      <div className="lobby-page">
        <BackLink pathDestination="/challenges" pathName="Challenges" />
        <div className="lobby-error" role="alert">
          <div className="lobby-error-icon">
            <WifiSlashIcon size={28} weight="bold" />
          </div>
          <h2>Couldn't load this challenge</h2>
          <p>Check your connection and try again. Your spot in the lobby is saved.</p>
          <Button variant="primary" onClick={() => setRetryCount((count) => count + 1)}>
            <ArrowClockwiseIcon size={18} weight="bold" aria-hidden="true" />
            Retry
          </Button>
          <button
            type="button"
            className="lobby-error-back"
            onClick={() => navigate("/challenges")}
          >
            Back to challenges
          </button>
        </div>
        <BottomNav />
      </div>
    );
  }

  if (phase === "loading" || !lobby) {
    return (
      <div className="lobby-page">
        <BackLink pathDestination="/challenges" pathName="Challenges" />
        <div className="lobby-skeleton" aria-hidden="true">
          <span className="sk-title" />
          <span className="sk-line sk-line-wide" />
          <span className="sk-line" />
          <span className="sk-code" />
          <div className="sk-players">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index}>
                <i />
                <span />
                <span />
              </div>
            ))}
          </div>
          <span className="sk-card" />
          <span className="sk-card sk-card-short" />
          <span className="sk-details" />
        </div>
        <p className="lobby-loading-label" role="status">
          <CircleNotchIcon size={18} weight="bold" aria-hidden="true" />
          Loading lobby...
        </p>
        <BottomNav />
      </div>
    );
  }

  const openSpots = Math.max(lobby.playerLimit - players.length, 0);
  const openSpotsArray = Array.from({ length: openSpots });

  return (
    <div className="lobby-page">
      <BackLink pathDestination="/challenges" pathName="Challenges" />
      <PageHeader
        title={lobby.name}
        subtitle={
          isGuest
            ? `Hosted by ${lobby.hostName} · Plan, walk, and share your route art.`
            : "Plan, walk, and share your route art."
        }
      />

      {joinError ? (
        <p className="lobby-error" role="alert">
          {joinError}
        </p>
      ) : null}

      {lobby.code ? (
      <button
        type="button"
        className="lobby-code"
        aria-label={`Copy join code ${lobby.code}`}
        onClick={handleCopyCode}
      >
        <span>Code: {lobby.code}</span>
        {copied ? (
          <span className="lobby-copied">
            <CheckIcon size={16} weight="bold" aria-hidden="true" />
            Copied
          </span>
        ) : (
          <ClipboardIcon
            className="lobby-clipboard"
            size={20}
            weight="bold"
            aria-hidden="true"
          />
        )}
      </button>
      ) : null}

      <section aria-label="Players">
        <p className="lobby-section-label">
          Players ({players.length}/{lobby.playerLimit})
        </p>
        <div className="lobby-players">
          {players.map((player) => {
            const showAsYou = player.you;
            return (
            <div key={player.userId} className="lobby-player">
              <div className="lobby-avatar-wrap">
                {player.host ? (
                  <CrownIcon
                    className="lobby-crown"
                    size={14}
                    weight="fill"
                    aria-hidden="true"
                  />
                ) : null}
                <span
                  className={[
                    "lobby-avatar",
                    player.ready ? "lobby-avatar-ready" : "lobby-avatar-waiting",
                    showAsYou ? "lobby-avatar-you" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  aria-hidden="true"
                >
                  {player.name.slice(0, 1)}
                </span>
              </div>
              <span className="lobby-player-name">
                {showAsYou ? "You" : getFirstName(player.name)}
              </span>
              <span
                className={
                  player.ready ? "lobby-player-status is-ready" : "lobby-player-status"
                }
              >
                {player.ready ? "Ready" : "Not ready"}
              </span>
            </div>
            );
          })}
          {openSpotsArray.map((_, index) => (
            <div key={`open-${index}`} className="lobby-player">
              <div className="lobby-avatar-wrap">
                <span className="lobby-avatar lobby-avatar-open" aria-hidden="true">
                  <PlusIcon size={16} weight="bold" />
                </span>
              </div>
              <span className="lobby-player-name">Open</span>
              <span className="lobby-player-status">—</span>
            </div>
          ))}
        </div>
      </section>

      {isGuest && you ? (
        <div className="lobby-ready">
          <div>
            <h2>I'm ready</h2>
            <p>Let {lobby.hostName} know you're set to start.</p>
          </div>
          <button
            type="button"
            className="ready-switch"
            role="switch"
            aria-checked={you.ready}
            aria-label="I'm ready"
            onClick={handleReady}
          >
            <span />
          </button>
        </div>
      ) : null}

      {lobby.code ? (
      <button type="button" className="lobby-share" onClick={handleShare}>
        <UploadSimpleIcon size={18} weight="bold" aria-hidden="true" />
        Share invite
      </button>
      ) : null}

      <section className="lobby-details" aria-labelledby="challenge-details-title">
        <p className="lobby-details-label">Challenge details</p>
        <h2 id="challenge-details-title">Draw a {lobby.prompt.toLowerCase()}</h2>
        <p>Create a route that looks like a {lobby.prompt.toLowerCase()}.</p>
        <p className="lobby-details-strong">{lobby.playerLimit} players</p>
        <p>Complete at your own pace.</p>
        <p className="lobby-details-strong">Challenge duration</p>
        <p>
          {lobby.durationHours ? `${lobby.durationHours} hours · ` : ""}
          Begins when the host starts
        </p>
      </section>

      <div className="lobby-actions">
        {isGuest ? (
          <>
            <p className="lobby-waiting">
              <span className="lobby-waiting-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              {lobby.startedAt
                ? "Challenge started"
                : `Waiting for ${lobby.hostName} to start`}
            </p>
            {lobby.startedAt ? null : (
              <button type="button" className="lobby-cancel" onClick={() => setDialog("leave")}>
                Leave challenge
              </button>
            )}
          </>
        ) : (
          <>
            <p className="lobby-host-note">You're the host</p>
            {lobby.startedAt ? (
              <Button
                variant="primary"
                onClick={() =>
                  navigate(`/challenges/${id}/plan-route`, {
                    state: { prompt: lobby.prompt },
                  })
                }
              >
                Continue challenge
              </Button>
            ) : (
              <>
                <Button variant="primary" onClick={handleStart}>
                  Start challenge
                </Button>
                <button type="button" className="lobby-cancel" onClick={() => setDialog("cancel")}>
                  Cancel challenge
                </button>
              </>
            )}
          </>
        )}
      </div>

      {copied ? (
        <p className="lobby-toast" role="status">
          <CheckIcon size={16} weight="bold" aria-hidden="true" />
          {toastMessage}
        </p>
      ) : null}

      <BottomNav />

      {dialog ? (
        <LobbyConfirmDialog
          kind={dialog}
          lobby={lobby}
          onClose={() => setDialog(null)}
          onConfirm={dialog === "cancel" ? confirmCancel : confirmLeave}
        />
      ) : null}
    </div>
  );
}

type LobbyConfirmDialogProps = {
  kind: LobbyDialog;
  lobby: LobbyDetails;
  onClose: () => void;
  onConfirm: () => void;
};

function LobbyConfirmDialog({
  kind,
  lobby,
  onClose,
  onConfirm,
}: LobbyConfirmDialogProps) {
  const titleId = useId();
  const isCancel = kind === "cancel";
  const others = joinNames(
    lobby.players.filter((player) => !player.host).map((player) => player.name),
  );

  return (
    <div className="lobby-dialog-backdrop" onClick={onClose}>
      <div
        className="lobby-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="lobby-dialog-toolbar">
          <span className="lobby-dialog-icon" aria-hidden="true">
            {isCancel ? <ProhibitIcon size={18} weight="bold" /> : <SignOutIcon size={18} weight="bold" />}
          </span>
          {isCancel ? <span className="lobby-host-badge">HOST ONLY</span> : null}
        </div>
        <h2 id={titleId}>
          {isCancel ? "Cancel this challenge?" : "Leave this challenge?"}
        </h2>
        <p>
          {isCancel
            ? `${lobby.name} will end for everyone. ${others} will be removed and notified. This can't be undone.`
            : `You'll be removed from ${lobby.name} and your seat opens up. You can rejoin with code ${lobby.code ?? "the invite"} while the lobby is open.`}
        </p>
        <button type="button" className="lobby-danger-button" onClick={onConfirm}>
          {isCancel ? "Cancel challenge" : "Leave challenge"}
        </button>
        <button type="button" className="lobby-keep-button" onClick={onClose}>
          {isCancel ? "Keep challenge" : "Stay in lobby"}
        </button>
      </div>
    </div>
  );
}
