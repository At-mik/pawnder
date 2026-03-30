# Pawnder

Pawnder is a location-based pet social platform for discovering nearby dogs, cross-path encounters, and realtime playdate chats.

## Local Run

1. Install dependencies from the root:

```bash
npm install
```

2. Configure backend environment:

```bash
cp server/.env.example server/.env
```

3. Start app:

```bash
npm run dev
```

- Backend: http://localhost:5001
- Frontend: http://localhost:5173

## Environment Variables

Server (`server/.env`)

- `PORT`
- `DATABASE_URL`
- `JWT_SECRET`
- `CLIENT_URL`

Client (`client/.env`)

- `VITE_API_URL`
- `VITE_SOCKET_URL`

## Database + Seed

- The server auto-runs schema checks and seeds a starter community if `pets` is empty.
- To force a full reseed manually:

```bash
npm run seed
```

## Demo Login

- Email: `demo@pawnder.com`
- Password: `demo1234`

## Features Included

- JWT auth (`/api/v1/auth/register`, `/api/v1/auth/login`)
- Social auth endpoint (`/api/v1/auth/social-login`)
- Session bootstrap endpoint (`/api/v1/auth/me`)
- Guardian identity profile (`/api/v1/guardians/me`)
- Pet profiles with multi-photo upload (`/api/v1/pets`)
- Pet passport + mood/personality/timeline/health/reminders (`/api/v1/pets/:id/*`)
- Cross-path tracking (`POST /api/v1/location/ping`)
- Live walk updates (`POST /api/v1/location/update`)
- Crossed today feed (`GET /api/v1/pets/crossed`)
- Swipe interactions + match creation (`POST /api/v1/pets/interact`)
- Match list (`GET /api/v1/matches`)
- Realtime Socket.io chat (`joinMatch`, `sendMessage`, `receiveMessage`)
- Realtime walk presence (`subscribeWalkFeed`, `walkPresenceSnapshot`, `walkPresenceUpdate`)
- Leaflet map markers for nearby and crossed pets (`GET /api/v1/pets/map`)
- Nearby pet services (`GET /api/v1/services/nearby`)
- Breed-specific pet knowledge resources (`GET /api/v1/knowledge`)
- Lost pet alert system (`/api/v1/lost-alerts`)
- Health check endpoint (`/health`)

## Client Compatibility

The backend APIs are platform-neutral and can be reused by both web and React Native clients.

- Auth + session: `/api/v1/auth/*`
- Discovery + map: `/api/v1/pets/*`, `/api/v1/location/*`, `/api/v1/services/*`
- Match + chat: `/api/v1/matches`, `/api/v1/messages`, Socket.io events
- Live walk mode: POST location updates + subscribe to walk presence socket events

## Production Deployment

Backend (Render)

1. Root directory: `server`
2. Build command: `npm install`
3. Start command: `node server.js`
4. Set environment variables:
   - `PORT` (Render provides this automatically)
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `CLIENT_URL` (your Vercel frontend URL)
   - `ALLOW_MOCK_SOCIAL_LOGIN` (`false` in production)

Frontend (Vercel)

1. Root directory: `client`
2. Build command: `npm run build`
3. Output directory: `dist`
4. Set environment variables:
   - `VITE_API_URL` (example: `https://pawnder-api.onrender.com/api/v1`)
   - `VITE_SOCKET_URL` (example: `https://pawnder-api.onrender.com`)

5. Optional proxy:
   - `client/vercel.json` includes rewrites for `/api/*` and `/socket.io/*` to backend.
