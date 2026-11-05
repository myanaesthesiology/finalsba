# Final FRCA SBA v13 — Source, safety and runtime notes

This repository preserves all **1,187 canonical question IDs** and the existing four local progress stores. Firebase discussion configuration and the original Firestore schema are unchanged.

## Architecture
- Small \`index.html\` shell and local password gate.
- \`assets/bootstrap.js\` fetches five source-book JSON shards only after unlock, checks the exact question count and uniqueness, then loads the existing React UI, Study/Original Books enhancements, Firebase discussions, reader tools, and PWA registration.
- \`assets/reader.js\` provides full-text search (Ctrl+K or /), reading size, light/dark/system mode, density, accessible image lightbox with zoom, image retry, and optional caching of external images.
- \`service-worker.js\` pre-caches the app shell and question shards after the first unlocked online load. Offline clinical images additionally require opening or pre-caching them using the reader toolbar; third-party availability may vary.
- Firebase discussions still require internet.

## QA register
\`qa/source-fidelity-report.json\` screens every question for missing stems, duplicate or non-standard options, explanation omissions, missing figures, source locators, reference/list layout indicators, and existing review flags.

\`qa/clinical-review-register.json\` identifies entries that require source or specialist review and retains historical review dates. No new clinical review date is fabricated.

**Limitation:** The original source PDFs are not hosted in this repository, so original bold/italic, line breaks, table layout and visual figure fidelity cannot be proved against the printed source here. The current bank contains plain-text extracted stems and explanations. Original book page locators are recorded, but the app does not invent a PDF link.

## Regression checks
Run \`node scripts/regression.mjs\` and \`node scripts/source-fidelity.mjs\`; the same checks run in GitHub Actions. For browser testing, check password unlock, home/topic/source/mock/review routes, search and question deep link, answer reveal, comment mount, progress export/import, figure zoom and offline reload.

## Security
The password gate is local and is not encryption of static web assets. Keep Firestore rules and anonymous auth policy independent of this gate.
