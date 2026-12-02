import React, {useState, useEffect} from "react";
import {useNavigate, useParams, useLocation} from "react-router-dom";
import "./YourActivity.css";
import {BackLink} from "../components/common/BackLink";
import {PageHeader} from "../components/common/PageHeader";
import {Button} from "../components/common/Button";
import {BottomNav} from "../components/common/BottomNav";
import { fetchDrawings } from "../api/games/drawings";
import { LiveWalkMap } from "../components/Map/LiveWalkMap";
import { getUserIdFromToken } from "../lib/auth";
import { loadLiveSession } from "../utils/liveSession";
import { recordedPolyline, type SavedActivity } from "../utils/liveRoute";
import featuredHeartRoute from "../assets/featured-heart-route.png";
import "./LiveChallenge.css";

export const YourActivityPage: React.FC = () => {
    const {id} = useParams<{ id: string }>();
    const navigate = useNavigate();
    const location = useLocation();


const state = location.state as (SavedActivity & { routeImage?: string }) | undefined;

const passedImage = state?.routeImage;
const savedPath = recordedPolyline(state?.recordedPath);

// user greeting
const [userName, setUserName] = useState<string>("friend");
const [drawingPath, setDrawingPath] = useState<typeof savedPath>([]);

// Route Image state
const [routeImage] = useState<string>(passedImage || featuredHeartRoute);
const routePath = savedPath.length >= 2 ? savedPath : drawingPath;

// Route Stats
const [distance] = useState<string>(state?.distance || "3.2 mi");
const [duration] = useState<string>(state?.duration || "42 min");

const [saveMessage, setSaveMessage] = useState<string | null>(null);

// Fetch logged in user
useEffect(() => {
    const token = localStorage.getItem("vango_token");
    if (!token) return;

    const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8080";
    fetch(`${API_BASE}/api/auth/me`, { headers: {
        Authorization: `Bearer ${token}`,
    },
})
.then ((res) => (res.ok ? res.json() : null))
.then ((data) => {
    if(data?.user?.name) {
        setUserName(data.user.name);
    }
})
.catch((err) => {
    console.warn("Could not load user profile:", err);
});

if (!id || savedPath.length >= 2) return;

void fetchDrawings(id)
    .then((drawings) => {
        const viewerId = getUserIdFromToken();
        const mine =
            drawings.find((drawing) => drawing.participant?.user?.id === viewerId) ??
            drawings[0];
        const line = recordedPolyline(mine?.coordinates);
        if (line.length >= 2) setDrawingPath(line);
    })
    .catch(() => undefined);

}, [id, savedPath.length]);

// Submit for vote
const handleSubmitForVote = async () => {   
    console.log(`Submitting drawing for challenge #${id ?? '1'}...`);

    //Backend fetch skeleton:

    /*  const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8080";
        const token = localStorage.getItem("vango_token");
        try { const response = await fetch (`${API_BASE}/api/games/${id ?? '1'}/submit`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
            coordinates: [
                {lat: 35.7796, lng: -78.6382},
                {lat: 35.7801, lng: -78.6390}
                ]
        })
    //Note: will change coordinates with ({coordinates : userRunCoordinates})
    
    });
    const result = await response.json();
    console.log("Submission response:", result);
} catch (error){
    console.error("Error submitting drawing:", error);
}
*/
    navigate(`/challenges/${id ?? "1"}/vote`);
};

// Preview your Entry goes to seperate screen
const handlePreview = () => {
    navigate(`/challenges/${id ?? "1"}/preview`, {
        state: {
            routeImage,
            distance,
            duration,
            from: `/challenges/${id ?? "1"}/activity`,
        },
    });
};

// Keep Private displays confirmation banner and navigates /home
const handleKeepPrivate = () => {
setSaveMessage("✓ Route image was saved privately to your profile");


    // Backend Skeleton to save route image to user profile
    /* const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8080";
    const token = localStorage.getItem("vango_token");
    try {
    await fetch (`${API_BASE}/api/users/activities`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
            distance,
            duration,
            imageUrl: routeImage,
            isPrivate: true,
        }),
    });
    } catch (err) {
    console.error("Error saving private route:", err);
    }
    */

    // Smoothly transitions to Home after 3 sec 
    setTimeout(() => {
        navigate("/home");
    }, 3000);
    
};

return (
    <div className="activity-page">
        {/* image save success banner */}
        {saveMessage && (<div className="activity-save-banner" role="status">{saveMessage}</div>)}

        {/* BackLink to plan your route */}
        <BackLink pathDestination="/plan-route" pathName="Plan route" />

        <div className="activity-header">
            <PageHeader title={`Nice work, ${userName}!`} 
            subtitle="Your route is ready to submit." />
        </div>
        {/* Route Image */}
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
                <Button className="btn-preview-entry" onClick={() => navigate(`/challenges/${id}/in-game`)}>
                    Resume walk
                </Button>
            ) : null}
            <Button className="btn-preview-entry" onClick={handlePreview}>Preview your entry</Button>
            <Button className="btn-keep-private" onClick={handleKeepPrivate}>Keep private</Button>
            <Button variant="primary" className="btn-submit-vote" onClick={handleSubmitForVote}>Submit challenge for vote</Button>
        </section>

        <BottomNav />
    </div>
);
};

