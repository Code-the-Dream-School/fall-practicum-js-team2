import React, {useState, useEffect} from "react";
import "./Profile.css";
import { PageHeader } from "../components/common/PageHeader";
import { BottomNav } from "../components/common/BottomNav";
import featuredHeartRoute from "../assets/featured-heart-route.png";
import starRoute from "../assets/Star.jpg";
import swanRoute from "../assets/swan.jpg";
import heartRoute from "../assets/heart.jpg";

interface ProfileRouteItem {
    id: number;
    promptName: string;
    imageUrl: string;
    visibility: "PUBLIC" | "PRIVATE";
}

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
    const[routesCompleted] = useState<number>(12);
    const[totalDistance] = useState<string>("42.8 mi");
    const [userRoutes] = useState<ProfileRouteItem[]>(MOCK_ROUTES);
    const [awards] = useState<UserAwards>({
        firstPlace: 3,
        secondPlace: 5,
        thirdPlace: 2,
    });

    // Fetch logged-in user's name and email from backend
    useEffect(() => {
        const token = localStorage.getItem("vango_token");
        if (!token) return;
        
        const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8080";
        fetch(`${API_BASE}/api/auth/me`, {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        })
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
        /* async function fetchProfileStats() {
            try {
                const response = await fetch (`${API_BASE}/api/users/profile`, {
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                });
                const result = await response.json();
                if (result.success && result.data) {
                    setRoutesCompleted(result.data.routesCompleted);
                    setTotalDistance(`${result.data.totalDistance} mi`);

                    setUserRoutes(result.data.routes);
                    setAwards(result.data.awards);
                }
            } catch (error) {
                console.error("Error fetching profile stats:", error);
            }
        }
        fetchProfileStats();
        */
    }, []);

    const initials = getInitials(userName);

    return(
        <div className="profile-page">
            {/* Page Title */}
            <div className="profile-header">
                <PageHeader title="Profile"/>
            </div>

            {/* User Avatar and Info */}
            <section className="profile-user-info" aria-label="UserInformation">
                <div className="profile-avatar" aria-hidden="true">
                    {initials}
                </div>
                <div className="profile-user-details">
                    <h2 className="profile-user-name">{userName}</h2>
                    ,<p className="profile-user-email">{userEmail}</p>
                </div>
            </section>
            {/* Divider */}
            <hr className="profile-divider"/>

            {/* Stat Containers */}
            <section className="profiel-stats-grid" aria-label="Profile Statistics">
                <div className="profile-stat-card">
                    <span className="stat-label">Routes Completed</span>
                    <span className="stat-value">{routesCompleted}</span>
                </div>
                <div className="profile-stat-card">
                    <span className="stat-label">Total Distance</span>
                    <span className="stat-value">{totalDistance}</span>
                </div>
            </section>

            {/* Route Image Gallery */}
            <section className="profile-section" aria-label="Route Gallery">
                <h2 className="profile-section-title">Your Routes</h2>
                <div className="profile-routes-grid">
                    {userRoutes.map((route) => (
                        <article key={route.id}
                        className="profile-rouet-card">
                            <div className="profile-route-image-container">
                                <img src={route.imageUrl} alt={`${route.promptName} GPS route`}
                                className="profile-route-image"/>
                            </div>
                            <div className="profile-route-footer">
                                <span className="profile-route-prompt">{route.promptName}</span>
                                <span className={`profile-route-badge ${route.visibility === "PUBLIC" ? "badge-public"
                                : "badge-private"}`}> {route.visibility === "PUBLIC" ? "Public" : "Private"}</span>
                            </div>
                        </article>
                    ))}
                </div>
            </section>

            {/* Award Gallery (Gold, Silver, Copper Coins) */}
            <section className="profile-section" aria-label="Awards">
                <h2 className="profile-section-title">Awards</h2>
                <div className="profile-awards-grid">
                    <div className="profile-award-card">
                        <div className="award-coin coin-gold" aria-hidden="true">1st</div>
                        <span className="award-count">{awards.firstPlace}</span>
                        <span className="award-lavel">1st Place</span>
                    </div>
                    <div className="profile-award-card">
                        <div className="award-coin coin-silver" aria-hidden="true">2nd</div>
                        <span className="award-count">{awards.secondPlace}</span>
                        <span className="award-label">2nd Place</span>
                    </div>
                    <div className="profile-award-card">
                        <div className="award-coin coin-copper" aria-hidden="true">3rd</div>
                        <span className="award-count">{awards.thirdPlace}</span>
                        <span className="award-label">3rd Place</span>
                    </div>

                </div>
            </section>
            
            <BottomNav />
        </div>
    );

};