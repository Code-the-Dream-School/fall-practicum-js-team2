import { GlobeIcon, LockIcon } from "@phosphor-icons/react";
import { JoinChallengeCard } from "../components/challenges/JoinChallengeCard";
import { BackLink } from "../components/common/BackLink";
import { BottomNav } from "../components/common/BottomNav";
import { PageHeader } from "../components/common/PageHeader";
import "./JoinChallenge.css";

export function JoinChallengePage() {
  return (
    <div className="join-challenge-page">
      <BackLink pathDestination="/home" pathName="Home" />
      <PageHeader
        title="Join a Challenge"
        subtitle="How would you like to join?"
      />
      <JoinChallengeCard
        title="Join a Private Challenge"
        subtitle="Enter an invite code to join a friend's challenge."
        path="/challenges/join/private"
        icon={LockIcon}
      />
      <JoinChallengeCard
        title="Join a Public Challenge"
        subtitle="Browse public challenges and find one to join."
        path="/challenges"
        icon={GlobeIcon}
      />
      <BottomNav />
    </div>
  );
}
