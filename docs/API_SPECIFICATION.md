# API Specification (`server.ts`)

| Method | Endpoint | Purpose | Status |
|--------|----------|---------|--------|
| `GET` | `/api/health` | Server health, Gemini key presence, storage mode | `IMPLEMENTED` |
| `POST` | `/api/media/upload` | Multipart file upload (`png,jpg,jpeg,webp,gif,mp4,webm,glb,gltf`, 35MB max) | `IMPLEMENTED` |
| `GET` | `/api/media` | List uploaded media assets | `IMPLEMENTED` |
| `GET` | `/api/media/file/:filename` | Serve uploaded media with path-traversal guard | `IMPLEMENTED` |
| `DELETE` | `/api/media/:id` | Delete media record and file from local disk | `IMPLEMENTED` |
| `GET` | `/api/docs` | List markdown files in `/docs` | `IMPLEMENTED` |
| `GET` | `/api/docs/:name` | Read specific markdown doc with basename guard | `IMPLEMENTED` |
| `POST` | `/api/ai/assistant` | Multilingual catalog-grounded concierge (`gemini-helium`) | `IMPLEMENTED` |
| `POST` | `/api/ai/search` | Structured JSON semantic catalog filter extraction | `IMPLEMENTED` |
| `POST` | `/api/ai/studio/brief` | Structured bespoke jewelry concept brief (not CAD) | `IMPLEMENTED` |
| `POST` | `/api/ai/studio/image` | Honest `503 AWAITING_PAID_KEY` placeholder-free response | `AWAITING_CREDENTIALS` |
| `POST` | `/api/ai/admin-command` | Confirmation-gated admin command classification | `IMPLEMENTED` |
| `POST` | `/api/ai/intelligence` | Trend & feedback report with `google_search` grounding | `IMPLEMENTED` |
