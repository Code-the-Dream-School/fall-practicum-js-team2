export type LobbyPlayer = {
  userId: number;
  name: string;
  ready: boolean;
  host?: boolean;
  you?: boolean;
};

export type LobbyDetails = {
  name: string;
  code: string | null;
  prompt: string;
  playerLimit: number;
  durationHours: number | null;
  hostName: string;
  status: string;
  startedAt: string | null;
  players: LobbyPlayer[];
};

export type LobbyDialog = "leave" | "cancel";