# DDZ Online (Scaffold)

React + Node.js + TypeScript + Socket.IO minimal multiplayer scaffold for Dou Dizhu.

## Quick Start

```bash
npm install
npm run dev
```

- Web: http://localhost:5173
- Server: http://localhost:3001

Open three browser windows and join the same room id.

## Structure

- `apps/web`: React client
- `apps/server`: Socket.IO game server
- `packages/shared`: shared types and socket event contracts

## Deploy For Remote Multiplayer

### 1) Deploy backend on Render

- This repo already includes `render.yaml`
- Render can import it automatically and create `ddz-server` service
- Build command: `npm install && npm run build -w @ddz/server`
- Start command: `node apps/server/dist/index.js`
- Environment variables:
  - `PORT=3001` (optional on platforms that auto-inject)
  - `CORS_ORIGINS=https://your-ddz-web.vercel.app,http://localhost:5173`

After deployment you get a URL like:
- `https://your-ddz-server.onrender.com`

### 2) Deploy frontend on Vercel

- This repo already includes `vercel.json`
- Import the repository directly in Vercel (no need to set framework manually)
- Environment variable:
  - `VITE_SERVER_URL=https://your-ddz-server.onrender.com`

After deployment you get a URL like:
- `https://your-ddz-web.vercel.app`

### 3) Update backend CORS

Set Render env:
- `CORS_ORIGINS=https://your-ddz-web.vercel.app,http://localhost:5173`

Restart backend service after env change.

### 4) Verify

- Open frontend URL on different networks/devices
- Create room on one device, join room from other devices
- `/health` endpoint should return ok on backend URL
