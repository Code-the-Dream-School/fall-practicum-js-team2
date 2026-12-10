import { useCallback, useEffect, useRef, useState } from "react";
import { fetchLobby } from "../api/games/lobby";
import { LOBBY_POLL_MS } from "../api/games/lobbyPolling";
import { getUserIdFromToken } from "../lib/auth";
import type { LobbyDetails } from "../types/lobby";
import { toLobby } from "../utils/lobbyMap";

export type LobbyPhase = "loading" | "error" | "ready";

type UseLobbyPollingOptions = {
  gameId: number | null;
  joinCode: string | null;
  preview: string | null;
  retryCount: number;
};

export function useLobbyPolling({
  gameId,
  joinCode,
  preview,
  retryCount,
}: UseLobbyPollingOptions) {
  const [lobby, setLobby] = useState<LobbyDetails | null>(null);
  const [fetchedPhase, setPhase] = useState<LobbyPhase>("loading");
  const loadRef = useRef<(isFirst: boolean) => Promise<void>>(async () => {});
  const previewPhase: LobbyPhase | null =
    retryCount === 0 && preview === "loading"
      ? "loading"
      : retryCount === 0 && preview === "error"
        ? "error"
        : null;
  const phase = previewPhase ?? fetchedPhase;

  useEffect(() => {
    if (previewPhase) return;
    if (gameId === null) return;

    let ignore = false;

    async function load(isFirst: boolean) {
      if (isFirst) setPhase("loading");
      try {
        const game = await fetchLobby(String(gameId), joinCode);
        if (ignore) return;
        const viewerUserId = getUserIdFromToken();
        setLobby((current) => toLobby(game, current?.players ?? [], viewerUserId));
        setPhase("ready");
      } catch {
        if (ignore) return;
        if (isFirst) setPhase("error");
      }
    }

    loadRef.current = load;
    load(true);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") load(false);
    }, LOBBY_POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") load(false);
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      ignore = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [gameId, joinCode, previewPhase]);

  const refetch = useCallback(() => {
    void loadRef.current(false);
  }, []);

  return { lobby, phase, setLobby, refetch };
}