import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchLobby } from "./lobby";

describe("fetchLobby", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("requests the lobby route and returns game data", async () => {
    const payload = {
      lobbyName: "Sketch",
      pictionaryWord: "star",
      joinCode: null,
      maxParticipants: 4,
      status: "ACTIVE",
      startDate: null,
      endDate: null,
      participants: [],
    };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: payload }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const game = await fetchLobby("99");

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/games/99/lobby"),
      expect.objectContaining({ headers: expect.any(Object) }),
    );
    expect(game.lobbyName).toBe("Sketch");
  });
});