export type LobbyApiPlayer = {
  userId: number;
  name: string;
  isHost: boolean;
  isReady: boolean;
};

export type LobbyApiGame = {
  lobbyName: string;
  pictionaryWord: string;
  joinCode: string | null;
  maxParticipants: number;
  status: string;
  startDate: string | null;
  startedAt?: string | null;
  endDate: string | null;
  participants: LobbyApiPlayer[];
};