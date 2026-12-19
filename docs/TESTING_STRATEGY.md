# Testing Strategy

## Verification Tiers
1. **Static & Security Lint**: TypeScript check (`tsc --noEmit`), Vite production bundle (`npm run build`), and ESLint security rules check on `firestore.rules`.
2. **Backend Smoke Checks**: Verify `/api/health`, `/api/media`, and `/api/docs` responses against `localhost:3000`.
3. **Interactive QA (Manual / Staging)**:
   - Switch between EN, FA (RTL), DE, and AR (RTL) verifying mirrored layout and typography.
   - Open 3D Atelier across all 6 silhouettes (`bangle`, `ring`, `necklace`, `earrings`, `collar`, `band`), toggle finishes, metals, gemstones, lighting presets, and export PNG snapshot.
   - Sign in with Google, seed starter catalog, save a 3D configuration, create a `pending_payment` order, post/delete a review.
   - Test Drive file listing, Gmail send confirmation modal, and Google Chat error surfacing.
