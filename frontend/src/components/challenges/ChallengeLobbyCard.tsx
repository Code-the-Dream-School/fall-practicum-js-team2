import React from "react";
import { Button } from "../common/Button";
import heartImg from "../../assets/heart.jpg";
import starImg from "../../assets/Star.jpg";
import swanImg from "../../assets/swan.jpg";
import "./ChallengeLobbyCard.css"

export interface Challenge {
  id: number | string;
  lobbyName?: string;
  pictionaryWord: string;
  status: "ACTIVE" | "COMPLETED" | "CANCELLED";
  privacy: "PUBLIC" | "PRIVATE"| "SOLO";
  difficulty?: "EASY" | "MEDIUM" | "HARD";
  endDate?: string;
  participantsCount?: number;
  maxParticipants?: number;
  _count?: {
    participants: number;
  };
}

interface ChallengeLobbyCardProps {
  challenge: Challenge;
  onSelect?: (challenge: Challenge) => void;
  isJoining?: boolean;
}

const PROMPT_IMAGES: Record<string, string> = {
  heart: heartImg,
  star: starImg,
  swan: swanImg,
};
function formatTimeLeft(endDateStr?: string) : 
string {
  if(!endDateStr) return "Ongoing";
  const diffSec = Math.floor((new Date(endDateStr).getTime() - Date.now()) / 1000);
  if (diffSec <= 0) return "Ended";
  const hours = Math.floor(diffSec / 3600);
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    return `${days}d left`;
  }
  const mins = Math.floor((diffSec % 3600) /60);
  return `${hours}h ${mins}m left`;
}

export const ChallengeLobbyCard: React.FC<ChallengeLobbyCardProps> = ({
  challenge,
  onSelect,
  isJoining = false,
}) => {
  const normalizedWord = challenge.pictionaryWord.toLowerCase();
  const thumbnailImg = PROMPT_IMAGES[normalizedWord];
  const playerCount = challenge.participantsCount ?? challenge._count?.participants ?? 1;
  const playerText = challenge.maxParticipants ? `${playerCount}/${challenge.maxParticipants} players` :
  `${playerCount} ${playerCount === 1 ? "player" : "players"}`;
  const privacyText = challenge.privacy === "PUBLIC" ? "Public lobby" : challenge.privacy === "SOLO" ? "Solo challenge" : "Private lobby";

  return (
    <article className="challenge-lobby-card">
      <div className="challenge-lobby-card-header">
        <div className="challenge-lobby-card-badges">
          {/* Status Badge */}
          <span className={`challenge-status-badge status-${challenge.status.toLowerCase()}`}>
            {challenge.status === "ACTIVE" ? "Active" : challenge.status === "CANCELLED" ? "Cancelled" : "Completed"}
          </span>
        {/* Difficulty Badge */}
        <span className="challenge-lobby-card-badge">
          {challenge.difficulty ?? "EASY"}
        </span>
      </div>
      {/* Player count, Privacy and Timer */}
      <div className="challenge-lobby-card-meta">
        <span className="challenge-lobby-card-details">
          {playerText} · {privacyText}
        </span>
        <span className="challenge-lobby-card-timer">
          ⏱️{formatTimeLeft(challenge.endDate)}  
        </span>
      </div>
      </div>

      {thumbnailImg && (
        <div className="challenge-lobby-card-shape-preview">
          <img
            src={thumbnailImg}
            alt={`${challenge.pictionaryWord} route preview`}
            className="challenge-lobby-card-thumbnail-image"
          />
        </div>
      )}

      <div className="challenge-lobby-card-body">
      {challenge.lobbyName && (
        <h3 className="challenge-lobby-card-title">{challenge.lobbyName}</h3>
      )}
      <p className="challenge-lobby-card-prompt-text">
        Prompt: <strong>"{challenge.pictionaryWord}"</strong>
      </p>
    </div>
    {/* No styles yet; hook for footer layout if more actions are added */}
    <div className="challenge-lobby-card-footer">
      <Button
        variant="primary"
        disabled={challenge.status === "CANCELLED" || isJoining}
        onClick={() => onSelect?.(challenge)}
      >
        {challenge.status === "CANCELLED"
          ? "Cancelled"
          : challenge.status === "COMPLETED"
            ? "View Results"
            : isJoining
              ? "Joining..."
              : "View Lobby"}
      </Button>
    
      </div>
    </article>
  );
};
