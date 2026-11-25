import { apiUrl } from "../client";
import { authHeaders } from "../../lib/auth";
import type { LobbyApiGame } from "./lobby.types";

export async function fetchLobby(gameId: string): Promise<LobbyApiGame> {
  const response = await fetch(apiUrl(`/api/games/${gameId}/lobby`), {
    headers: authHeaders(),
  });
  if (!response.ok) {
    throw new Error("Couldn't load this challenge");
  }
  const body = await response.json();
  if (!body?.data?.lobbyName) {
    throw new Error("Couldn't load this challenge");
  }
  return body.data;
}