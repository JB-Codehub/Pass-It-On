# Traceability matrix
| Acceptance ID | Workflow | Evidence | Status |
|---|---|---|---|
| AC-COM-001 | Community CRUD/status/archive | ADMIN_LIFECYCLE Gherkin | Not run |
| AC-ADM-001 | Staff CRUD/status/revoke | ADMIN_LIFECYCLE Gherkin | Not run |
| AC-SVC-001 | Service CRUD/status/archive | ADMIN_LIFECYCLE Gherkin | Not run |
| AC-LST-001 | Draft, submit, approve and feed | RESIDENT_LISTING Gherkin | Not run |
| AC-CAT-001 | User suggests, admin approves | RESIDENT_LISTING Gherkin | Not run |
| AC-VER-001 | Inspect and award badge | RESIDENT_LISTING Gherkin | Not run |
| AC-AUTH-003 | Passkey lifecycle | REMAINING_PLANNED Gherkin | Planned |
| AC-APT-001 | Appointments | REMAINING_PLANNED Gherkin | Planned |
| AC-TXN-001/002 | Reservations and handover | REMAINING_PLANNED Gherkin | Planned |
| AC-SVC-002 | Service enquiry | REMAINING_PLANNED Gherkin | Planned |
| UT-* | Domain validation | EXECUTION_STATUS unit output | 18 passed |

Every individual page/form specifies additional acceptance IDs. Expand traceability to actual executable test IDs before feature approval. Do not mark them passed automatically.

| Registration coverage | Executable evidence |
|---|---|
| AC-FRM-001-01/02/03/04 | src/tests/unit/registration.test.mjs and src/tests/integration/registration.test.mjs |
| AC-UX-02-02/03/04, AC-UX-05-02/04, AC-UX-06-01 and pending access denial | src/tests/features/resident-registration.feature through Playwright |

| Acceptance ID | Executable evidence | Status |
|---|---|---|
| AC-ADM-SCOPE-01 | `src/tests/integration/portal.test.mjs`, `src/tests/features/portal.feature` through Playwright | Passed locally |
| AC-GLOBAL-01 | `src/tests/integration/portal.test.mjs`, `src/tests/features/portal.feature` through Playwright | Passed locally |
| AC-FRM-008 and AC-UX-48 (invite, role scope, directory and discard) | `src/tests/unit/portal.test.mjs`, `src/tests/integration/portal.test.mjs`, `src/tests/features/portal.feature` | Passed locally for the implemented flows |
| AC-FRM-010 (Community Admin grants) | `src/tests/integration/portal.test.mjs` covers scoped suspension, reactivation, revocation and stale requests | Passed locally for Community Admin grants |
| AC-STAFF-SELL-01–04 | `src/tests/unit/portal.test.mjs`, `src/tests/integration/portal.test.mjs`, `src/tests/features/portal.feature` | Staff scope, auto-approval, buyer contact, draft access and shared composer |
| AC-COM-EMPTY-01, AC-COM-FORM-01, AC-COM-QR-01 | `src/tests/features/admin-login.feature`, `src/tests/unit/portal.test.mjs`, `src/tests/integration/portal.test.mjs` | Empty scope, draft activation, invalid and duplicate input, same QR on reopen, revoke and reissue |
| AC-PROFILE-01–04 | `src/tests/unit/portal.test.mjs`, `src/tests/integration/portal.test.mjs`, `src/tests/features/portal.feature` | Profile validation, authorization, stale requests, password replacement and photo persistence/removal |
