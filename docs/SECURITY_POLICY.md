# Security Policy

## Baseline Controls
1. **Secrets**: `GEMINI_API_KEY` is read exclusively from `process.env` in `server.ts`. No client API keys or key-entry UI exist.
2. **OAuth Tokens**: Google Workspace OAuth access tokens live strictly in memory (`cachedWorkspaceToken` in `src/lib/firebase.ts`) and are cleared on sign-out.
3. **Firestore RBAC**: Global default-deny rule; ID validation (`isValidId`); verified email enforcement; owner isolation on `configurations`, `orders`, `designBriefs`, and `wishlists`; append-only `auditLogs`.
4. **Upload Hardening**: `multer` enforces an explicit extension allowlist and 35MB cap; file serving uses `path.basename` + `startsWith(UPLOADS_DIR + path.sep)` to prevent path traversal.
5. **User Consent**: Custom confirmation modals gate Gmail sending, Google Chat posting, product/media deletion, and AI admin command logging.
6. **Review Notice**: Always review and harden `firestore.rules` (and consider server-side authentication on `/api/media/*` and `/api/ai/*` endpoints) prior to broad public production launch.
