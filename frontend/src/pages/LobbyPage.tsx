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
import { BackLink } from "../components/common/BackLink";
import { BottomNav } from "../components/common/BottomNav";
import { Button } from "../components/common/Button";
import { PageHeader } from "../components/common/PageHeader";

type LobbyPlayer = {
  name: string;
  ready: boolean;
  host?: boolean;
  you?: boolean;
};

const LOBBY = {
  name: "Weekend sketch walk",
  code: "VG4821",
  prompt: "heart",
  playerLimit: 5,
  durationHours: 72,
  hostName: "Tanis",
  players: [
    { name: "Tanis", ready: true, host: true },
    { name: "Tonny", ready: true },
    { name: "Arturo", ready: false },
    { name: "Edward", ready: true, you: true },
  ] satisfies LobbyPlayer[],
};

type LobbyDialog = "leave" | "cancel";

function joinNames(names: string[]) {
  if (names.length <= 1) return names[0] ?? "everyone";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export function LobbyPage() {
  const { id = "1" } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isJoiner = searchParams.get("role") === "guest";
  const [players, setPlayers] = useState(LOBBY.players);
  const [phase, setPhase] = useState<"loading" | "error" | "ready">("loading");
  const [retryCount, setRetryCount] = useState(0);
  const [copiedTick, setCopiedTick] = useState(0);
  const [dialog, setDialog] = useState<LobbyDialog | null>(null);
  const copied = copiedTick > 0;
  const you = players.find((player) => player.you);
  const preview = searchParams.get("state");

  useEffect(() => {
    if (preview === "loading" && retryCount === 0) {
      setPhase("loading");
      return;
    }
    if (preview === "error" && retryCount === 0) {
      setPhase("error");
      return;
    }
    // Placeholder for GET /api/games/:id.
    setPhase("loading");
    const timer = window.setTimeout(() => setPhase("ready"), 900);
    return () => window.clearTimeout(timer);
  }, [id, preview, retryCount]);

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

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(LOBBY.code);
    } catch {
      const input = document.createElement("textarea");
      input.value = LOBBY.code;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      input.remove();
    }
    setCopiedTick((tick) => tick + 1);
  }

  function handleShare() {
    // Placeholder until invite sharing is wired to the API.
    console.info("[lobby placeholder] share invite", id);
  }

  function handleStart() {
    // Placeholder for POST /api/games/:id/start.
    console.info("[lobby placeholder] start challenge", id);
  }

  function confirmCancel() {
    // Placeholder for cancelling the lobby.
    console.info("[lobby placeholder] cancel challenge", id);
    setDialog(null);
    navigate("/challenges");
  }

  function confirmLeave() {
    // Placeholder for leaving the lobby.
    console.info("[lobby placeholder] leave challenge", id);
    setDialog(null);
    navigate("/challenges");
  }

  function handleReady() {
    setPlayers((current) =>
      current.map((player) =>
        player.you ? { ...player, ready: !player.ready } : player,
      ),
    );
    // Placeholder until a ready endpoint exists.
    console.info("[lobby placeholder] set ready", id);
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

  if (phase === "loading") {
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

  return (
    <div className="lobby-page">
      <BackLink pathDestination="/challenges" pathName="Challenges" />
      <PageHeader
        title={LOBBY.name}
        subtitle={
          isJoiner
            ? `Hosted by ${LOBBY.hostName} · Plan, walk, and share your route art.`
            : "Plan, walk, and share your route art."
        }
      />

      <button
        type="button"
        className="lobby-code"
        aria-label={`Copy join code ${LOBBY.code}`}
        onClick={handleCopyCode}
      >
        <span>Code: {LOBBY.code}</span>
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

      <section aria-label="Players">
        <p className="lobby-section-label">
          Players ({players.length}/{LOBBY.playerLimit})
        </p>
        <div className="lobby-players">
          {players.map((player) => {
            const showAsYou = isJoiner && player.you;
            return (
            <div key={player.name} className="lobby-player">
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
                {showAsYou ? "You" : player.name}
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
          <div className="lobby-player">
            <div className="lobby-avatar-wrap">
              <span className="lobby-avatar lobby-avatar-open" aria-hidden="true">
                <PlusIcon size={16} weight="bold" />
              </span>
            </div>
            <span className="lobby-player-name">Open</span>
            <span className="lobby-player-status">—</span>
          </div>
        </div>
      </section>

      {isJoiner && you ? (
        <div className="lobby-ready">
          <div>
            <h2>I'm ready</h2>
            <p>Let {LOBBY.hostName} know you're set to start.</p>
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

      <button type="button" className="lobby-share" onClick={handleShare}>
        <UploadSimpleIcon size={18} weight="bold" aria-hidden="true" />
        Share invite
      </button>

      <section className="lobby-details" aria-labelledby="challenge-details-title">
        <p className="lobby-details-label">Challenge details</p>
        <h2 id="challenge-details-title">Draw a {LOBBY.prompt}</h2>
        <p>Create a route that looks like a {LOBBY.prompt}.</p>
        <p className="lobby-details-strong">{LOBBY.playerLimit} players</p>
        <p>Complete at your own pace.</p>
        <p className="lobby-details-strong">Challenge duration</p>
        <p>{LOBBY.durationHours} hours · Begins when the host starts</p>
      </section>

      <div className="lobby-actions">
        {isJoiner ? (
          <>
            <p className="lobby-waiting">
              <span className="lobby-waiting-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              Waiting for {LOBBY.hostName} to start
            </p>
            <button type="button" className="lobby-cancel" onClick={() => setDialog("leave")}>
              Leave challenge
            </button>
          </>
        ) : (
          <>
            <p className="lobby-host-note">You're the host</p>
            <Button variant="primary" onClick={handleStart}>
              Start challenge
            </Button>
            <button type="button" className="lobby-cancel" onClick={() => setDialog("cancel")}>
              Cancel challenge
            </button>
          </>
        )}
      </div>

      {copied ? (
        <p className="lobby-toast" role="status">
          <CheckIcon size={16} weight="bold" aria-hidden="true" />
          Code copied
        </p>
      ) : null}

      <BottomNav />

      {dialog ? (
        <LobbyConfirmDialog
          kind={dialog}
          onClose={() => setDialog(null)}
          onConfirm={dialog === "cancel" ? confirmCancel : confirmLeave}
        />
      ) : null}
    </div>
  );
}

type LobbyConfirmDialogProps = {
  kind: LobbyDialog;
  onClose: () => void;
  onConfirm: () => void;
};

function LobbyConfirmDialog({ kind, onClose, onConfirm }: LobbyConfirmDialogProps) {
  const titleId = useId();
  const isCancel = kind === "cancel";
  const others = joinNames(
    LOBBY.players.filter((player) => !player.host).map((player) => player.name),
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
            ? `${LOBBY.name} will end for everyone. ${others} will be removed and notified. This can't be undone.`
            : `You'll be removed from ${LOBBY.name} and your seat opens up. You can rejoin with code ${LOBBY.code} while the lobby is open.`}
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
