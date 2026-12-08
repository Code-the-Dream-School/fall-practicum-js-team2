import { afterEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "./client";
import { AuthError } from "../lib/auth";

describe("apiFetch", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("sends the request to the full URL with the auth token", async () => {
    localStorage.setItem("vango_token", "token");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await apiFetch("/api/games/42");

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/games/42"),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer token",
        }),
      }),
    );
  });

  it("clears the token, redirects to login, and throws AuthError on 401", async () => {
    localStorage.setItem("vango_token", "token");
    // jsdom can't navigate, so swap in a plain object we can inspect
    vi.stubGlobal("location", { href: "" });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ success: false, message: "token is invalid" }),
      }),
    );
    await expect(apiFetch("/api/games/42")).rejects.toThrow(AuthError);
    expect(localStorage.getItem("vango_token")).toBeNull();
    expect(window.location.href).toBe("/login");
  });
});
