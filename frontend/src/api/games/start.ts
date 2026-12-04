import { apiUrl } from "../client";
import { AuthError, jsonAuthHeaders } from "../../lib/auth";

type StartResponse = {
  message?: string;
};

export async function startLobby(gameId: string): Promise<void> {
  const response = await fetch(apiUrl(`/api/games/${gameId}/start`), {
    method: "POST",
    headers: jsonAuthHeaders(),
  });

  const result = (await response.json().catch(() => ({}))) as StartResponse;

  if (response.status === 401) {
    throw new AuthError();
  }

  if (!response.ok) {
    throw new Error(result.message || "Could not start this challenge");
  }
}
