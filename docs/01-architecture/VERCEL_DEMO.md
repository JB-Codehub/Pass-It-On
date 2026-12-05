# Vercel demo deployment

CI runs lint, TypeScript, both builds, unit tests, isolated PostgreSQL integration tests, and Chromium BDD. The manual **Deploy Vercel demo** workflow runs CI again before applying migrations and deploying.

Create two dedicated demo projects in the same Vercel team. Use project roots `src/apps/api` (NestJS) and `src/apps/web` (Next.js). Enable access to files outside the Root Directory for the workspace lockfile and shared public assets. Use Node 24 and the default framework build settings. Configure a persistent `INVITATION_SHARE_KEY` with at least 32 random characters as a sensitive variable on the API project. Keep it stable across deployments to retain access to previously issued links. Set a stable HTTPS domain on the web project and enable HTTPS staff passkeys. Leave the API health endpoint reachable from the GitHub runner. If the project requires deployment protection, configure an approved bypass for the web-to-API calls and health check before deploying.

Set up the GitHub environment `vercel-demo` with `VERCEL_ORG_ID`, `VERCEL_API_PROJECT_ID`, `VERCEL_WEB_PROJECT_ID`, `DEMO_WEB_ORIGIN`, and `DEMO_API_ORIGIN` as variables. Add `VERCEL_TOKEN` and `DEMO_DATABASE_URL` as secrets. The database must be isolated from the existing production database. Demo deployments use the stable production domains of the two dedicated demo projects. They use the staging database and production-mode staff authentication. Seed accounts only through an explicitly approved demo setup.

Push to `codex/admin-publishing` to run CI. Set `DEMO_AUTO_DEPLOY` to `true` after adding the Vercel token to deploy on a passing push. The manual workflow is available when the workflow is present on the default branch. It migrates the demo database, deploys the API before the frontend, and checks API health and web login. Verify registration, staff passkeys and the posting workflow over HTTPS. Vercel Functions impose request size limits. Validate media uploads on that host before relying on them for a public launch.

The project production release requires its existing recovery, authorization and security checks.
