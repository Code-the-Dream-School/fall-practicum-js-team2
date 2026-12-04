import "./ChallengeFoundCard.css";
import type { FoundGame } from "../../api/games/join";

type ChallengeFoundCardProps = {
  game: FoundGame;
};

export function ChallengeFoundCard({ game }: ChallengeFoundCardProps) {
  const word = game.pictionaryWord.toLowerCase();
  const numOfParticipants = game.participants.length;
  const durationMs =
    new Date(game.endDate).getTime() - new Date(game.startDate).getTime();
  const durationHours = Math.round(durationMs / (1000 * 60 * 60));
  return (
    <div className="challenge-found-card">
      <p className="challenge-found-card-label">{game.privacy} Challenge</p>
      <h2 className="challenge-found-card-title">{game.lobbyName}</h2>
      <h3 className="challenge-found-card-prompt">Draw a {word}</h3>
      <p className="challenge-found-card-description">
        Plan a {word}-shaped route, then walk it or run it
      </p>
      <p className="challenge-found-card-meta">
        {numOfParticipants} / {game.maxParticipants} players • {durationHours}
        -hour challenge
      </p>
    </div>
  );
}
