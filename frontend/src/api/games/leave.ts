import { apiUrl } from "../client";
import { AuthError, jsonAuthHeaders } from "../../lib/auth";

type LeaveResponse = {
  message?: string;
};

export async function leaveLobby(gameId: string): Promise<void> {
  const response = await fetch(apiUrl(`/api/games/${gameId}/leave`), {
    method: "POST",
    headers: jsonAuthHeaders(),
  });

  const result = (await response.json().catch(() => ({}))) as LeaveResponse;

  if (response.status === 401) {
    throw new AuthError();
  }

  if (!response.ok) {
    throw new Error(result.message || "Could not leave this lobby");
  }
}
