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
    <div>
      <p>{game.privacy} Challenge</p>
      <p>{game.lobbyName}</p>
      <p>Draw a {word}</p>
      <p>Plan a {word}-shaped route, then walk it or run it</p>
      <p>
        {numOfParticipants} / {game.maxParticipants} players • {durationHours}
        -hour challenge
      </p>
    </div>
  );
}
