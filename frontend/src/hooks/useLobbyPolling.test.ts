import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LobbyApiGame } from "../api/games/lobby.types";
import { fetchLobby } from "../api/games/lobby";
import { useLobbyPolling } from "./useLobbyPolling";

const { pollMs } = vi.hoisted(() => ({ pollMs: 100 }));

vi.mock("../api/games/lobby", () => ({
  fetchLobby: vi.fn(),
}));

vi.mock("../api/games/lobbyPolling", () => ({
  LOBBY_POLL_MS: pollMs,
}));

function sampleGame(participantNames: string[]): LobbyApiGame {
  const [hostName, ...guestNames] = participantNames;
  const participants = [
    { userId: 1, name: hostName, isHost: true, isReady: true },
    ...guestNames.map((name, index) => ({
      userId: index + 2,
      name,
      isHost: false,
      isReady: false,
    })),
  ];
  return {
    lobbyName: "Weekend sketch walk",
    pictionaryWord: "heart",
    joinCode: "VG4821",
    maxParticipants: 5,
    status: "ACTIVE",
    startDate: null,
    endDate: null,
    participants,
  };
}

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => state,
  });
}

function delay(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

describe("useLobbyPolling", () => {
  beforeEach(() => {
    setVisibility("visible");
    vi.mocked(fetchLobby).mockReset();
    vi.mocked(fetchLobby).mockResolvedValue(sampleGame(["Tanis", "Edward"]));
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  it("loads the lobby once on mount", async () => {
    const { result } = renderHook(() =>
      useLobbyPolling({
        gameId: "7",
        joinCode: null,
        preview: null,
        retryCount: 0,
      }),
    );

    await waitFor(() => expect(result.current.phase).toBe("ready"));
    expect(fetchLobby).toHaveBeenCalledTimes(1);
    expect(fetchLobby).toHaveBeenCalledWith("7", null);
    expect(result.current.lobby?.players.map((player) => player.name)).toEqual([
      "Tanis",
      "Edward",
    ]);
  });

  it(`refetches every ${pollMs}ms and updates the roster`, async () => {
    const { result } = renderHook(() =>
      useLobbyPolling({
        gameId: "7",
        joinCode: null,
        preview: null,
        retryCount: 0,
      }),
    );

    await waitFor(() => expect(result.current.phase).toBe("ready"));
    expect(result.current.lobby?.players).toHaveLength(2);

    vi.mocked(fetchLobby).mockResolvedValue(sampleGame(["Tanis", "Edward", "Tonny"]));

    await delay(pollMs + 50);

    await waitFor(() => expect(result.current.lobby?.players).toHaveLength(3));
    expect(vi.mocked(fetchLobby).mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(result.current.lobby?.players.map((player) => player.name)).toEqual([
      "Tanis",
      "Edward",
      "Tonny",
    ]);
  });

  it("does not poll while the document is hidden", async () => {
    setVisibility("hidden");

    const { result } = renderHook(() =>
      useLobbyPolling({
        gameId: "7",
        joinCode: null,
        preview: null,
        retryCount: 0,
      }),
    );

    await waitFor(() => expect(result.current.phase).toBe("ready"));
    const callsAfterLoad = vi.mocked(fetchLobby).mock.calls.length;

    await delay(pollMs * 2);

    expect(vi.mocked(fetchLobby).mock.calls.length).toBe(callsAfterLoad);
  });

  it("refetches when the tab becomes visible again", async () => {
    setVisibility("hidden");

    const { result } = renderHook(() =>
      useLobbyPolling({
        gameId: "7",
        joinCode: null,
        preview: null,
        retryCount: 0,
      }),
    );

    await waitFor(() => expect(result.current.phase).toBe("ready"));
    const callsAfterLoad = vi.mocked(fetchLobby).mock.calls.length;

    vi.mocked(fetchLobby).mockResolvedValue(sampleGame(["Tanis", "Edward", "Arturo"]));

    setVisibility("visible");
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
      await Promise.resolve();
    });

    await waitFor(() => expect(result.current.lobby?.players).toHaveLength(3));
    expect(vi.mocked(fetchLobby).mock.calls.length).toBeGreaterThan(callsAfterLoad);
  });

  it("skips the API when preview=error until retry", () => {
    const { result, rerender } = renderHook(
      (props: { retryCount: number }) =>
        useLobbyPolling({
          gameId: "7",
          joinCode: null,
          preview: "error",
          retryCount: props.retryCount,
        }),
      { initialProps: { retryCount: 0 } },
    );

    expect(fetchLobby).not.toHaveBeenCalled();
    expect(result.current.phase).toBe("error");

    rerender({ retryCount: 1 });
    return waitFor(() => {
      expect(result.current.phase).toBe("ready");
      expect(fetchLobby).toHaveBeenCalledTimes(1);
    });
  });
});