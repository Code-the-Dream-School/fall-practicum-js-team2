
import { BackLink } from "./BackLink";
import { BottomNav } from "./BottomNav";
import { ButtonLink } from "./ButtonLink";
import "./ChallengeNotFound.css";
import { PageHeader } from "./PageHeader";

export function ChallengeNotFound() {
  return (
    <div className="leaderboard-page">
      <BackLink pathDestination="/home" pathName="Home" />
      <PageHeader
        title="Challenge not found"
        subtitle="Check the link and try again."
      />
      <ButtonLink text="Back to home" variant="primary" path="/home" />
      <BottomNav />
    </div>
  );
}
