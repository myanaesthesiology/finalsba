# Final SBA typography / contrast review (v13.3)

Original Books and Discussions now share one extracted-text formatter. Blank-line paragraph boundaries are retained; line-wrapped text within a paragraph is joined. Explicit bullets and numbered sequences are rendered as semantic lists. Reference headings and citation numbers remain references, rather than being shown as clinical bullets.

The original printed/PDF source books are not present in this GitHub repository or the accessible project file search, so typography cannot be proven against the printed original. Ambiguous source extraction (such as a letter w potentially standing for a bullet, orphan page numbers, or missing bold/italics) is **not** automatically rewritten. Question stems, answers, explanations, review dates and source references are unchanged.

The high-contrast dark mode targets resume-session and continue cards, all primary/secondary buttons, mobile bottom navigation, source text, muted captions and focus outlines. This also covers System mode when the device prefers dark. Firebase discussions, PWA, reader settings and progress storage keys remain unchanged.

Automated checks: node scripts/typography.mjs and node scripts/regression.mjs; browser QA remains in the repository GitHub Actions workflow.
