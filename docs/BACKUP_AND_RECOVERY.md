# Backup and Recovery

## Firestore Enterprise
- Primary catalog, orders, reviews, saved configurations, design briefs, wishlists, and audit logs reside in Firestore Enterprise (`ai-studio-a1016e61-fb0b-4a78-852a-93d28f2af6bc`).
- Recommended production policy: enable scheduled automated Firestore exports to a dedicated GCS bucket in `asia-southeast1` with retention policies.
- Admins can export live Orders CSV from **Admin Suite → BI & Orders** and upload catalog JSON snapshots to Google Drive via **Admin Suite → Workspace**.

## Local Media Vault (`server/uploads/`)
- Development disk storage is ephemeral across container restarts. Do not rely on `server/uploads/` for permanent production assets until migrated to persistent object storage.
