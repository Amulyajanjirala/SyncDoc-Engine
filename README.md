# SyncDoc-Engine

A real-time collaborative document editor with AST-based conflict detection and resolution, enabling seamless multi-user editing and synchronization.

SyncDoc is a MERN collaborative document editor with Yjs/WebSocket real-time editing, JWT authentication, document management, PDF/HTML export, and a secure NVIDIA NIM writing assistant.

## Prerequisites

- Node.js 18+
- MongoDB running locally or a MongoDB connection string
- Optional NVIDIA API key

## Run locally

```powershell
cd backend
npm install
copy .env.example .env
# Edit .env with your MongoDB URI, JWT secret, and optional NVIDIA key
npm run dev
```

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Environment

Backend variables are documented in `backend/.env.example`. Never expose `NVIDIA_API_KEY` or `JWT_SECRET` to the frontend. The frontend calls the backend; it does not contain NVIDIA credentials.

For NVIDIA, set `NVIDIA_API_KEY`, `NVIDIA_API_URL`, and `NVIDIA_MODEL` in `backend/.env`. A missing key safely disables AI requests with a configuration error.

## Major modules

- `frontend/src/pages/AuthPage.jsx`: registration and login.
- `frontend/src/pages/Dashboard.jsx`: document search, create, rename, delete, and navigation.
- `frontend/src/pages/EditorPage.jsx`: TipTap rich editor, Yjs collaboration cursors, saving, exports, and AI chat.
- `backend/routes/*`: authentication, document, and AI APIs.
- `backend/models/*`: Mongoose user, document, and collaboration schemas.
- `backend/services/nvidiaService.js`: isolated, server-only NVIDIA API integration.
- `backend/server.js`: Express, MongoDB, authenticated WebSocket upgrade, and Yjs synchronization/persistence.

## API

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/documents`
- `GET /api/documents`
- `GET /api/documents/:id`
- `PUT /api/documents/:id`
- `DELETE /api/documents/:id`
- `POST /api/ai/chat`

Yjs uses the document ID as the WebSocket room. The WebSocket URL is `ws://localhost:5000/<documentId>?token=<JWT>`.

## Production notes

Use HTTPS/WSS, a strong unique `JWT_SECRET`, restricted CORS origin, MongoDB authentication, appropriate collaborator-sharing APIs, and an NVIDIA key from a secret manager. DOMPurify should be applied to untrusted REST HTML before rendering in deployments that ingest external HTML.
