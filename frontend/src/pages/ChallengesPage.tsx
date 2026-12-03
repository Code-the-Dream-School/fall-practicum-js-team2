import React, {useState, useEffect } from 'react';
import {useNavigate} from 'react-router-dom';
import './Challenges.css';
import {ChallengeLobbyCard, type Challenge } from '../components/challenges/ChallengeLobbyCard';
import {BottomNav} from '../components/common/BottomNav';
import {BackLink} from '../components/common/BackLink';
import { Button } from '../components/common/Button';
import { PageHeader } from '../components/common/PageHeader';

const MOCK_CHALLENGES: Challenge[] = [
    {
    id: 1,
    pictionaryWord: 'Heart',
    status: 'ACTIVE',
    privacy: 'PRIVATE',
    difficulty: 'EASY',
    participantsCount: 5,
    endDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), //2 days left
    },
    {
    id: 2,
    pictionaryWord: 'Star',
    status: 'ACTIVE',
    privacy: 'PUBLIC',
    difficulty: 'MEDIUM',
    participantsCount: 5,
    endDate: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(), // 6 hours left
    },
    {
    id: 3,
    pictionaryWord: 'Swan',
    status: 'CANCELLED',
    privacy: 'PRIVATE',
    difficulty: 'HARD',
    participantsCount: 4,
    endDate: new Date(Date.now() - 1000).toISOString(), //Ended
    },
];

export const ChallengesPage: React.FC = () => {
    const navigate = useNavigate();
    const [challenges, setChallenges] =
    useState<Challenge[]>(MOCK_CHALLENGES);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [joiningId, setJoiningId] = useState<number | string | null>(null);

    useEffect(() => {
        const API_Base = import.meta.env.VITE_API_URL ?? "http://localhost:8080";
        const token = localStorage.getItem("vango_token");
        const headers: HeadersInit = token ? {Authorization: `Bearer ${token}`} : {};
        // This will attempt to fetch from backend API
        fetch(`${API_Base}/api/games`, {headers})
        .then((res) => {
            if (!res.ok) throw new Error('Failed to load challenges.');
            return res.json();
        })
        // Extract array from result.data
        .then((result) => {
        if (result.success && Array.isArray(result.data)) {
            setChallenges(result.data);}
            else if (Array.isArray(result)) {
                setChallenges(result); }
                else { 
                    throw new Error('Unexpected response format');}
                    setError(null);
        })
        .catch((err) => {
            console.error(err);
            setError('Could not connect to the server. Showing offline mock challenges');
            setChallenges(MOCK_CHALLENGES);
        })
        .finally(() => {
            setIsLoading(false);
        });
    }, []);

    const handleSelectChallenge = async (challenge: Challenge) => {
        if (challenge.status === "COMPLETED") {
            
            navigate(`/challenges/${challenge.id}/leaderboard`);
            return;
        }
        const token = localStorage.getItem("vango_token");

        // if viewing offline/mock challenges without a token, navigate directly
        if(!token || error) {
            navigate(`/plan-route`, {
                state: { challengeId: challenge.id}
            });
            return;
        }
        const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8080";
        setJoiningId(challenge.id);
        setError(null);

        try {
            const response = await fetch(`${API_BASE}/api/games/join`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ gameId: Number(challenge.id) }),
            });

            const result = await response.json();

            // Navigate if joined OR if already a member of this lobby
            if (
                response.ok ||
                result?.message === "You are already in this game lobby"
            ) {
                navigate('/plan-route', { state: { challengeId: challenge.id } });
                return;
            }

            setError(result?.message || "Could not join this challenge lobby.");
        } catch (err) {
            console.error("Error joining challenge:", err);
            setError("Could not connect to the server to join this lobby.");
        } finally {
            setJoiningId(null);
        }
    };
    

return (
    <div className="challenges-page">
        <BackLink pathDestination='/challenges/join' pathName='Join a Challenge'/>
        <PageHeader title="Challenges" subtitle="Pick a lobby and start drawing your route."/>

        {/* {challenge cards feed} */}
        <section className="challenges-feed">
            {isLoading && <p>Loading challenges...</p>}
            {error && <p className="error-banner">{error}</p>}

            {/* Empty State */}
            {!isLoading && challenges.length === 0 && (
                <div className="no-challenges">
                    <p>No active challenges at the moment.</p>
                    <Button variant="primary" onClick={() => navigate('/home')}>
                        Browse or Create a Challenge
                    </Button>
                </div>
            )}
            {/* Pass onSelect to challenge card */}
            {!isLoading && challenges.map((challenge) => (
                <ChallengeLobbyCard key={challenge.id} challenge={challenge} onSelect={handleSelectChallenge}
                isJoining={joiningId === challenge.id}/>
            ))}
            
        </section>

        <BottomNav/> 

    </div>
);

};