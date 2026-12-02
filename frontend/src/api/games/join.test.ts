import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchGameIdByJoinCode, joinGame } from "./join";

describe("joinGame", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("sends game id with auth header", async () => {
    localStorage.setItem("vango_token", "token");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await joinGame(42);

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/games/join"),
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer token",
        }),
        body: JSON.stringify({ gameId: 42 }),
      }),
    );
  });

  it("treats already-joined as success", async () => {
    localStorage.setItem("vango_token", "token");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({ message: "You are already in this game lobby" }),
      }),
    );

    await expect(joinGame(7)).resolves.toBeUndefined();
  });
});

describe("fetchGameIdByJoinCode", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("returns game id from lookup", async () => {
    localStorage.setItem("vango_token", "token");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ data: { id: 99 } }),
      }),
    );

    await expect(fetchGameIdByJoinCode("abc123")).resolves.toBe(99);
  });
});