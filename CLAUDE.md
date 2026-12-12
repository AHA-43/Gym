# CLAUDE.md — خطتي (Khotati)

## Definition of done (applies to EVERY change)

A change is NOT done when the code is written or pushed. Before telling me it's finished:

1. Pre-push checks: format, type check, lint and all unit/browser tests must pass.
2. After pushing, confirm the deployment actually finished. Check the Vercel deployment status for that exact commit (Vercel CLI/MCP) and wait until it is READY. If it ERRORS or gets stuck, read the build logs, fix the cause, push again and re-check. Do not just assume the auto-deploy worked.
3. Test the LIVE production URL (not only localhost) with a real browser (Playwright), at a mobile viewport (iPhone size) and in Arabic RTL:
   - the pages/screens I changed, plus the home screen and one exercise detail page as a regression check
   - images load (no broken images, no 404s), text isn't cut off or reversed, buttons work
   - no errors in the browser console or failed network requests
   - the feature I asked for works end to end
4. Look at the screenshots yourself and compare against what I asked for. Fix anything wrong before reporting.
5. Final report, short: the commit, the live URL, what you tested, and what you could NOT test (for example, a real iPhone, push notifications, or anything needing my login). Never write "done" or "works" for something you didn't actually verify. If a check fails or is skipped, say so plainly.
