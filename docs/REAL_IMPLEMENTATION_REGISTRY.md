# Real Implementation Registry

Strict honesty registry distinguishing implemented, verified, awaiting credentials, awaiting external service, and blocked items.

| Module | Feature | Status | Verification Evidence |
|--------|---------|--------|-----------------------|
| Storefront | Editorial Hero, 3-col Gallery, Category Filter, SKU Search | `VERIFIED_IN_DEVELOPMENT` | Built with static ES-imported luxury imagery |
| i18n | EN / FA (RTL) / DE / AR (RTL) Dictionary & Direction Switching | `IMPLEMENTED` | `src/lib/i18n.ts`, `document.documentElement.dir` |
| 3D Engine | Three.js PBR Viewer, 6 Procedural Assemblies, GLB Loader, Snapshot | `IMPLEMENTED` | `Jewelry3DViewer.tsx` + `jewelryGeometry.ts` |
| Try-On | WebRTC Local Camera Preview + Manual 3D Proportion Controls | `IMPLEMENTED` | `ARTryOnView.tsx` |
| Try-On | MediaPipe Hand/Face Auto-Landmark Tracking | `AWAITING_EXTERNAL_SERVICE` | Requires WASM model hosting + real-device QA |
| AI Concierge | Catalog-grounded multilingual chat (`/api/ai/assistant`) | `IMPLEMENTED` | Uses `@google/genai` `gemini-helium` server-side |
| AI Search | Structured JSON filter parser (`/api/ai/search`) | `IMPLEMENTED` | Server-side schema-constrained Gemini call |
| AI Studio | Bespoke design brief builder (`/api/ai/studio/brief`) | `IMPLEMENTED` | Explicitly labeled `ai_concept_brief`, not CAD |
| AI Studio | Raster concept image synthesis (`/api/ai/studio/image`) | `AWAITING_CREDENTIALS` | Returns honest `503 AWAITING_PAID_KEY` |
| AI Admin | Command parser + Search-grounded trend report | `IMPLEMENTED` | Confirmation modal + `url_citation` extraction |
| Persistence | Firebase Firestore Enterprise + Hardened Rules | `VERIFIED_IN_DEVELOPMENT` | Provisioned & deployed via `fax.DeployRules` |
| Persistence | Cloud SQL PostgreSQL | `BLOCKED` | Quota exhausted on starter project; billing/owner denied on target |
| Maps | Google Maps Platform | `BLOCKED` | Regional `permission_denied` on key provisioning |
| Auth | Firebase Google Sign-In (`signInWithPopup`) | `IMPLEMENTED` | In-memory Workspace OAuth token handling |
| Workspace | Google Drive v3 List & JSON Snapshot Upload | `IMPLEMENTED` | `src/lib/workspaceApi.ts` |
| Workspace | Gmail v1 List & Send (with confirmation modal) | `IMPLEMENTED` | `src/lib/workspaceApi.ts` |
| Workspace | Google Chat v1 Spaces & Send | `AWAITING_EXTERNAL_SERVICE` | Needs Business Workspace + Console Chat App config |
| Media Vault | Multipart Upload / Serve / Delete (local disk dev) | `IMPLEMENTED` | `server.ts` `multer` + path traversal guard |
| Media Vault | Cloud Object Storage / CDN | `AWAITING_CREDENTIALS` | Pending GCS/S3 bucket configuration |
| Checkout | Firestore `pending_payment` Order Reservation | `IMPLEMENTED` | No card charged; `paymentMode: 'awaiting_gateway'` |
| Payments | Live PSP Gateway Integration | `AWAITING_CREDENTIALS` | Pending Stripe / regional processor keys |
| Pricing | Admin-managed 24K reference gold rate (`settings/goldRate`) | `IMPLEMENTED` | Transparent breakdown clearly labeled non-live |
| Pricing | Live Gold Spot Ticker | `AWAITING_CREDENTIALS` | Pending external metals market API |
