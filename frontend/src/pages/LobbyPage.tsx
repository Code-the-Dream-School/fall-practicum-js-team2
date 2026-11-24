import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import {
  CheckIcon,
  ClipboardIcon,
  CrownIcon,
  PlusIcon,
  UploadSimpleIcon,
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

export function LobbyPage() {
  const { id = "1" } = useParams();
  const [searchParams] = useSearchParams();
  const isJoiner = searchParams.get("role") === "guest";
  const [players, setPlayers] = useState(LOBBY.players);
  const [copiedTick, setCopiedTick] = useState(0);
  const copied = copiedTick > 0;
  const you = players.find((player) => player.you);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopiedTick(0), 2600);
    return () => window.clearTimeout(timer);
  }, [copied, copiedTick]);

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

  function handleCancel() {
    // Placeholder for cancelling the lobby.
    console.info("[lobby placeholder] cancel challenge", id);
  }

  function handleLeave() {
    // Placeholder for leaving the lobby.
    console.info("[lobby placeholder] leave challenge", id);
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
            <button type="button" className="lobby-cancel" onClick={handleLeave}>
              Leave challenge
            </button>
          </>
        ) : (
          <>
            <p className="lobby-host-note">You're the host</p>
            <Button variant="primary" onClick={handleStart}>
              Start challenge
            </Button>
            <button type="button" className="lobby-cancel" onClick={handleCancel}>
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
    </div>
  );
}
