# Pass It On — Development roadmap

**Version:** 1.0 | **Date:** 25 November 2026 | **Status:** Working baseline — owner review required

## Implementation roadmap

Dependencies are introduced only when needed. Each phase is a learning and verification milestone, not a completed feature.

### Phase 1 – Project foundation
- [ ] Development environment setup
- [ ] GitHub repository initialization
- [ ] pnpm workspace setup
- [ ] NestJS initialization
- [ ] Next.js initialization
- [ ] TypeScript configuration
- [ ] ESLint and Prettier
- [ ] Shared configurations
- [ ] Basic frontend and backend execution

### Phase 2 – Core backend engineering
- [ ] Environment configuration
- [ ] Infisical integration
- [ ] Dependency injection
- [ ] Request context and AsyncLocalStorage
- [ ] Trace and correlation IDs
- [ ] Structured Pino logging
- [ ] Global exception handling
- [ ] Response interceptors
- [ ] DTO validation
- [ ] Swagger and API versioning
- [ ] Health endpoints

### Phase 3 – Database engineering
- [ ] Neon PostgreSQL setup
- [ ] Database roles and permissions
- [ ] Connection pooling
- [ ] Custom query executor
- [ ] Named parameterized queries
- [ ] Slow-query monitoring
- [ ] Repository pattern
- [ ] Transaction manager
- [ ] Unit of Work
- [ ] Migration runner
- [ ] Database integration testing

### Phase 4 – Frontend foundation
- [ ] Next.js routing and layouts
- [ ] Design tokens and branding
- [ ] Reusable UI components
- [ ] TanStack Query
- [ ] Redux Toolkit
- [ ] API client
- [ ] Form validation
- [ ] Error and loading states
- [ ] Responsive layouts
- [ ] PWA setup

### Phase 5 – Identity and security
- [ ] Supabase Auth setup
- [ ] Identity provider adapter
- [ ] JWT verification
- [ ] Authentication guards
- [ ] Application user mapping
- [ ] Roles and permissions
- [ ] RBAC and ABAC
- [ ] Super Admin provisioning
- [ ] Admin MFA
- [ ] Login and logout

### Phase 6 – Super Admin
- [ ] Super Admin dashboard
- [ ] Community creation
- [ ] Community configuration
- [ ] Community admin assignment
- [ ] Activation and suspension
- [ ] Audit history

### Phase 7 – Resident onboarding
- [ ] Invitation and QR generation
- [ ] Phone OTP
- [ ] Resident profile
- [ ] Membership approval
- [ ] Community switching
- [ ] Membership renewal and suspension

### Phase 8 – Marketplace
- [ ] Cloudflare R2 storage adapter
- [ ] Media upload and processing
- [ ] Categories and attributes
- [ ] Listing creation
- [ ] Listing revisions
- [ ] Manual moderation
- [ ] Marketplace feed
- [ ] Search and filters
- [ ] Favorites

### Phase 9 – Communication
- [ ] Conversation database design
- [ ] Socket.IO configuration
- [ ] Private messaging
- [ ] Message persistence
- [ ] Unread messages
- [ ] Reconnect recovery
- [ ] Availability settings

### Phase 10 – Transactions
- [ ] Idempotency and outbox
- [ ] Offers and counteroffers
- [ ] Appointment scheduling
- [ ] Reservation locking
- [ ] Deal state machine
- [ ] Cash and handover confirmation
- [ ] Cancellation and expiry
- [ ] Dispute handling
- [ ] Concurrency testing

### Phase 11 – Operations
- [ ] PostgreSQL job worker
- [ ] Notifications
- [ ] Web Push and VAPID
- [ ] Support cases
- [ ] Reports
- [ ] Community Admin dashboard
- [ ] Analytics

### Phase 12 – Commercial features
- [ ] External providers
- [ ] Broker verification
- [ ] Reuse permissions
- [ ] Provider moderation
- [ ] Commercial enquiries
- [ ] Service requests

### Phase 13 – Production engineering
- [ ] Security review
- [ ] Performance testing
- [ ] Sentry monitoring
- [ ] GitHub Actions
- [ ] Staging deployment
- [ ] Production deployment
- [ ] Backup and recovery
- [ ] Release acceptance

## PIO-001: first hands-on exercise
Verify Node.js, npm, pnpm and Git versions; inspect git status and current branch. Preserve uncommitted work. On Windows, use PowerShell and VS Code (assumption from source).

```powershell
node --version
npm --version
pnpm --version
git --version
git status
git branch --show-current
```

Then create feature/PIO-001-foundation, initialize root package.json and pnpm-workspace.yaml (apps/*, packages/*), scaffold NestJS and Next.js using CLI, name packages @pio/api and @pio/web, install dependencies at root. Configure backend port 3001; frontend 3000. Verify both run; adjust starter tests; inspect staged changes and commit. CLI flags/version compatibility must be checked on your machine.

## Definition of done per lesson
Understand problem and execution lifecycle; design responsibilities; write code manually; run and debug; test success and failures; review security and performance; commit verified changes. AI provides explanations, code review and bounded examples, not autonomous implementation. First complete vertical feature: community creation.

## Initial workspace
```text
pass-it-on/
  apps/api/
  apps/web/
  packages/
  database/
  docs/
  scripts/
  tests/
  .gitignore
  README.md
  package.json
  pnpm-workspace.yaml
```
No repository inspection or commands have been executed on the owner's machine.
