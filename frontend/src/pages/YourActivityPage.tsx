import React, {useState, useEffect} from "react";
import {useNavigate, useParams, useLocation} from "react-router-dom";
import "./YourActivity.css";
import {BackLink} from "../components/common/BackLink";
import {PageHeader} from "../components/common/PageHeader";
import {Button} from "../components/common/Button";
import {BottomNav} from "../components/common/BottomNav";
import { fetchDrawings } from "../api/games/drawings";
import { LiveWalkMap } from "../components/Map/LiveWalkMap";
import { loadLiveSession } from "../utils/liveSession";
import { recordedPolyline, type SavedActivity } from "../utils/liveRoute";
import featuredHeartRoute from "../assets/featured-heart-route.png";

import "./LiveChallenge.css";
import { apiFetch } from "../api/client";
import {
    getAuthToken,
    getUserIdFromToken,
} from "../lib/auth";
import { getFirstName } from "../utils/getFirstName";
import { parseGameId } from "../utils/parseGameId";
import { ChallengeNotFound } from "../components/common/ChallengeNotFound";

interface RoutePoint {
    lat: number;
    lng: number;
}

const FALLBACK_COORDINATES: RoutePoint[] = [
    { lat: 35.7796, lng: -78.6382 },
    { lat: 35.7801, lng: -78.639 },
];

function parseDistanceMiles(distanceStr: string): number {
    const numeric = parseFloat(distanceStr);
    return Number.isFinite(numeric) && numeric >= 0 ? numeric : 0;
}


export const YourActivityPage: React.FC = () => {
    const {id} = useParams<{ id: string }>();
    const gameId = parseGameId(id);
    const navigate = useNavigate();
    const location = useLocation();


    const state = location.state as
    | (SavedActivity & { routeImage?: string; coordinates?: RoutePoint[] })
    | undefined;

    const passedImage = state?.routeImage;
    const savedPath = recordedPolyline(state?.recordedPath ?? state?.coordinates);

  // user greeting
    const [userName, setUserName] = useState<string>("friend");
    const [drawingPath, setDrawingPath] = useState<typeof savedPath>([]);

  // Route Image / Live Map state
    const [routeImage] = useState<string>(passedImage || featuredHeartRoute);
    const routePath = savedPath.length >= 2 ? savedPath : drawingPath;
    const routeCoordinates: RoutePoint[] = routePath.map(([lat, lng]) => ({
    lat,
    lng,
    }));
// Route Stats
const [distance, setDistance] = useState<string>(state?.distance || "3.2 mi");
const [duration] = useState<string>(state?.duration || "42 min");

const[promptName, setPromptName] = useState<string>(state?.prompt || "Private Route");
const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
const [isSavingPrivate, setIsSavingPrivate] = useState<boolean>(false);
const [errorMessage, setErrorMessage] = useState<string | null>(null);
const [saveMessage, setSaveMessage] = useState<string | null>(null);
const [participantCount, setParticipantCount] = useState<number | null>(null)

// Fetch logged in user
useEffect(() => {
    const token = getAuthToken();
    if (!token) return;
    if (!gameId) {
      return;
    }

    const currentUserId = getUserIdFromToken();

// 1. Load signed-in user's name
    apiFetch("/api/auth/me")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
        if (data?.user?.name) {
            setUserName(data.user.name);
        }
        })
        .catch((err) => {
        console.warn("Could not load user profile:", err);
        });

    // 2. Load challenge prompt word
    apiFetch(`/api/games/${gameId}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((result) => {
        if (result?.data?.pictionaryWord) {
            setPromptName(result.data.pictionaryWord);
        }
        setParticipantCount(result?.data?.currentParticipants ?? null)
        })
        .catch((err) => {
        console.warn("Could not load challenge prompt:", err);
        });

    // 3. Load user's existing submitted drawing if no live path was passed
    if (!gameId || !id || savedPath.length >= 2) return;

    void fetchDrawings(id)
        .then((drawings) => {
        const mine =
            drawings.find((drawing) => drawing.participant?.user?.id === currentUserId) ??
            drawings[0];
        const line = recordedPolyline(mine?.coordinates);
        if (line.length >= 2) setDrawingPath(line);

        const savedDistance = (mine as { distance?: number } | undefined)?.distance;
        if (typeof savedDistance === "number" && savedDistance > 0) {
            setDistance(`${savedDistance.toFixed(1)} mi`);
        }
        })
        .catch(() => undefined);
    }, [gameId, id, savedPath.length]);

// Submit for vote
const handleSubmitForVote = async () => {   
    setErrorMessage(null);
    const token = getAuthToken();

    // Offline preview fallback when not logged in
    if (!token) {
        navigate(`/challenges/${gameId}/vote`);
        return;
    }

    setIsSubmitting(true);
    try {
        const payloadCoords =
        routeCoordinates.length >= 2 ? routeCoordinates : FALLBACK_COORDINATES;

        const response = await apiFetch(`/api/games/${gameId}/submit`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
          },
        body: JSON.stringify({
            coordinates: payloadCoords,
            distance: parseDistanceMiles(distance),
        }),
        });

        const result = await response.json().catch(() => ({}));

        if (
          response.ok ||
          result?.message ===
            "You have already submitted a drawing for this round"
        ) {
          const nextPath =
            participantCount === 1
              ? `/challenges/${gameId}/leaderboard`
              : `/challenges/${gameId}/vote`;
          navigate(nextPath);
          return;
        }

        setErrorMessage(result?.message || result?.error || "Could not submit your route.");
        } catch (error) {
        console.error("Error submitting drawing:", error);
        setErrorMessage("Could not connect to the server to submit your route.");
        } finally {
        setIsSubmitting(false);
        }
        };
// Preview your Entry goes to seperate screen
const handlePreview = () => {
    navigate(`/challenges/${gameId}/preview`, {
        state: {
            routeImage,
            coordinates: routeCoordinates,
            distance,
            duration,
            from: `/challenges/${gameId}/activity`,
        },
    });
};

// Keep Private displays confirmation banner and navigates /home
const handleKeepPrivate = async () => {
    setErrorMessage(null);
    const token = getAuthToken();

    if (!token) {
        setSaveMessage("✓ Route image was saved privately to your profile");
        setTimeout(() => navigate("/home"), 2500);
        return;
    }
    setIsSavingPrivate(true);
    try {
        const payloadCoords =
        routeCoordinates.length >= 2 ? routeCoordinates : FALLBACK_COORDINATES;

        const response = await apiFetch("/api/games/private-activity", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
          },
        body: JSON.stringify({
            coordinates: payloadCoords,
            distance: parseDistanceMiles(distance),
            promptName,
        }),
        });

        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
        setErrorMessage(result?.message || result?.error || "Could not save private route.");
        return;
        }

        setSaveMessage("✓ Route was saved privately to your profile");
        setTimeout(() => navigate("/home"), 2500);
    } catch (err) {
        console.error("Error saving private route:", err);
        setErrorMessage("Could not connect to the server to save your route.");
    } finally {
        setIsSavingPrivate(false);
    }
    };

    if (!gameId) {
      return <ChallengeNotFound />;
    }

return (
    <div className="activity-page">
        {/* image save success banner */}
        {saveMessage && (<div className="activity-save-banner" role="status">{saveMessage}</div>)}

        {/* Error message */}
        {errorMessage && ( <div className="activity-error-banner" role="alert">{errorMessage}</div>)}

        {/* BackLink to plan your route */}
        <BackLink pathDestination={`/challenges/${gameId}/plan-route`} pathName="Plan route" />

        <div className="activity-header">
            <PageHeader title={`Nice work, ${getFirstName(userName)}!`} 
            subtitle="Your route is ready to submit." />
        </div>

        {/* Route Visual: Live Recorded Map -> Sample Fallback */}
        <div className="activity-image-container">
            {routePath.length >= 2 ? (
                <LiveWalkMap paused plannedRoute={state?.plannedStrokes ?? []} initialPath={routePath} />
            ) : (
                <img src={routeImage} alt="Completed GPS route" className="activity-route-image" />
            )}
        </div>

        {/* Route Stats */}
        <section className="activity-stats-grid" aria-label="Route Statistics">
            <div className="activity-stat-card">
                <span className="stat-label">Distance: </span>
                <span className="stat-value">{distance}</span>
            </div>
            <div className="activity-stat-card">
                <span className="stat-label">Time Taken: </span>
                <span className="stat-value">{duration}</span>
            </div>
        </section>

        {/* Action Buttons */}
        <section className="activity-actions" aria-label="Activity Actions">
            {id && loadLiveSession(id) ? (
                <Button variant="secondary" className="btn-preview-entry" onClick={() => navigate(`/challenges/${id}/in-game`)}>
                    Resume walk
                </Button>
            ) : null}
            <Button variant="secondary" className="btn-preview-entry" onClick={handlePreview}>Preview your entry</Button>
            <Button variant="secondary" className="btn-keep-private" onClick={handleKeepPrivate} disabled={isSavingPrivate || isSubmitting}>
                {isSavingPrivate ? "Saving..." : "Keep private"}</Button>
            <Button variant="primary" className="btn-submit-vote" onClick={handleSubmitForVote} disabled={isSubmitting || isSavingPrivate}>
                {isSubmitting ? "Submitting..." : "Submit challenge"}</Button>
        </section>

        <BottomNav />
    </div>
);
};

