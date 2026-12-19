# AGHIGH AI Jewelry Universe

Contemporary Persian fine jewelry e-commerce platform, interactive Three.js PBR 3D configurator, privacy-first WebRTC try-on studio, Gemini AI concierge & bespoke brief studio, multilingual EN/FA/DE/AR interface with RTL/LTR support, Firebase Firestore persistence, Google Workspace integration, and Admin Operations Suite.

## Quick Start (Development)
1. Ensure environment variable `GEMINI_API_KEY` is configured in server secrets (never exposed to browser clients).
2. `npm install`
3. `npm run dev` (serves Express API + Vite SPA middleware on port 3000)

## Production Build
- `npm run build`
- `npm start`

## Key Routes / Views
- **Collections (`home`)**: Editorial hero, 3-column signature gallery, category filters, SKU/text search, Gemini semantic search (`/api/ai/search`), craftsmanship story.
- **3D Atelier (`atelier`)**: Real-time Three.js PBR viewer (`GLTFLoader` + 6 procedural fine-jewelry assemblies), purity/color/finish/gemstone/engraving controls, transparent pricing ledger, Firestore config/wishlist saves, verified reviews CRUD.
- **Try-On (`tryon`)**: Local-only WebRTC camera preview with manual 3D proportion calibration. Landmark auto-tracking is transparently marked `AWAITING_EXTERNAL_SERVICE`.
- **AI Studio (`studio`)**: Gemini bespoke design brief generator (`/api/ai/studio/brief`) with Firestore `designBriefs` persistence and JSON export. Raster image synthesis is transparently marked `AWAITING_PAID_KEY`.
- **Admin Suite (`admin`)**: Role-gated management console for Catalog & Rates, Media Vault, AI Command & Grounded Intelligence, BI & Orders, Google Workspace (Drive/Gmail/Chat), and Governance Docs.
