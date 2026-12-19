# Architecture Overview

## Stack
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Vite 8, Three.js PBR (`OrbitControls`, `RoomEnvironment`, `GLTFLoader`, `RectAreaLight`), Recharts, Lucide icons.
- **Backend Proxy (`server.ts`)**: Express 4 on port 3000 mounting Vite middleware in development and serving `/dist` in production.
- **Primary Database**: Firebase Firestore Enterprise (`ai-studio-a1016e61-fb0b-4a78-852a-93d28f2af6bc`, region `asia-southeast1`, project `gen-lang-client-0879744376`).
- **Authentication**: Firebase Authentication (Google Sign-In via `signInWithPopup`).
- **AI Layer**: Server-side `@google/genai` SDK using Interactions API (`model: 'gemini-helium'`, `store: false`).
- **Media Storage (Dev)**: Local disk storage (`server/uploads/`) via `multer` with extension allowlist, 35MB limit, and atomic `metadata.json` index.
- **Workspace Integrations**: Client-side Google Drive v3, Gmail v1, and Google Chat v1 using strictly in-memory OAuth access tokens (never stored in `localStorage` or `sessionStorage`).

## Security Boundaries
- `GEMINI_API_KEY` remains strictly server-side inside Express routes (`/api/ai/*`).
- Client-side Firestore writes are governed by `firestore.rules` with global default-deny, `isValidId()`, `email_verified == true` checks, owner isolation, and append-only `auditLogs`.
- Destructive and external-communication actions (Gmail send, Chat send, product deletion, file deletion, AI admin command logging) require explicit custom modal confirmation.
