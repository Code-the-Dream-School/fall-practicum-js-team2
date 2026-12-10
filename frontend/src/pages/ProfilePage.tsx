import React, {useState, useEffect} from "react";
import "./Profile.css";
import { PageHeader } from "../components/common/PageHeader";
import { BottomNav } from "../components/common/BottomNav";
import { Button } from "../components/common/Button";
import featuredHeartRoute from "../assets/featured-heart-route.png";
import starRoute from "../assets/Star.jpg";
import swanRoute from "../assets/swan.jpg";
import heartRoute from "../assets/heart.jpg";
import { apiFetch } from "../api/client";
import { getAuthToken, TOKEN_KEY } from "../lib/auth";
import { SignOutButton } from "../components/auth/SignOutButton";

interface RoutePoint {
    lat: number;
    lng: number;
}

function buildSvgPoints(coords?: RoutePoint[]): string {
    if (!coords || coords.length < 2) return "";
    const lats = coords.map((p) => p.lat);
    const lngs = coords.map((p) => p.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const latSpan = maxLat - minLat || 0.001;
    const lngSpan = maxLng - minLng || 0.001;
    const pad = 16;
    const width = 200 - pad * 2;
    const height = 135 - pad * 2;

    return coords
    .map((p) => {
      const x = pad + ((p.lng - minLng) / lngSpan) * width;
      const y = pad + ((maxLat - p.lat) / latSpan) * height;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

interface ProfileRouteItem {
    id: number;
    promptName: string;
    imageUrl: string;
    visibility: "PUBLIC" | "PRIVATE";
    coordinates?: RoutePoint[];
}
interface BackendProfileRoute {
    id: number;
    promptName: string;
    imageUrl?: string;
    visibility: "PUBLIC" | "PRIVATE";
    coordinates?: RoutePoint[];
}
const PROMPT_IMAGES: Record<string, string> = {
    heart: featuredHeartRoute,
    star: starRoute,
    swan: swanRoute,
};

interface UserAwards {
    firstPlace: number;
    secondPlace: number;
    thirdPlace: number;
}

const MOCK_ROUTES: ProfileRouteItem[] = [
    {
        id: 1,
        promptName: "Heart",
        imageUrl: featuredHeartRoute,
        visibility: "PUBLIC",
    },
    {
        id: 2,
        promptName: "Star",
        imageUrl: starRoute,
        visibility: "PUBLIC",
    },
    {
        id: 3,
        promptName: "Swan",
        imageUrl: swanRoute,
        visibility: "PRIVATE",
    },
    {
        id: 4,
        promptName: "Morning Loop",
        imageUrl: heartRoute,
        visibility: "PRIVATE",
    },

];

function getInitials(fullName: string): string {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0][0].toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const ProfilePage: React.FC = () => {
    const [userName, setUserName] = useState<string>("Alex Rivera");
    const [userEmail, setUserEmail] = useState<string>("alex.rivera@vango.app");

    // Stats, routes, and awards (mock defaults)
    const [routesCompleted, setRoutesCompleted] = useState<number>(4);
    const [totalDistance, setTotalDistance] = useState<string>("42.8 mi");
    const [userRoutes, setUserRoutes] = useState<ProfileRouteItem[]>(MOCK_ROUTES);
    const [awards, setAwards] = useState<UserAwards>({
        firstPlace: 1,
        secondPlace: 3,
        thirdPlace: 0,
    });
    const [isEditing, setIsEditing] = useState<boolean>(false);
    const [draftEmail, setDraftEmail] = useState<string>("");
    const [isSaving, setIsSaving] = useState<boolean>(false);
    const [editError, setEditError] = useState<string | null>(null);
    const [saveMessage, setSaveMessage] = useState<string | null>(null);



    // Fetch logged-in user's name and email from backend
    useEffect(() => {
        const token = getAuthToken();
        if (!token) return;
        
        apiFetch("/api/auth/me")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
            if (data?.user?.name) {
                setUserName(data.user.name);
            }
            if (data?.user?.email) {
                setUserEmail(data.user.email);
            }
        })
        .catch((err) => {
            console.warn("Could not load user profile:", err);
        });
        // Backend Skeleton for user routes, stats, and awards: 
        async function fetchProfileStats() {
            try {
                const response = await apiFetch("/api/users/profile");

                if (!response.ok) return;

                const result = await response.json();
                if (result.success && result.data) {
                    setRoutesCompleted(result.data.routesCompleted ?? 0);
                    setTotalDistance(`${result.data.totalDistance ?? 0} mi`);

                    setAwards(
                        result.data.awards ?? {
                            firstPlace: 0,
                            secondPlace: 0,
                            thirdPlace: 0,
                        }
                    );
                    const mappedRoutes: ProfileRouteItem[] = (
                    result.data.routes ?? []).map((route: BackendProfileRoute) => ({
                        id: route.id,
                        promptName: route.promptName,
                        visibility: route.visibility,
                        imageUrl: route.imageUrl || PROMPT_IMAGES[route.promptName.toLowerCase()] ||
                        featuredHeartRoute,
                        coordinates: Array.isArray(route.coordinates) ? route.coordinates : undefined,
                    }));
                    setUserRoutes(mappedRoutes);
                }
            } catch (error) {
                console.error("Error fetching profile stats:", error);
            }
        }
        fetchProfileStats();
        
    }, []);

    const handleStartEdit = () => {
        setDraftEmail(userEmail);
        setEditError(null);
        setSaveMessage(null);
        setIsEditing(true);
    };
    const handleCancelEdit = () => {
        setEditError(null);
        setIsEditing(false);
    };
    const handleSaveEmail = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmedEmail = draftEmail.trim().toLowerCase();

        if (!trimmedEmail) {
            setEditError("Email is required.");
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            setEditError("Please enter a valid email address.");
            return;
        }
        setEditError(null);
        const token = getAuthToken();

        // If viewing offline without a login token, update local display state
        if (!token) {
            setUserEmail(trimmedEmail);
            setIsEditing(false);
            setSaveMessage("✓ Email updated");
            setTimeout(() => setSaveMessage(null), 3000);
            return;
        }

        setIsSaving(true);
        try { 
            const response = await apiFetch("/api/auth/me", {
                method: "PATCH",
                headers:  {
                "Content-Type": "application/json",
              },
                body: JSON.stringify({ email: trimmedEmail }),
            });
            const data = await response.json();
            if (!response.ok) {
                setEditError(data?.error || "Could not update email.");
                return;
            }
            if (data?.user?.email)
                setUserEmail(data.user.email);
            if(data?.token)
                localStorage.setItem(TOKEN_KEY, data.token);

            setIsEditing(false);
            setSaveMessage("✓ Email updated");
            setTimeout(() => setSaveMessage(null), 3000);
        }catch {
            setEditError("Network error. Please try again.");
        } finally {
            setIsSaving(false);
        }
    };

    const initials = getInitials(userName);

    return(
        <div className="profile-page">
            {/* Save Success Banner */}
            {saveMessage && (
                <div className="profile-save-banner" role="status">{saveMessage}</div>
            )}
            {/* Page Title */}
            <div className="profile-header">
                <PageHeader title="Profile"/>
                <SignOutButton />
            </div>

            {/* User Avatar and Info */}
            <section className="profile-user-info" aria-label="User Information">
                <div className="profile-avatar" aria-hidden="true">
                    {initials}
                </div>
                <div className="profile-user-details">
                    <h2 className="profile-user-name">{userName}</h2>
                    {isEditing ? (
                        <form className="profile-edit-form" onSubmit={handleSaveEmail}>
                            {editError && (
                                <p className="profile-edit-error" role="alert">{editError}</p>
                            )}
                            <label className="profile-edit-field">
                                <span>Email</span>
                                <input type="email" value={draftEmail} onChange={(e) => setDraftEmail(e.target.value)}
                                required/>
                            </label>
                            <div className="profile-edit-actions">
                                <Button type="submit" variant="primary" disabled={isSaving}>
                                    {isSaving ? "Saving..." : "Save"}
                                </Button>
                                <Button type="button" className="button profile-cancel-btn" onClick={handleCancelEdit} disabled={isSaving}>
                                    Cancel
                                </Button>
                            </div>
                        </form>
                    ) : (
                        <div className="profile-email-row">
                        <p className="profile-user-email">{userEmail}</p>
                        <button type="button" className="profile-edit-trigger" onClick={handleStartEdit} aria-label="Edit email">
                            Edit
                        </button>
                        </div>
                    )}
                </div>
            </section>
            {/* Divider */}
            <hr className="profile-divider"/>

            {/* Stat Containers */}
            <section className="profile-stats-section" aria-label="Your Activity">
                <h2 className="profile-section-title">Your Activity</h2>
                <div className="profile-stats-grid">
                <div className="profile-stat-card">
                    <span className="stat-label">Routes Completed</span>
                    <span className="stat-value">{routesCompleted}</span>
                </div>
                <div className="profile-stat-card">
                    <span className="stat-label">Total Distance</span>
                    <span className="stat-value">{totalDistance}</span>
                </div>
                </div>
            </section>

            {/* Route Image Gallery */}
            <section className="profile-section" aria-label="Route Gallery">
                <h2 className="profile-section-title">Your Routes</h2>
                {userRoutes.length === 0 ? (
                    <p className="profile-empty-routes">No routes completed yet. Join a challenge to draw your first route!</p>
                ) : (

                <div className="profile-routes-grid">
                    {userRoutes.map((route) => {
                        const svgPoints = buildSvgPoints(route.coordinates);
                        return (
                            <article key={route.id} className="profile-route-card">
                            <div className="profile-route-image-container">
                                {svgPoints ? (
                                        <svg
                                            viewBox="0 0 200 135"
                                            className="profile-route-svg"
                                            role="img"
                                            aria-label={`${route.promptName} GPS route`}
                                        >
                                            <polyline
                                                points={svgPoints}
                                                fill="none"
                                                stroke="var(--color-accent)"
                                                strokeWidth="5"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                        </svg>
                                    ) : (
                                <img src={route.imageUrl} alt={`${route.promptName} GPS route`}
                                className="profile-route-image"/> )}
                            </div>
                            <div className="profile-route-footer">
                                <span className="profile-route-prompt">{route.promptName}</span>
                                <span className={`profile-route-badge ${route.visibility === "PUBLIC" ? "badge-public"
                                : "badge-private"}`}> {route.visibility === "PUBLIC" ? "Public" : "Private"}</span>
                            </div>
                        </article>
                    );})}
                </div>
                )}
            </section>

            {/* Award Gallery (Gold, Silver, Copper Coins) */}
            <section className="profile-section" aria-label="Awards">
                <h2 className="profile-section-title">Awards</h2>
                <div className="profile-awards-grid">
                    <div className="profile-award-card">
                        <div className="award-coin coin-gold" aria-hidden="true">1st</div>
                        <span className="award-count">{awards.firstPlace}</span>
                        <span className="award-label">1st Place</span>
                    </div>
                    <div className="profile-award-card">
                        <div className="award-coin coin-silver" aria-hidden="true">2nd</div>
                        <span className="award-count">{awards.secondPlace}</span>
                        <span className="award-label">2nd Place</span>
                    </div>
                    <div className="profile-award-card">
                        <div className="award-coin coin-bronze" aria-hidden="true">3rd</div>
                        <span className="award-count">{awards.thirdPlace}</span>
                        <span className="award-label">3rd Place</span>
                    </div>

                </div>
            </section>
            
            <BottomNav />
        </div>
    );

};