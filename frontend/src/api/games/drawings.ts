import { apiUrl } from "../client";
import { authHeaders } from "../../lib/auth";

export type GameDrawing = {
  participant?: {
    user?: {
      id?: number;
    };
  };
  coordinates?: unknown;
};

export async function fetchDrawings(gameId: string): Promise<GameDrawing[]> {
  const response = await fetch(apiUrl(`/api/games/${gameId}/drawings`), {
    headers: authHeaders(),
  });
  if (!response.ok) {
    throw new Error("Couldn't load this route");
  }
  const body = (await response.json()) as { data?: GameDrawing[] };
  return Array.isArray(body.data) ? body.data : [];
}
