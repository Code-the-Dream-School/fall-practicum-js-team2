import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchDrawings } from "./drawings";

describe("fetchDrawings", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns drawing records for the challenge", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: [{ coordinates: [[47.6, -122.33], [47.61, -122.33]] }],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchDrawings("42")).resolves.toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/games/42/drawings"),
      expect.objectContaining({ headers: expect.any(Object) }),
    );
  });
});
