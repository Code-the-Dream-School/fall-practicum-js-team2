import { GlobeIcon, LockIcon } from "@phosphor-icons/react";
import { JoinChallengeCard } from "../components/challenges/JoinChallengeCard";
import { BackLink } from "../components/common/BackLink";
import { BottomNav } from "../components/common/BottomNav";
import { PageHeader } from "../components/common/PageHeader";
import pointMapUrl from "../assets/point-map.lottie?url";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import "./JoinChallenge.css";

export function JoinChallengePage() {
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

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
      <div className="join-challenge-page-lower-illustration">
        <div className="join-challenge-page-canvas" aria-hidden="true">
          <DotLottieReact
            src={pointMapUrl}
            loop={!prefersReducedMotion}
            autoplay={!prefersReducedMotion}
          />
        </div>
        <p className="join-challenge-page-canvas-tagline">
          Get moving. Draw routes. Compete with friends!
        </p>
      </div>
      <BottomNav />
    </div>
  );
}
