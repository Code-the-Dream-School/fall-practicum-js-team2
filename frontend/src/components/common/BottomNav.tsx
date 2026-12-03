import { NavLink, useLocation } from "react-router-dom";
import "./BottomNav.css";
import { HouseIcon, TrophyIcon, UserIcon } from "@phosphor-icons/react";

function isInSection(pathname: string, section: string) {
  return pathname.startsWith(`/${section}/`) || pathname === `/${section}`;
}

export function BottomNav() {
  const location = useLocation();

  return (
    <nav aria-label="Main navigation" className="bottom-nav">
      <NavLink to="/home">
        <HouseIcon size={28} />
        Home
      </NavLink>
      <NavLink
        to="/challenges/join"
        className={() =>
          isInSection(location.pathname, "challenges") ? "active" : ""
        }
      >
        <TrophyIcon size={28} />
        Challenges
      </NavLink>
      <NavLink to="/profile">
        <UserIcon size={28} />
        Profile
      </NavLink>
    </nav>
  );
}
