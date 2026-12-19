# Integration Register

| Integration | Provider / Scope | Current Status | Notes |
|-------------|-----------------|----------------|-------|
| Primary Database | Firebase Firestore Enterprise (`ai-studio-a1016e61-fb0b-4a78-852a-93d28f2af6bc`) | `VERIFIED_IN_DEVELOPMENT` | Provisioned on `gen-lang-client-0879744376` (`asia-southeast1`). Rules deployed. |
| Authentication | Firebase Google Auth (`signInWithPopup`) | `IMPLEMENTED` | Owner/admin email verified in `firestore.rules`. |
| Gemini Text / JSON / Grounding | `@google/genai` (`gemini-helium`) | `IMPLEMENTED` | Strictly server-side in `server.ts`. Requires `GEMINI_API_KEY`. |
| Gemini Raster Image Synthesis | `gemini-3.1-flash-lite-image` / `gemini-nano-banana-3` | `AWAITING_CREDENTIALS` | Returns honest `503 AWAITING_PAID_KEY` until billing-enabled paid key is configured. |
| Google Drive | Drive API v3 (`drive.file`, `drive.readonly`) | `IMPLEMENTED` | In-memory OAuth token; list files & upload JSON snapshots. |
| Gmail | Gmail API v1 (`gmail.readonly`, `gmail.send`) | `IMPLEMENTED` | In-memory OAuth token; custom confirmation modal before send. |
| Google Chat | Chat API v1 (`chat.spaces.readonly`, `chat.messages.*`) | `AWAITING_EXTERNAL_SERVICE` | Requires Business/Enterprise Workspace & manual Console Chat App config: `https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=gen-lang-client-0879744376` |
| Cloud SQL (PostgreSQL) | Managed Cloud SQL | `BLOCKED` | `DEVELOPER_EDITION_QUOTA_PER_PROJECT_EXHAUSTED` on starter project; billing/owner denied on `gen-lang-client-0879744376`. Pivoted to Firestore. |
| Google Maps Platform | Maps GHP Key | `BLOCKED` | `permission_denied: Access to Google Maps Platform is restricted from your region.` |
| Payment Gateway | Stripe / regional PSP | `AWAITING_CREDENTIALS` | Checkout writes `pending_payment` / `awaiting_gateway` orders without charging cards. |
| Media Object Storage / CDN | Cloud Storage / S3 | `AWAITING_CREDENTIALS` | Dev uses local disk (`server/uploads/`). |
| MediaPipe AR Landmark Tracking | WASM Hand/Face Tracking | `AWAITING_EXTERNAL_SERVICE` | Try-On runs local WebRTC camera with manual proportion sliders. |
| Live Gold Spot Ticker | External Metals API | `AWAITING_CREDENTIALS` | Pricing uses admin-managed reference rate (`settings/goldRate`). |
