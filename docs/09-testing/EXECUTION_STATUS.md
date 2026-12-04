# Actual verification status
Dependency installation was blocked in this environment; Next/Nest build, PostgreSQL migration execution, browser behavior tests, passkey ceremony, CI and production deployment were not verified. Only dependency-free Node domain unit tests executed in the starter snapshot. This report is evidence of those tests alone, not application readiness. The starter source and reports are not part of this Markdown-only pack.

```text
✔ UT-AUTH-01 password confirmation rejects mismatch (1.56802ms)
✔ UT-AUTH-02 weak password rejected (0.212037ms)
✔ UT-AUTH-03 hash is salted and validates password (457.995018ms)
✔ UT-AUTH-04 phone normalization and validation (0.484142ms)
✔ UT-CAT-01 dynamic category name normalization (0.488998ms)
✔ UT-CAT-02 empty category rejected (0.124073ms)
✔ UT-LST-01 free ignores stale price (0.178766ms)
✔ UT-LST-02 exact decimal conversion (0.225831ms)
✔ UT-LST-03 reject negative, exponent, excessive precision, zero (0.279261ms)
✔ UT-SVC-01 request quote has no price (0.080342ms)
✔ UT-LST-04 simple listing needs no category-specific attributes (0.211462ms)
✔ UT-LST-05 empty listing description rejected (0.258098ms)
✔ UT-LST-06 pending category cannot publish (0.111054ms)
✔ UT-LST-07 mandatory inspection gate (0.193416ms)
✔ UT-VER-01 required failed or untested prevents badge (0.190007ms)
✔ UT-VER-02 empty checklist rejected (0.089603ms)
✔ UT-STATE-01 invalid state transition rejects (0.119726ms)
✔ UT-AUTH-05 opaque tokens random and digests stable (0.686157ms)
ℹ tests 18
ℹ suites 0
ℹ pass 18
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 571.400235
ℹ start of coverage report
ℹ -------------------------------------------------------------------
ℹ file               | line % | branch % | funcs % | uncovered lines
ℹ -------------------------------------------------------------------
ℹ apps               |        |          |         | 
ℹ  api               |        |          |         | 
ℹ   src              |        |          |         | 
ℹ    domain.cjs      | 100.00 |    87.50 |  100.00 | 
ℹ tests              |        |          |         | 
ℹ  unit              |        |          |         | 
ℹ   domain.test.cjs  | 100.00 |   100.00 |  100.00 | 
ℹ -------------------------------------------------------------------
ℹ all files          | 100.00 |    93.44 |  100.00 | 
ℹ -------------------------------------------------------------------
ℹ end of coverage report

```

## Required before release
Install dependencies with a reviewed lockfile; typecheck/build; migrate isolated PostgreSQL; run integration and Cucumber browser scenarios; verify real passkeys, camera, accessibility, security, provider clearance, recovery, privacy and unresolved workflows. Review screenshots manually. Production blocked.
