import type { LobbyApiGame } from "../api/games/lobby.types";
import type { LobbyDetails, LobbyPlayer } from "../types/lobby";

export function durationHours(startDate: string | null, endDate: string | null) {
  if (!startDate || !endDate) return null;
  const hours = (new Date(endDate).getTime() - new Date(startDate).getTime()) / 36e5;
  if (!Number.isFinite(hours) || hours <= 0) return null;
  return Math.round(hours);
}

export function toLobby(
  game: LobbyApiGame,
  previous: LobbyPlayer[],
  isJoiner: boolean,
): LobbyDetails {
  const readyByUser = new Map(previous.map((player) => [player.userId, player.ready]));
  const previousYou = previous.find((player) => player.you)?.userId;
  const host = game.participants.find((player) => player.isHost);
  const guestIds = game.participants
    .filter((player) => !player.isHost)
    .map((player) => player.userId);
  const youId = previousYou ?? guestIds[0];

  return {
    name: game.lobbyName,
    code: game.joinCode,
    prompt: game.pictionaryWord,
    playerLimit: game.maxParticipants,
    durationHours: durationHours(game.startDate, game.endDate),
    hostName: host?.name ?? "the host",
    status: game.status,
    players: game.participants.map((player) => ({
      userId: player.userId,
      name: player.name,
      host: player.isHost,
      ready: player.isHost || (readyByUser.get(player.userId) ?? false),
      you: isJoiner && player.userId === youId,
    })),
  };
}

export function joinNames(names: string[]) {
  if (names.length <= 1) return names[0] ?? "everyone";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}