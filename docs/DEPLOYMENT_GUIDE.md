# Deployment Guide

## Environment Variables
- `GEMINI_API_KEY`: Required server-side secret for `/api/ai/*` endpoints.
- `PORT`: Defaults to `3000`.
- `NODE_ENV`: Set to `production` to serve built `/dist` assets from Express.

## Build & Run
```bash
npm install
npm run build
npm start
```

## Production Readiness Checklist
- [ ] Review and harden `firestore.rules` and deploy via Firebase console / CLI.
- [ ] Add server-side Firebase ID token verification middleware on `/api/media/*` mutations and `/api/ai/*`.
- [ ] Migrate `server/uploads/` local disk storage to persistent Cloud Storage / S3 + CDN.
- [ ] Connect verified payment gateway (replace `awaiting_gateway` reservation flow).
- [ ] Configure Google Chat app in Google Cloud Console if Workspace Chat messaging is needed.
- [ ] Connect verified live gold spot market feed if real-time spot pricing is required.
