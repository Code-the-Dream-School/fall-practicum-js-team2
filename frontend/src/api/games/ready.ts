import { apiUrl } from "../client";
import { AuthError, jsonAuthHeaders } from "../../lib/auth";

type ReadyResponse = {
  message?: string;
};

export async function setLobbyReady(gameId: string, ready: boolean): Promise<void> {
  const response = await fetch(apiUrl(`/api/games/${gameId}/ready`), {
    method: "PATCH",
    headers: jsonAuthHeaders(),
    body: JSON.stringify({ ready }),
  });

  const result = (await response.json().catch(() => ({}))) as ReadyResponse;

  if (response.status === 401) {
    throw new AuthError();
  }

  if (!response.ok) {
    throw new Error(result.message || "Could not update ready status");
  }
}
