import { afterEach, describe, expect, it, vi } from "vitest";
import { leaveLobby } from "./leave";

describe("leaveLobby", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("posts leave with the auth header", async () => {
    localStorage.setItem("vango_token", "token");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await leaveLobby("12");

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/games/12/leave"),
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer token",
        }),
      }),
    );
  });
});
