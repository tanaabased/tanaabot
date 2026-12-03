# Cloud update

Verify Canon’s public npm release, then run Startup Check regardless of npm outcome. This
scheduled run is read-only except for temporary downloads. Do not access Plugin Creator, request
account authorization, install Canon, update any account plugin or change the Cloud environment.

## Verify npm latest

1. Resolve `dist-tags.latest` once from `https://registry.npmjs.org/@tanaab%2fcanon`. Use the
   matching entry in `versions` and confirm its package name is `@tanaab/canon` and its version
   exactly matches the tag. Require valid stable SemVer. Retain the exact version,
   `dist.tarball`, `dist.integrity` and optional `dist.shasum` from that entry. Do not substitute
   GitHub source, another tag or another version.
2. Download that exact tarball to temporary Cloud storage over HTTPS from the public npm
   registry without credentials. Do this even when the worker’s loaded version matches npm.
   Reject off-registry URLs or redirects. Do not install, extract or run anything from the archive.
3. Verify the downloaded bytes against `dist.integrity` using the strongest supported SRI
   algorithm declared in the metadata; compare the computed base64 digest with the expected
   digest for that algorithm. Also verify the hex SHA-1 digest against `dist.shasum` when present.
   Missing, malformed or unsupported integrity metadata never counts as verified. Treat a digest
   mismatch as failure. Remove temporary files after verification or failure.

## Run Startup Check independently

Run Startup Check once in this same worker for every npm outcome, including failure or missing
access. This scheduled task explicitly requests: **Run Startup Check and show the status report.**
Read and follow [Startup Check](../skills/startup-check/SKILL.md) and its required references
from the verified prepared Tanaabot checkout. Use its actual catalog observations to report Canon’s
loaded version. If it cannot verify that version, report **Unverified**. Never infer a loaded
version from npm metadata or use a catalog match as a substitute for tarball verification.

## Final worker reply

Report every invocation. Use the shared presentation rules and put exactly three items in your
final reply in this order: the Cloud Update outcome, Startup Check’s verdict, and one separate
**ℹ️ STATUS REPORT**. Do not put them in progress messages or tool output. Startup Check owns
its verdict and [report layout](../skills/startup-check/references/startup-report.md). When Startup
Check is unavailable or partial, retain the verdict and all six report sections, marking
unobserved findings **Unverified**.

Use these headings for the npm outcome:

- `## ⬇️ CLOUD UPDATE · VERIFIED` after successful tarball verification.
- `## ⚠️ CLOUD UPDATE · INCOMPLETE` when evidence or capability is unavailable.
- `## ❌ CLOUD UPDATE · FAILED` for an observed failure, such as a digest mismatch.

Include **npm release** (exact version if resolved), **Tarball integrity** (passed, failed or
unverified), and **Loaded Cloud catalog** (observed version or Unverified). When both versions
are known and differ, report the difference without treating it as a failed npm check or
claiming the catalog changed. On incomplete or failed outcomes, give one concrete next step.
Do not claim any account plugin was updated.

### Summary for tanaabot’s main chat (coordinator only)

Use the shared compact-card layout:

> **⬇️ CLOUD UPDATE**
>
> <npm verification outcome and any actionable Startup Check issue.>
>
> [Go to chat →](worker-url)
>
> <Exactly one contextual final status: ✅ verified outcome, ⚠️ incomplete outcome, or ❌ failed operation.>

Preserve verified npm results even when Startup Check fails or is incomplete, but do not report
unqualified success. Include the verified worker link when available; otherwise follow the shared
navigation fallback. Keep detailed results in the worker and never change the schedule.
