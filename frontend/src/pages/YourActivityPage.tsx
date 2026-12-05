import React, {useState, useEffect} from "react";
import {useNavigate, useParams, useLocation} from "react-router-dom";
import "./YourActivity.css";
import {BackLink} from "../components/common/BackLink";
import {PageHeader} from "../components/common/PageHeader";
import {Button} from "../components/common/Button";
import {BottomNav} from "../components/common/BottomNav";
import featuredHeartRoute from "../assets/featured-heart-route.png";
import {apiUrl} from "../api/client";
import {authHeaders, getAuthToken, getUserIdFromToken, jsonAuthHeaders} from "../lib/auth";

interface RoutePoint {
    lat: number;
    lng: number;
}

interface BackendDrawingItem {
    id: number;
    distance?: number;
    coordinates?: RoutePoint[];
    participant?: {
    user?: {
        id: number;
        name: string;
    };
    };
}

const FALLBACK_COORDINATES: RoutePoint[] = [
    { lat: 35.7796, lng: -78.6382 },
    { lat: 35.7801, lng: -78.639 },
];

function parseDistanceMiles(distanceStr: string): number {
    const numeric = parseFloat(distanceStr);
    return Number.isFinite(numeric) && numeric >= 0 ? numeric : 0;
}

function buildSvgPoints(coords: RoutePoint[]): string {
    if (coords.length < 2) return "";
    const lats = coords.map((p) => p.lat);
    const lngs = coords.map((p) => p.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const latSpan = maxLat - minLat || 0.001;
    const lngSpan = maxLng - minLng || 0.001;
    const pad = 28;
    const width = 320 - pad * 2;
    const height = 280 - pad * 2;

    return coords
    .map((p) => {
        const x = pad + ((p.lng - minLng) / lngSpan) * width;
        const y = pad + ((maxLat - p.lat) / latSpan) * height;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
    .join(" ");
}

export const YourActivityPage: React.FC = () => {
    const {id} = useParams<{ id: string }>();
    const gameId = id ?? "1";
    const navigate = useNavigate();
    const location = useLocation();


const state = location.state as | {
    routeImage?: string;
    distance?: string;
    duration?: string;
    prompt?: string;
    coordinates?: RoutePoint[];
    strokes?: RoutePoint [][];
} | undefined;

const passedImage = state?.routeImage;
const initialCoords: RoutePoint[] = state?.coordinates && state.coordinates.length >= 2
? state.coordinates : state?.strokes ? state.strokes.flat() : [];

// user greeting
const [userName, setUserName] = useState<string>("friend");

// Route Image state
const [routeImage] = useState<string>(passedImage || featuredHeartRoute); 
const [routeCoordinates, setRouteCoordinates] = useState<RoutePoint []>(initialCoords);

// Route Stats
const [distance, setDistance] = useState<string>(state?.distance || "3.2 mi");
const [duration] = useState<string>(state?.duration || "42 min");

const[promptName, setPromptName] = useState<string>(state?.prompt || "Private Route");
const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
const [isSavingPrivate, setIsSavingPrivate] = useState<boolean>(false);
const [errorMessage, setErrorMessage] = useState<string | null>(null);
const [saveMessage, setSaveMessage] = useState<string | null>(null);

// Fetch logged in user
useEffect(() => {
    const token = getAuthToken();
    if (!token) return;

    const currentUserId = getUserIdFromToken();

    // 1. Load signed-in user's name
    fetch(apiUrl("/api/auth/me"), { headers: authHeaders() })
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
    fetch(apiUrl(`/api/games/${gameId}`), { headers: authHeaders() })
        .then((res) => (res.ok ? res.json() : null))
        .then((result) => {
        if (result?.data?.pictionaryWord) {
            setPromptName(result.data.pictionaryWord);
        }
        })
        .catch((err) => {
        console.warn("Could not load challenge prompt:", err);
        });

// Backend Load user's existing submitted drawing for this challenge
    async function fetchDrawing(){
    try {
        const response = await fetch (apiUrl(`/api/games/${gameId}/drawings`),
        { headers: authHeaders()}
        );
        if (!response.ok) return;

        const result = await response.json();
        if (result.success && Array.isArray(result.data) && currentUserId) {
            const myDrawing = (result.data as BackendDrawingItem[]).find(
            (d) => d.participant?.user?.id === currentUserId
            );
        if (myDrawing) {
            if (
            Array.isArray(myDrawing.coordinates) &&
            myDrawing.coordinates.length >= 2 
            ) {
            const savedCoords = myDrawing.coordinates;
            setRouteCoordinates((prev) => prev.length >= 2 ? prev : savedCoords );
            }
            if (typeof myDrawing.distance === "number" && myDrawing.distance > 0) {
            setDistance(`${myDrawing.distance.toFixed(1)} mi`);
            }
        }
        }
    } catch (error) {
        console.error("Error fetching drawing:", error);
    }
    }
    fetchDrawing();

}, [gameId]);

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

        const response = await fetch(apiUrl(`/api/games/${gameId}/submit`), {
        method: "POST",
        headers: jsonAuthHeaders(),
        body: JSON.stringify({
            coordinates: payloadCoords,
            distance: parseDistanceMiles(distance),
        }),
        });

        const result = await response.json().catch(() => ({}));

        if (
        response.ok ||
        result?.message === "You have already submitted a drawing for this round"
        ) {
        navigate(`/challenges/${gameId}/vote`);
        return;
        }

        setErrorMessage(result?.message || "Could not submit your route.");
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

        const response = await fetch(apiUrl("/api/games/private-activity"), {
        method: "POST",
        headers: jsonAuthHeaders(),
        body: JSON.stringify({
            coordinates: payloadCoords,
            distance: parseDistanceMiles(distance),
            promptName,
        }),
        });

        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
        setErrorMessage(result?.message || "Could not save private route.");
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

    const svgPoints = !passedImage ? buildSvgPoints(routeCoordinates) : "";

return (
    <div className="activity-page">
        {/* image save success banner */}
        {saveMessage && (<div className="activity-save-banner" role="status">{saveMessage}</div>)}

        {/* Error message */}
        {errorMessage && ( <div className="activity-error-banner" role="alert">{errorMessage}</div>)}

        {/* BackLink to plan your route */}
        <BackLink pathDestination={`/challenges/${gameId}/plan-route`} pathName="Plan route" />

        <div className="activity-header">
            <PageHeader title={`Nice work, ${userName}!`} 
            subtitle="Your route is ready to submit." />
        </div>

        {/* Route Visual: Passed Image -> Live GPS SVG -> Sample Fallback */}
        <div className="activity-image-container">{svgPoints ? (
            <svg
            viewBox="0 0 320 280"
            className="activity-route-svg"
            role="img"
            aria-label="Completed GPS route drawing"
            >
            <polyline 
                points={svgPoints}
                fill="none"
                stroke="var(--color-accent)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            </svg>
        ) : (
            <img src={routeImage} alt="Completed GPS route" className="activity-route-image"/>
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
            <Button className="btn-preview-entry" onClick={handlePreview}>Preview your entry</Button>
            <Button className="btn-keep-private" onClick={handleKeepPrivate} disabled={isSavingPrivate || isSubmitting}>
                {isSavingPrivate ? "Saving..." : "Keep private"}</Button>
            <Button variant="primary" className="btn-submit-vote" onClick={handleSubmitForVote} disabled={isSubmitting || isSavingPrivate}>
                {isSubmitting ? "Submitting..." : "Submit challenge for vote"}</Button>
        </section>

        <BottomNav />
    </div>
);
};

