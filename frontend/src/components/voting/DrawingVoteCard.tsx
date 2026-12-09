import React from 'react';
import { getFirstName } from '../../utils/getFirstName';

export interface RoutePoint{
    lat: number;
    lng: number;
}

export interface SubmittedDrawing {
    id: number | string;
    participantId: number;
    userId?: number;
    participantName: string;
    imageUrl: string;
    coordinates?: RoutePoint[];
    distanceKm?: string;
}

interface DrawingVoteCardProps {
    drawing: SubmittedDrawing;
    isSelected: boolean;
    onSelect: (id: number | string) => void;
}

function buildSvgPoints(coords?: RoutePoint[]):
string {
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
    const height = 145 - pad * 2;

    return coords.map((p) => {
        const x = pad + ((p.lng-minLng) / lngSpan) * width;
        const y = pad + ((maxLat - p.lat) / latSpan) * height;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export const DrawingVoteCard: React.FC<DrawingVoteCardProps> = ({
    drawing,
    isSelected,
    onSelect,
}) => {
    const svgPoints = buildSvgPoints(drawing.coordinates);
    return (
        <article className={`drawing-vote-card ${isSelected ? 'selected' : ''}`}
        onClick={() => onSelect(drawing.id)}
        role="button"
        tabIndex={0}
        aria-pressed={isSelected}>
            {/* Route Image Container */}
            <div className="drawing-image-container">
                {svgPoints ? ( <svg viewBox="0 0 200 145"
                        className="drawing-route-svg"
                        role="img"
                        aria-label={`GPS Route drawing by ${drawing.participantName}`}
                    >
                        <polyline
                            points={svgPoints}
                            fill="none"
                            stroke="var(--color-accent)"
                            strokeWidth="5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg> ) : (
                <img src={drawing.imageUrl} alt={`GPS Route drawing by ${drawing.participantName}`} className="drawing-image"/>
                    )}
            </div>
            {/* Card Footer */}
            <div className="drawing-card-footer">
                <div className="participant-info">
                    {/* <span className="participant-icon">👤</span> */}
                    <span className="participant-name">{getFirstName(drawing.participantName)}</span>
                </div>
                {/* Checkmark Selector */}
                <div className={`vote-checkmark ${isSelected ? 'checked' : ''}`} aria-hidden="true">
                    {isSelected && (<svg viewBox="0 0 16 16" fill="currentColor" width="12" height="12">
                <path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z" />
            </svg>)}
                </div>
            </div>


        </article>
    );
};