import { afterEach, describe, expect, it, vi } from "vitest";
import { cancelLobby } from "./cancel";

describe("cancelLobby", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("posts cancel with the auth header", async () => {
    localStorage.setItem("vango_token", "token");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await cancelLobby("12");

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/games/12/cancel"),
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer token",
        }),
      }),
    );
  });
});
