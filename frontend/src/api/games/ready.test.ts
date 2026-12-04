import { afterEach, describe, expect, it, vi } from "vitest";
import { setLobbyReady } from "./ready";

describe("setLobbyReady", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("patches ready with the auth header", async () => {
    localStorage.setItem("vango_token", "token");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await setLobbyReady("12", true);

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/games/12/ready"),
      expect.objectContaining({
        method: "PATCH",
        headers: expect.objectContaining({
          Authorization: "Bearer token",
        }),
        body: JSON.stringify({ ready: true }),
      }),
    );
  });
});
