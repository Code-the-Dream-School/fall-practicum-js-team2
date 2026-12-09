import React, { useState, useEffect } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import "./RoutePreview.css";
import { BackLink } from "../components/common/BackLink";
import { PageHeader } from "../components/common/PageHeader";
import { Button } from "../components/common/Button";
import { BottomNav } from "../components/common/BottomNav";
import featuredHeartRoute from "../assets/featured-heart-route.png";
import { apiFetch } from "../api/client";
import { getAuthToken, getUserIdFromToken } from "../lib/auth"; 
import { getFirstName } from "../utils/getFirstName";
import { parseGameId } from "../utils/parseGameId";
import { ChallengeNotFound } from "../components/common/ChallengeNotFound";

interface RoutePoint {
    lat: number;
    lng: number;
}

interface BackendDrawingItem {
    id: number;
    coordinates?: RoutePoint[];
    participant?: {
    user?: {
        id: number;
        name: string;
    };
    };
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
    const pad = 24;
    const width = 320 - pad * 2;
    const height = 220 - pad * 2;

    return coords
    .map((p) => {
        const x = pad + ((p.lng - minLng) / lngSpan) * width;
        const y = pad + ((maxLat - p.lat) / latSpan) * height;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

type LocationState = {
    routeImage?: string;
    coordinates?: RoutePoint[];
    distance?: string;
    duration?: string;
    prompt?: string;
};

export const RoutePreviewPage: React.FC = () => {
    const {id} = useParams<{ id: string }>();
    const gameId = parseGameId(id)
    const navigate = useNavigate();
    const location = useLocation();

    const state = (location.state as LocationState) || {};
    const routeImage = state.routeImage || featuredHeartRoute;
    const hasCustomImage = Boolean( state.routeImage && state.routeImage !== featuredHeartRoute);
    

    const [userName, setUserName] = useState<string> ("You");
    const [routeCoordinates, setRouteCoordinates] = useState<RoutePoint[]>(state.coordinates ?? []);
    

    //Fetch logged in user's name and existing drawing coordinates if refreshed directly
    useEffect(() => {
    const token = getAuthToken();
    if (!token) return;
    if (!gameId) { return; }


    const currentUserId = getUserIdFromToken();

    apiFetch("/api/auth/me")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
        if (data?.user?.name) {
            setUserName(data.user.name);
        }
        })
        .catch(() => {});

    apiFetch(`/api/games/${gameId}/drawings`)
        .then((res) => (res.ok ? res.json() : null))
        .then((result) => {
        if (result?.success && Array.isArray(result.data) && currentUserId) {
            const myDrawing = (result.data as BackendDrawingItem[]).find(
            (d) => d.participant?.user?.id === currentUserId
            );
        if (
            myDrawing &&
            Array.isArray(myDrawing.coordinates) &&
            myDrawing.coordinates.length >= 2
            ) {
            const savedCoords = myDrawing.coordinates;
            setRouteCoordinates((prev) =>
            prev.length >= 2 ? prev : savedCoords
            );
        }
        }
    })
    .catch(() => {});
    }, [gameId]);

    const handleReadyToSubmit = () => {
    navigate(`/challenges/${gameId}/activity`, { state });
    };

    const svgPoints = !hasCustomImage ? buildSvgPoints(routeCoordinates) : "";

    if (!gameId) {
      return <ChallengeNotFound />;
    }

    return (
        <div className="route-preview-page">
            <BackLink pathDestination={`/challenges/${gameId}/activity`}
            pathName="Your activity"/>

            <div className="route-preview-header">
                <PageHeader title="Preview your entry" subtitle="Here is how other participants will see your route in the voting gallery."/>
            </div>

            {/* Card Preview similar to VotingPage */}
            <section className="preview-card-section" aria-label="Route Voting Preview">
                <article className="preview-vote-card">
                    <div className="preview-image-container">
                        {svgPoints ? (<svg viewBox="0 0 320 220" className="preview-route-svg" role="img" aria-label="Route entry preview drawing">
                            <polyline points={svgPoints} fill="none" stroke="var(--color-accent)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>) : ( <img src={routeImage} alt="Route entry preview" className="preview-image" />
                        )}
                    </div>
                    <div className="preview-card-footer">
                        <div className="preview-participant-info">
                            <span className="preview-participant-name">{getFirstName(userName)}</span>
                            {/* <span className="preview-distance">{distance}</span> */}
                        </div>
                        <div className="preview-checkmark-circle" aria-hidden="true">
                            
                        </div>
                    </div>
                </article>
            </section>
            {/* Action button */}
            <section className="route-preview-actions">
                <Button variant="primary" className="btn-ready-to-submit" onClick={handleReadyToSubmit}>Ready to Submit</Button>
            </section>

            <BottomNav />

        </div>
    );
};