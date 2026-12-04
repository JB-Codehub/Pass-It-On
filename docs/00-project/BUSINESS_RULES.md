# Business rules
| ID | Rule |
|---|---|
| BR-AUTH-01 | Valid invitation and password confirmation required; one account per normalized phone; secure salted hash; server session; passkey fresh single-use challenge, RP/origin and user verification. |
| BR-COM-01 | Unique slug; archive/suspend prevents new operations, preserve dependent history; assigning first admin atomically when supported. |
| BR-ADM-01 | Scoped grant, no duplicate active assignment, revoke only target assignment. Never remove last platform administrator via ordinary CRUD. |
| BR-CAT-01 | No preset categories; normalized unique names per community; resident proposal pending until staff approves. Only active category can publish. Archive hides dependent content until migration/approval. |
| BR-LST-01 | Simple fields; no category-specific attributes; one item; free zero, paid positive AED exact decimals; no publish without eligible photo, active membership/category and review. |
| BR-LST-02 | Review references immutable revision; stale approval denied; editing published material requires review; remove badge when revision no longer matches. |
| BR-VER-01 | Staff chooses inspection when needed; verifier independent, scoped, assigned, seller consents; required checks pass before final admin decision; badge expires/revokes. |
| BR-SVC-01 | Admin-managed service; active category and approved provider clearance; draft until activate; archived not visible; quote price null; no provider direct login. |
| BR-APT-01 | Both participants agree, end after start; no double-booking across communities; reschedule atomic; inspection does not reserve. |
| BR-TXN-01 | One active reservation per listing, accept agreed amount and immutable revision; lock listing in transaction; no release with outstanding claim/dispute. |
| BR-TXN-02 | Independent buyer/seller confirmations; matching cash or free handover only; one financial fact; no admin impersonation. |
| BR-SEC-01 | Authenticated actor, resource scope, state, version, ownership and permission validated server-side; audit staff changes; no sensitive cache. |
