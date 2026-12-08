import { apiUrl } from "../client";
import { AuthError, authHeaders, jsonAuthHeaders } from "../../lib/auth";

type JoinResponse = {
  message?: string;
  success?: boolean;
};

export type FoundGame = {
  id: number;
  lobbyName: string;
  pictionaryWord: string;
  status: "ACTIVE" | "COMPLETED" | "CANCELLED";
  privacy: "SOLO" | "PUBLIC" | "PRIVATE";
  startDate: string;
  startedAt: string | null;
  endDate: string;
  participants: { userId: number }[];
  maxParticipants: number;
};

export async function joinGame(
  gameId: number,
  joinCode?: string,
): Promise<void> {
  const body: { gameId: number; joinCode?: string } = { gameId };
  if (joinCode) {
    body.joinCode = joinCode.trim().toUpperCase();
  }

  const response = await fetch(apiUrl("/api/games/join"), {
    method: "POST",
    headers: jsonAuthHeaders(),
    body: JSON.stringify(body),
  });

  const result = (await response.json().catch(() => ({}))) as JoinResponse;
  const message = result.message ?? "";

  if (response.status === 401) {
    throw new AuthError();
  }

  if (response.status === 400 && message.toLowerCase().includes("already")) {
    return;
  }

  if (!response.ok) {
    throw new Error(message || "Could not join this lobby");
  }
}

type GameByCodeResponse = {
  data?: { id: number };
  message?: string;
};

type FoundGameResponse = {
  data?: FoundGame;
  message?: string;
};

export async function fetchGameByJoinCode(
  joinCode: string,
): Promise<FoundGame> {
  const normalized = joinCode.trim().toUpperCase();
  const response = await fetch(
    apiUrl(`/api/games/code/${encodeURIComponent(normalized)}`),
    {
      headers: authHeaders(),
    },
  );

  const result = (await response.json().catch(() => ({}))) as FoundGameResponse;

  if (response.status === 401) {
    throw new AuthError();
  }
  if (!response.ok || !result.data?.id) {
    throw new Error(result.message ?? "No lobby found for that code");
  }

  return result.data;
}

export async function fetchGameIdByJoinCode(joinCode: string): Promise<number> {
  const normalized = joinCode.trim().toUpperCase();
  const response = await fetch(
    apiUrl(`/api/games/code/${encodeURIComponent(normalized)}`),
    {
      headers: authHeaders(),
    },
  );

  const result = (await response
    .json()
    .catch(() => ({}))) as GameByCodeResponse;

  if (response.status === 401) {
    throw new AuthError();
  }
  if (!response.ok || !result.data?.id) {
    throw new Error(result.message ?? "No lobby found for that code");
  }

  return result.data.id;
}
