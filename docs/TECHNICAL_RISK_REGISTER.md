# Technical Risk Register

| Risk | Severity | Mitigation |
|------|----------|------------|
| Local disk media loss on container restart | High | Migrate `/api/media/upload` to GCS / S3 before production launch. |
| Unauthenticated server API routes (`/api/media`, `/api/ai`) | Medium | Add server-side Firebase ID token verification before broad public exposure. |
| In-memory Workspace OAuth token lost on reload | Low | Intentional security design (prevents XSS token theft); UI prompts one-click reconnect. |
| Firestore daily free-tier read/write caps | Medium | Collection queries bounded with `limit(...)`, one-time `getDocs`, explicit admin seeding. |
| Google Chat API 404/permission rejection | Medium | Verbatim error surfaced in UI alongside exact Google Cloud Console setup URL. |
| Software WebGL frame drops in virtual browsers | Low | `detectSoftwareWebGL()` disables heavy shadows/RectAreaLights and uses GPU-fence pacing. |
| Rules misconfiguration before public release | Medium | Lint with `@firebase/eslint-plugin-security-rules`; users advised to audit rules prior to launch. |
