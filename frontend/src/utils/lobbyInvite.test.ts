import { afterEach, describe, expect, it, vi } from "vitest";
import { buildLobbyInviteMessage, copyText } from "./lobbyInvite";

describe("buildLobbyInviteMessage", () => {
  it("includes the lobby name and join code from the API", () => {
    expect(buildLobbyInviteMessage("Weekend sketch walk", "VG4821")).toContain(
      "Weekend sketch walk",
    );
    expect(buildLobbyInviteMessage("Weekend sketch walk", "VG4821")).toContain(
      "VG4821",
    );
  });
});

describe("copyText", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("writes to the clipboard API", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });

    await copyText("VG4821");

    expect(writeText).toHaveBeenCalledWith("VG4821");
  });
});