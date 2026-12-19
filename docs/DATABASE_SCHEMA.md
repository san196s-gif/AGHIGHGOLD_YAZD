# Database Schema (Firestore Enterprise)

Provisioned database: `ai-studio-a1016e61-fb0b-4a78-852a-93d28f2af6bc` (`asia-southeast1`).
Canonical machine-readable blueprint: `/firebase-blueprint.json`.

## Collections
| Path | Purpose | Access Policy |
|------|---------|---------------|
| `/test/connection` | Connectivity probe | Public `get` |
| `/admins/{adminUid}` | Admin UID registry | Admin `read/write`, self `get` |
| `/products/{productId}` | Jewelry catalog SKUs | Public `get/list` where `status == 'published'`, Admin CRUD |
| `/collections/{collectionId}` | Curated collections | Public `get/list` where `status == 'published'`, Admin CRUD |
| `/settings/{settingId}` | Reference 24K gold rate & FX | Public read, Admin write |
| `/configurations/{configId}` | Saved 3D configurator presets | Owner or Admin |
| `/orders/{orderId}` | Order reservations (`pending_payment`) | Owner create/read, Admin manage |
| `/reviews/{reviewId}` | Client product reviews | Public read, verified owner create/update/delete |
| `/designBriefs/{briefId}` | AI studio concept briefs | Owner or Admin |
| `/wishlists/{wishlistId}` | User bookmarks | Strictly owner |
| `/auditLogs/{logId}` | Admin action records | Admin append-only (no update/delete) |

## Cloud SQL Note
Cloud SQL PostgreSQL provisioning was attempted earlier and blocked by project quota / billing permissions. All persistence runs on Firebase Firestore Enterprise.
