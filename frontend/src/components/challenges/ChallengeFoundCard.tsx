import "./ChallengeFoundCard.css";
import type { FoundGame } from "../../api/games/join";
import type { LobbyApiPlayer } from "../../api/games/lobby.types";
import { getFirstName } from "../../utils/getFirstName";

type ChallengeFoundCardProps = {
  game: FoundGame;
  players: LobbyApiPlayer[];
};

export function ChallengeFoundCard({ game, players }: ChallengeFoundCardProps) {
  const word = game.pictionaryWord.toLowerCase();
  const numOfParticipants = game.participants.length;
  const durationMs =
    new Date(game.endDate).getTime() - new Date(game.startDate).getTime();
  const durationHours = Math.round(durationMs / (1000 * 60 * 60));
  const host = players.find((player) => player.isHost);

  return (
    <div className="challenge-found-card">
      <p className="challenge-found-card-label">{game.privacy} Challenge</p>
      <h2 className="challenge-found-card-title">{game.lobbyName}</h2>
      {host && (
        <p className="challenge-found-card-host">
          Hosted by {getFirstName(host.name)}
        </p>
      )}

      <h3 className="challenge-found-card-prompt">Draw a {word}</h3>
      <p className="challenge-found-card-description">
        Plan a {word}-shaped route, then walk it or run it
      </p>
      <p className="challenge-found-card-meta">
        {numOfParticipants} / {game.maxParticipants} players • {durationHours}
        -hour challenge
      </p>
      {players.length > 0 && (
        <p className="challenge-found-card-players">
          {players.map((player) => getFirstName(player.name)).join(" · ")}
        </p>
      )}
    </div>
  );
}
