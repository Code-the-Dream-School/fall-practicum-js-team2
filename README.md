# VanGo

VanGo is a full-stack GPS route-art challenge app that turns everyday walks and runs into a creative, social game. Players join public, private, or solo challenges, trace a prompted shape on a real map using GPS, vote on each other's route art, and climb the leaderboard.


## 🚀 Live Demo

- **Frontend Live Site:** https://vango-seven.vercel.app
- **Frontend Repo:** /frontend  
- **Backend Repo:** /backend

## 🧠 Problem Statement

Staying motivated to walk or run regularly can feel repetitive when fitness apps focus solely on pace, calories, or distance. Working out alone makes it even worse. 

- Who is this application for? Casual walkers, runners, and friend groups looking for a fun, creative reason to get moving outdoors.
- What pain point does it address? Solo exercise routines quickly lose novelty, and traditional fitness trackers feel competitive only for experienced athletes.
- Why does VanGo matter? By blending GPS tracking with Pictionary-style drawing prompts and friendly peer voting, VanGo makes every walk or run playful, expressive, and accessible to all fitness levels.


## 🎯 Features

- Authentication & Security: Email/password registration and login, Google OAuth sign-in/sign-up, password  reset flow, and JWT-protected API routes.
- Challenge Lobbies: Create or join Public, Private (via shareable join code), or Solo route-art challenges with custom drawing prompts, ready-up status, and countdown timers.
- Interactive Route Planning & Live GPS Tracking: Plan your route on a Leaflet map and record your live walk/run with automatic distance tracking and session recovery.
- Route Preview & Privacy Controls: Preview your GPS route rendered as an SVG entry card before submitting, save any route privately to your profile, or submit it to challenge voting.
- Peer Voting & Live Leaderboard: Vote on teammates' GPS art before the voting timer expires (with self-vote and duplicate-vote protection), earn points, and view the podium leaderboard.
- Runner Profile: View career stats (challenges joined, total miles, and podium awards), browse your completed route gallery, and update your email.


## 📸 Screenshots

| Landing | Sign In | Home |
| :---: | :---: | :---: |
| <img src="./docs/screenshots/VanGoLanding.png" alt="Landing Page" width="220" /> | <img src="./docs/screenshots/VanGoSignIn.png" alt="Sign In Page" width="220" /> | <img src="./docs/screenshots/VanGoHome.png" alt="Home Dashboard" width="220" /> |

| Challenges | Create Challenge | Join Challenge |
| :---: | :---: | :---: |
| <img src="./docs/screenshots/VanGoChallenges.png" alt="Challenges Page" width="220" /> | <img src="./docs/screenshots/VanGoCreateChallenge.png" alt="Create Challenge Page" width="220" /> | <img src="./docs/screenshots/VanGoJoinChallenge.png" alt="Join Challenge Page" width="220" /> |

| Plan Your Route | Your Activity | Voting |
| :---: | :---: | :---: |
| <img src="./docs/screenshots/VanGoPlanRoute.png" alt="Plan Your Route" width="220" /> | <img src="./docs/screenshots/VanGoYourActivity.png" alt="Your Activity Page" width="220" /> | <img src="./docs/screenshots/VanGoVote.png" alt="Voting Page" width="220" /> |

| Leaderboard | Profile |
| :---: | :---: |
| <img src="./docs/screenshots/VanGoLeaderboard.png" alt="Leaderboard Page" width="220" /> | <img src="./docs/screenshots/VanGoProfile.png" alt="Profile Page" width="220" /> |



## 🛠 Tech Stack

### Frontend
- React 19 + TypeScript
- Vite (build tool & dev server)
- React Router v7 (client-side routing & protected routes)
- Leaflet & React-Leaflet (interactive maps & GPS routes)
- @react-oauth/google (Google OAuth sign-in/sign-up)
- @phosphor-icons/react & Lottie (@lottiefiles/dotlottie-react)
- CSS3 (custom responsive mobile-first layouts)

### Backend
- Node.js & Express.js (REST API)
- Prisma ORM (database schema & queries)
- Joi (request payload validation)
- JWT (jsonwebtoken), bcryptjs, & google-auth-library (authentication)
- Helmet, CORS, express-rate-limit, & Morgan (security & logging)

### Database
- PostgreSQL (hosted on Neon)

### Tooling
- Git & GitHub (fork & PR workflow)
- ESLint & TypeScript (tsc)
- Vitest & React Testing Library (frontend unit tests)
- Node Smoke Test Scripts (backend auth, game, and Google OAuth verification)
- Vercel (frontend deployment)

## 📁 Project Structure
```text
fall-practicum-js-team2/
├── frontend/
│   ├── src/
│   │   ├── api/            # Shared API client & URL helpers
│   │   ├── assets/         # Images and static media
│   │   ├── components/     # Reusable UI, map, auth, lobby, and voting components
│   │   ├── hooks/          # Custom React hooks
│   │   ├── lib/            # Auth token helpers
│   │   ├── pages/          # Page views (Home, Challenges, PlanRoute, LiveChallenge, Activity, Preview, Voting, Leaderboard, Profile, Auth)
│   │   ├── types/          # Shared TypeScript interfaces
│   │   ├── utils/          # Geo calculations, live session storage, formatting helpers
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── vercel.json
│   ├── .env.example
│   └── package.json
│
├── backend/
│   ├── prisma/             # Prisma schema & migrations
│   ├── scripts/            # Auth, game, and Google OAuth smoke test scripts
│   ├── src/
│   │   ├── config/         # Prisma & PostgreSQL pool setup
│   │   ├── controllers/    # Auth, game, and user profile controllers
│   │   ├── middleware/     # JWT auth, Joi validation, error & 404 handlers
│   │   ├── routes/         # Express route definitions
│   │   ├── utils/          # Google OAuth & game status sync helpers
│   │   └── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
│
└── README.md
```
## ⚙️ Setup & Installation

### Prerequisites
- Node.js (v18+ recommended)
- npm
- A PostgreSQL database (e.g., Neon)
- A Google Cloud OAuth 2.0 Client ID & Client Secret for Google Sign-In

### Backend Setup

```bash
cd backend
npm install
npx prisma generate
```

Create a `.env` file inside the `backend` folder:

```env
PORT=8080
DATABASE_URL=postgresql://user:password@host-pooler.neon.tech/neondb?sslmode=require
DIRECT_URL=postgresql://user:password@host.neon.tech/neondb?sslmode=require
JWT_SECRET=your_long_random_jwt_secret
FRONTEND_URL=http://localhost:5173
GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_google_client_secret
```
Start the backend server: 
```bash
npm run dev
```
Backend runs on:  
http://localhost:8080

### Frontend Setup

```bash
cd frontend
npm install
```
Create a `.env` file inside the `frontend` folder:

```env
VITE_API_URL=http://localhost:8080
VITE_GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
```
Start the frontend server: 
```bash
npm run dev
```
Frontend runs on:  
http://localhost:5173

## 🧪 Available Scripts

### Frontend
```bash
npm run dev      # Start Vite development server
npm run build    # Type-check with TypeScript and build for production
npm run lint     # Run ESLint
npm run preview  # Preview the production build locally
npm run test     # Run Vitest unit tests
```

### Backend
```bash
npm run dev           # Start server with nodemon
npm start             # Start server in production mode
npm run smoke:auth    # Run authentication endpoint smoke tests
npm run smoke:game    # Run game lifecycle smoke tests
npm run smoke:google  # Run Google OAuth endpoint smoke tests
```

### Database seed (demo / dev data)

From the `backend` folder, with migrations applied and `DATABASE_URL` set in `.env`:

```bash
ALLOW_SEED=true npx prisma db seed
```

This upserts demo users and challenges only (`@vango.demo` emails, `[Demo]` lobby names). Safe to run repeatedly; game end dates refresh relative to the current time. Re-run before a demo so public challenges stay open on `/challenges`.

**Demo logins** (dev only):

| Email | Password |
|-------|----------|
| `alex@vango.demo` | `VangoDemo1!` |
| `sam@vango.demo` | `VangoDemo1!` |
| `jordan@vango.demo` | `VangoDemo1!` |
| `riley@vango.demo` | `VangoDemo1!` |

Private demo lobby join code: **`DEMO01`** (`GET /api/games/code/DEMO01` when authenticated).

Requires `ALLOW_SEED=true` or the script exits without writing.

## 🔐 API Overview

### Auth (/api/auth)

```text
POST   /api/auth/register          Register a new user
POST   /api/auth/login             Log in with email & password
POST   /api/auth/googleLogin       Sign in or sign up with Google OAuth code
POST   /api/auth/logout            Log out
POST   /api/auth/forgot-password   Request a password reset token
POST   /api/auth/reset-password    Reset password with token
GET    /api/auth/me                Get current authenticated user
PATCH  /api/auth/me                Update current user's email
```
### Challenges & Gameplay (/api/games)

```text
GET    /api/games                  List open challenges & user's private/solo games
GET    /api/games/private          List private challenges
GET    /api/games/participating    List challenges the current user joined
GET    /api/games/code/:joinCode   Look up a private challenge by join code
GET    /api/games/:id              Get challenge details & status
GET    /api/games/:id/lobby        Get lobby details & participants
POST   /api/games/create           Create a new challenge
POST   /api/games/join             Join a challenge (public or by join code)
PATCH  /api/games/:id              Update challenge settings
PATCH  /api/games/:id/ready        Toggle participant ready state
POST   /api/games/:id/start        Start the challenge
POST   /api/games/:id/leave        Leave a challenge
POST   /api/games/:id/cancel       Cancel a challenge (host)
POST   /api/games/:id/submit       Submit GPS route drawing & distance
POST   /api/games/private-activity Save a private solo route record
GET    /api/games/:id/drawings     Get submitted drawings for voting
POST   /api/games/:id/vote         Cast a vote for a participant's drawing
GET    /api/games/:id/votes        Get vote results for a challenge
GET    /api/games/:id/score        Get ranked leaderboard & scores
```
### User Profile (/api/users)

```text
GET    /api/users/profile          Get user stats, route history, and earned awards
```

## 🤝 Team & Collaboration

### Team Members (Code the Dream - Fall Practicum 2026, Team 2)
- Arturo Castilleja — Full-Stack Developer
- Tonny An — Full-Stack Developer
- Edward Bordenave — Full-Stack Developer
- Tanis — Full-Stack Developer
- Andrey Alexandrov — Full-Stack Developer

### Workflow
- Figma for styling and prototype view
- Jira / GitHub Issues for sprint task tracking
- Feature branches and Pull Requests required for all merges to `main`
- Mentor and peer code reviews and lint/build checks before merging


## 🧩 Development Process

- Agile / sprint-based workflow
- Frontend started first then Backend API 
- MVP defined early
- Incremental feature development

## 📌 Known Issues / Limitations

-  


## 🛣 Future Improvements

- Integrate an email service (e.g., Resend or SendGrid) for live password reset emails and challenge invites.
- Add real-time WebSocket updates for challenge lobbies, live countdowns, and voting results.
- Allow users to export and share their GPS route artwork as images on social media.
- Allow users to resume saved games from /profile

## 🙌 Acknowledgments

- Code the Dream mentors, Mario Martinez and Eduardo Vazquez, for their guidance throughout the practicum.
- Our teammates for collaborative reviews, debugging, and design polish
- The open-source maintainers behind React, Leaflet, Prisma, Express, and Vite

## 📄 License

This project is for educational purposes only.