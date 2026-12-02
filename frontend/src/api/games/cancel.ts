import { apiUrl } from "../client";
import { AuthError, jsonAuthHeaders } from "../../lib/auth";

type CancelResponse = {
  message?: string;
};

export async function cancelLobby(gameId: string): Promise<void> {
  const response = await fetch(apiUrl(`/api/games/${gameId}/cancel`), {
    method: "POST",
    headers: jsonAuthHeaders(),
  });

  const result = (await response.json().catch(() => ({}))) as CancelResponse;

  if (response.status === 401) {
    throw new AuthError();
  }

  if (!response.ok) {
    throw new Error(result.message || "Could not cancel this challenge");
  }
}
