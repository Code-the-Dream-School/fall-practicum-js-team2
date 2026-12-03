import "./JoinChallengeCard.css";
import { CaretRightIcon, type Icon } from "@phosphor-icons/react";
import { Link } from "react-router-dom";

type JoinChallengeProps = {
  icon: Icon;
  title: string;
  subtitle: string;
  path: string;
};

export function JoinChallengeCard({
  icon: CardIcon,
  title,
  subtitle,
  path,
}: JoinChallengeProps) {
  return (
    <Link to={path} className="join-challenge-card">
      <div className="join-challenge-card-icon">
        <CardIcon size={45} aria-hidden="true" />
      </div>
      <div className="join-challenge-card-body">
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      <div className="join-challenge-card-caret">
        <CaretRightIcon size={36} aria-hidden="true" />
      </div>
    </Link>
  );
}
