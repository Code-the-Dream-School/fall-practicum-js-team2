import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChallengesPage } from "./ChallengesPage";

vi.mock("../api/games/join", () => ({
  joinGame: vi.fn(),
}));

vi.mock("../components/common/BackLink", async () => {
  const { Link } = await import("react-router-dom");
  return {
    BackLink: ({
      pathDestination,
      pathName,
    }: {
      pathDestination: string;
      pathName: string;
    }) => <Link to={pathDestination}>{pathName}</Link>,
  };
});

vi.mock("../components/common/BottomNav", () => ({
  BottomNav: () => null,
}));

describe("ChallengesPage", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows a toast when a guest is redirected after host cancel", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true, data: [] }),
      }),
    );

    render(
      <MemoryRouter
        initialEntries={[{ pathname: "/challenges", state: { notice: "cancelled-by-host" } }]}
      >
        <Routes>
          <Route path="/challenges" element={<ChallengesPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByText("This challenge was cancelled by the host"),
    ).toBeTruthy();
  });
});
