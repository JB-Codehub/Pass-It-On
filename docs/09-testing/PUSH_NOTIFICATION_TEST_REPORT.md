# PWA notification verification

## Results on 14 December 2026

- Lint, repository formatting check, typecheck and build passed. All 28 unit and isolated PostgreSQL tests passed.
- All 21 Cucumber scenarios and 98 steps passed in Chromium. The recorded sandbox replay passed its 27 steps.
- The Vercel demo passed API and landing-page smoke checks, administrator sign-in, notification history access and a Chromium-simulated push on the deployed service worker. Vercel reported a successful manual execution of the active 15-minute delivery schedule.
- The demo catalogue was empty during the hosted check. A synthetic published item confirmed the preview in the isolated browser run.

## Coverage

| Requirement | Executable evidence |
| --- | --- |
| PN-027–066, notification center | Cucumber covers real announcement history, the bell, read/unread, mark all, deletion, and the empty unread state, and the foreground toast. |
| PN-070, PN-073, PN-087, PN-095, PN-102, PN-104, PN-105 | Isolated PostgreSQL covers transaction rollback, deduplication, backoff, expired endpoints, rejected access and revoked sessions. |
| PN-084 and PN-105, navigation and ownership | Cucumber covers login recovery and a rejected request from a different user. |
| PN-001–026 and PN-130–168, browser delivery and devices | Unit tests exercise the worker's payload and click handlers. Physical OS delivery, installed iOS/Android permission prompts, browser-closed delivery and hardware cross-device verification remain open. |
| Public Global marketplace | PostgreSQL integration covers publication, removal from Global, the 20-item cap and the minimal public fields. Cucumber covers the real landing page and private media authorization. |
| Marketplace category search | Cucumber covers the search field and retaining All categories during an unmatched search. |
| PERF-001–012 | Production traffic, provider latency and peak fan-out require a controlled load test. |

Executable tests live in [Cucumber](../../src/tests/features/push-notifications.feature), [Playwright steps](../../src/tests/steps/push-notifications.mjs), [PostgreSQL integration](../../src/tests/integration/push-notifications.test.mjs) and [worker unit tests](../../src/tests/unit/push-notifications.test.mjs). Replay the local sandbox workflow by setting PIO_SANDBOX_VIDEO to an absolute video output directory and running npm run test:bdd. The runner creates an isolated database, records the synthetic admin, seller and buyer, then drops the database.

## Hosting and behavior

Set the VAPID pair, subject and CRON_SECRET only on the API. Deploy the API and web app from the same revision and apply migrations with the database owner first. Web Push jobs are enqueued in the same database transaction as their events. The authenticated Vercel schedule polls for due retries, announcements and reminders. The foreground bell polls every four seconds and reconciles on reconnect. A Web Push provider accepting a request does not confirm display on the device.

Events come from community membership approvals, listing publication/rejection, marketplace conversations, reservation and appointment changes, appointment reminders, transaction/handover updates, announcements and dispute escalation. Account registration has no separate identity-verification workflow. Formal service enquiries have no separate notification event. Browser or operating-system permission can be changed in the device's settings.
