import { afterEach, describe, expect, it, vi } from "vitest";
import { startLobby } from "./start";

describe("startLobby", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("posts start with the auth header", async () => {
    localStorage.setItem("vango_token", "token");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await startLobby("12");

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/games/12/start"),
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer token",
        }),
      }),
    );
  });
});