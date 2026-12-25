# Kitto reader release

## Staging

Use an isolated Supabase project and bot for live integration tests. Confirm that the target has the base tables in supabase/schema.sql and the Telegram login migration. Apply pending migrations once in order through 202612240004. The contact migration also belongs to the earlier profile change. The reader tables depend on text account IDs and the existing exchange statuses. Check existing access policies on the base tables separately before release.

Set CRON_SECRET only in the server environment. Keep the existing server-only bot token, webhook secret, and Supabase service credentials. Vercel invokes the notification endpoint daily at 05:00 UTC. The production login setup registers callback_query on the existing webhook during Telegram login. Do not point a staging bot at production.

## Checks

- Run node tests/reader.cjs and node tests/reader-db.mjs with @electric-sql/pglite available in the test environment.
- Run npm run lint, npx tsc --noEmit and npm run build. Start the production build locally. Pass its port to tests/reader_mobile.py, tests/reader_delivery.py and tests/mobile_bottom.py using Python Playwright and Chromium.
- With two consenting staging accounts, add matching titles and wishlists, verify the pair under Istaklar, bookmark and remove a listing, verify sort order, send a message, accept a temporary proposal once, then confirm both book statuses and due dates. Test blocking, unblocking, reports and a review after completion. Test login after a Telegram username change.
- Verify bot delivery, callbacks, scheduling and retries with the staging bot. Check the notification queue for pending rows with attempts >= 5. Each dispatch claims up to 20 entries. The queue uses delivery leases and retries, so a send followed by a database failure can cause a duplicate. Open-ended loans do not receive date reminders.
- Check the installation flow on Android and iOS. Only the offline explanation works without a network. Confirm ISBN lookup with Open Library.

## Data and operations

Reading progress, searches and recently viewed titles are per account in this browser. Bookmark popularity counts authenticated saves recorded after migration. Existing device bookmarks are not uploaded retroactively. Reports are reviewed in public.reader_reports by authorized moderators. The structured notification queue contains references, not chat text. No live credentials belong in git.
