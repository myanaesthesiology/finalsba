# Final FRCA SBA PWA + Firebase Discussion Setup

## Files
- `index.html` — main question bank, including Firebase-ready discussion UI.
- `manifest.webmanifest` — installable PWA metadata.
- `service-worker.js` — caches the question bank for offline use.
- `icons/` — PWA icons.
- `firestore.rules` — production-oriented Firestore rules for comments/replies/reports.

## Firebase steps (Android browser is sufficient)
1. Create a Firebase project.
2. Register a **Web app**.
3. Enable **Authentication > Sign-in method > Anonymous**.
4. Create **Cloud Firestore** in Production mode.
5. In Firestore > Rules, replace the rules with `firestore.rules`, then Publish.
6. In `index.html`, find `FINAL_SBA_FIREBASE_CONFIG` and replace only the placeholder Web app values with the normal configuration shown by Firebase. Do not use a service-account/private key.
7. Add your deployed website host to Authentication > Settings > Authorized domains if required.
8. Upload the PWA files together to the same GitHub Pages folder. `index.html`, `manifest.webmanifest`, `service-worker.js`, and `icons/` must keep their relative paths.

## Discussion behavior
- Firebase is contacted only when a discussion is opened or the Discussions page is visited.
- The question bank, study progress, autosaves and performance remain local.
- Shared comments use canonical question IDs, so the same thread appears across Study, Test, Timed, Mock and Original Book modes.
- Replies use one visual indentation level for mobile readability.
- Anonymous names are derived stably from Firebase UID, e.g. `Brilliant Sugammadex 821`.
- Users can soft-delete their own comments; replies remain visible.
- Reports are stored privately for admins.

## PWA behavior
- Serve over HTTPS (GitHub Pages is suitable).
- On first online visit, the service worker caches the 5 MB question bank and local PWA assets.
- The question bank can then open offline. Shared discussion requires internet.
- When a new service worker is deployed, users receive an in-app update prompt.

## Local progress export / import
v12.1 adds **Export progress** and **Import progress** on the homepage under *Backup & transfer progress*.
The JSON backup contains only local revision data: overall progress/performance, Original Book progress, unfinished session autosave, and per-set Study sessions. Firebase Authentication identity, pseudonym, comments, replies, and reports are not exported.

Import replaces those four local stores after user confirmation and creates a local safety backup before replacement.

## Local password gate

This build includes a local access gate before the question-bank interface. The configured access password is checked locally as a SHA-256 digest and is never sent to Firebase/Firestore. A successful unlock is remembered only for the current browser/app session via `sessionStorage`; a new app/browser session requires the password again.

The gate is an access deterrent for a static/offline PWA, not cryptographic protection of downloaded application files. PWA assets remain cacheable for offline use, and Firebase security must continue to rely on Authentication and Firestore Security Rules.


## v12.7 interface updates
- Fresh Study-by-Topic and Original-Book sessions are forced to the top/first question after rendering; only explicit Continue/Resume restores a prior question position.
- PWA/touch icons now use the Final Revision `FR` mark rather than the diamond.
- Discussion presentation follows the cleaner PrimarySBA comment layout. Author soft-deletions display `Comment deleted by author.`
