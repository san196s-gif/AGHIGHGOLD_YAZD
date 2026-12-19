# Known Limitations

1. **No Live Payment Charging**: Checkout stores `pending_payment` reservations in Firestore (`paymentMode: 'awaiting_gateway'`).
2. **Non-Live Gold Rates**: Pricing uses an admin-managed reference 24K rate stored at `settings/goldRate`, not a live commodity spot feed.
3. **Ephemeral Dev Media Disk**: Uploaded assets in `server/uploads/` are stored on local container disk for development and are not durable across container resets.
4. **No Automatic AR Landmark Tracking**: Try-On provides a privacy-first local WebRTC camera feed with manual 3D scale and vertical offset calibration only.
5. **AI Concept Briefs vs. CAD**: Generated design briefs are conceptual documents and require human jewelry CAD engineering before manufacturing.
6. **Raster Image Synthesis Requires Paid Key**: `/api/ai/studio/image` returns `503 AWAITING_PAID_KEY` until a billing-enabled Gemini key is added.
7. **Cloud SQL & Google Maps Blocked**: Provisioning was denied by quota/billing/region restrictions; neither service is mocked.
8. **Google Chat Prerequisite**: Requires a Business/Enterprise Workspace account and manual Chat App configuration in Google Cloud Console.
