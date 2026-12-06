import React, {useState, useEffect } from 'react';
import {useLocation, useNavigate} from 'react-router-dom';
import { CheckIcon } from '@phosphor-icons/react';
import './Challenges.css';
import {ChallengeLobbyCard, type Challenge } from '../components/challenges/ChallengeLobbyCard';
import {BottomNav} from '../components/common/BottomNav';
import {BackLink} from '../components/common/BackLink';
import { Button } from '../components/common/Button';
import { PageHeader } from '../components/common/PageHeader';
import { joinGame } from '../api/games/join';
import { apiUrl } from '../api/client';
import { AuthError, authHeaders, getAuthToken, TOKEN_KEY } from '../lib/auth';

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
    const location = useLocation();
    const [hostCancelNotice, setHostCancelNotice] = useState(false);
    const [challenges, setChallenges] =
    useState<Challenge[]>(MOCK_CHALLENGES);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [joiningId, setJoiningId] = useState<number | string | null>(null);

    const [joinError, setJoinError] = useState<string | null>(null);

    useEffect(() => {
        const notice = (location.state as { notice?: string } | null)?.notice;
        if (notice !== 'cancelled-by-host') return;
        setHostCancelNotice(true);
        navigate(location.pathname, { replace: true, state: null });
        const timer = window.setTimeout(() => setHostCancelNotice(false), 4000);
        return () => window.clearTimeout(timer);
    }, [location.pathname, location.state, navigate]);

    useEffect(() => {
        fetch(apiUrl('/api/games'), { headers: authHeaders() })
        .then((res) => {
            if (!res.ok) throw new Error('Failed to load challenges.');
            return res.json();
        })
        .then((result: { success?: boolean; data?: Challenge[] } | Challenge[]) => {
            if (!Array.isArray(result) && result.success && Array.isArray(result.data)) {
                setChallenges(result.data);
            } else if (Array.isArray(result)) {
                setChallenges(result);
            } else {
                throw new Error('Unexpected response format');
            }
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
        if (challenge.status === 'COMPLETED') {
            navigate(`/challenges/${challenge.id}/leaderboard`);
            return;
        }

        setJoinError(null);
        if (!getAuthToken()) {
            navigate('/login', { state: { from: `/challenges/${challenge.id}/lobby` } });
            return;
        }
        const numericId = Number(challenge.id);
        if (!Number.isFinite(numericId)) {
            setJoinError('This challenge could not be joined.');
            return;
        }
        setJoiningId(challenge.id);
        try {
            await joinGame(numericId);
            navigate(`/challenges/${numericId}/lobby`);
        } catch (joinErr) {
            if (joinErr instanceof AuthError) {
                localStorage.removeItem(TOKEN_KEY);
                navigate('/login', { state: { from: `/challenges/${challenge.id}/lobby` } });
                return;
            }
            setJoinError(
                joinErr instanceof Error
                    ? joinErr.message
                    : 'Could not join this lobby.',
            );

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
            {joinError && <p className="error-banner">{joinError}</p>}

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
<ChallengeLobbyCard
                    key={challenge.id}
                    challenge={challenge}
                    onSelect={joiningId === challenge.id ? undefined : handleSelectChallenge}
                    isJoining={joiningId === challenge.id}
                />
            ))}
            
        </section>

        {hostCancelNotice ? (
            <p className="challenges-toast" role="status">
                <CheckIcon size={16} weight="bold" aria-hidden="true" />
                This challenge was cancelled by the host
            </p>
        ) : null}

        <BottomNav/> 

    </div>
);

};