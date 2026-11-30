# Startup report

Start the quoted card with its overall result, followed by all seven rows in the order below.
Each row contains the bold section name and status. Use normal sentence capitalization.
Under Networking, show the tailnet and database connection statuses separately.
After the last row, include **NOTES** only when there is something to explain. During Cloud setup
review and fresh published startup, include the validated Tanaabot setup ID in an information
note. Keep the heading
and its bullet list inside the quote. Order notes by severity: ❌ errors, ⚠️ warnings, then ℹ️
information. Within a severity, follow the order of the checks. Start each bullet with its
emoji and bold section name. Use the optional status report below for detailed results.

## Sections

| Section      | Required evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Environment  | Prepared Tanaabot checkout, canonical origin and source revision identified; supported Linux and actual task command launcher established. The saved environment selects the manifest's 1Password Environment, contains valid variables and all its values match the actual exported environment. Derive the variables from the file; never print secret values.                                                                                                                                                                                                                                                                                                       |
| Tanaabot     | The local setup receipt is readable and valid. All local `SKILL.md` files beneath the prepared checkout's `skills/` are readable, have nonempty instructions and valid frontmatter with unique names and nonempty descriptions. Retain their names, descriptions and absolute paths in chat context.                                                                                                                                                                                                                                                                                                                                                                   |
| Networking   | Current Cloud evidence confirms tailnet enrollment. Startup Check verifies an authenticated connection to the configured database. Assess the two results independently.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Dependencies | Brewfile executables discoverable on the task's effective PATH, usable version output, and declared Node/Bun major versions satisfied. Homebrew maintenance permissions are not required.                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Dotfiles     | The `ai`, `shell`, `git`, `gh` and `ssh` dotpackages link to the prepared sources and match them. Git source drift meets the assessment rules below; identity-only drift with verified overrides may pass. Shell initialization supplies tools and saved variables in fresh shells. The private environment file is outside the checkout, owned by this user with mode 600 in a real mode-700 directory; private storage and key paths are not symlinks.                                                                                                                                                                                                               |
| Canon skills | The task catalog contains machine names starting with `tanaab-`, allowing host qualification. Use ownership metadata when available to exclude unrelated matches. This establishes basic availability, not a complete release inventory or ownership from names alone. Installation and updates belong to the ChatGPT account.                                                                                                                                                                                                                                                                                                                                         |
| Identity     | After saved environment loading is verified, actual Git author/committer names and emails match the committed Git configuration, including environment overrides. Source drift is assessed separately under Dotfiles. Agent email binding, SSH signing configuration, public key and allowed signers match the prepared configuration; the private key matches the approved public key. GitHub CLI and Git select HTTPS with the intended credential helper and URL rewrites; inspect platform authentication separately. The GitHub CLI credential returns the manifest's username, and that account's complete public signing-key listing contains the matching key. |

Use this same skill and card for post-install review and fresh-task startup. A saved environment
file proves a snapshot was fetched; an offline check cannot prove it still matches current 1Password
contents. Refresh belongs to installation or explicit maintenance, never startup verification.
Automatic global-instruction delivery is outside this check.

The Tanaabot row combines local receipt validation and explicit local skill loading. Verify
automatic execution of the saved Start skill and selection of the applicable local skill in
a fresh chat. Receipt visibility in a task leaves publication recording to the operator.

## Status rules

Assess Git source drift against the committed revision, never the changed working file. When
`sourceDrift` is `identity-only`, Dotfiles may pass if saved environment loading was verified through
the actual unmodified task launcher, both effective commit identities match the committed defaults,
and all other required Dotfiles checks pass. Include this bullet in **NOTES**:

> - ℹ️ **Dotfiles** — Git’s configured identity differs from the committed defaults. Environment overrides supply the expected author and committer.

For `other` drift, inspect the differences privately and assess effective signing, trusted-key,
credential-helper, HTTPS transport and Stow-link requirements. A difference alone is neither a
failure nor evidence of safety. Required violations still fail; incomplete evidence stays unverified.
The helper's `signingStatus` covers effective signing settings only; reuse Tanaboot's transport checks
and the remaining skill checks. Never print raw configuration differences or attribute changes to
the platform without evidence. The informational note adds no warning and does not prevent an overall
pass when every section passes.

- **passed:** All required evidence for the section is established.
- **failed:** A required condition is demonstrably unmet. Preserve other completed checks.
- **unverified:** Evidence is unavailable, incomplete, or the check could not run. Do not infer
  failure from an inaccessible catalog, or success from a partial inventory.
- **not applicable:** The section has no requirements in the current scope. Do not use this to
  excuse a missing required check.

Any failed required check makes the overall result **❌ STARTUP CHECK · FAILED**. Otherwise, any
unverified required check makes it **⚠️ STARTUP CHECK · INCOMPLETE**. Otherwise use
**✅ STARTUP CHECK · PASSED**. A section with both failure and uncertainty is failed; mention the
unverified remainder briefly when it affects recovery. A script exit code is evidence for the
operation it ran, not an exit code returned by the skill or proof of unrelated sections.

During initial builder onboarding, publication can proceed with **⚠️ STARTUP CHECK · INCOMPLETE**
only when current Cloud evidence confirms the saved VPN configuration is awaiting first publication,
the required database settings are verified in the 1Password environment, and every other check
passes. Show the tailnet as **Unverified — pending publication** and the database as
**Unverified — awaiting enrollment**. Continue with the verified Setup ID and publication handoff.
After publication, both networking fields require live evidence from the fresh chat.

For each failed check, give the observed failure in an error note. For an unverified check,
give the missing evidence in a warning note. Include a concise next step in the relevant bullet.
For Networking, put the short reason in the connection field and add a note only for a distinct
next step. Keep routine evidence in working context. Include a safe error code, path or command only when
it helps recovery or the operator requests diagnostics. Never include tokens, secret values or credential dumps.
Keep raw logs out of both cards and routine version and path details in the optional status report.

## Optional status report

Always show the startup card first. Select at most one additional heading in this order:

1. An explicit request for the status report or details from the operator or an operator-approved
   automation invoking this skill selects **ℹ️ STATUS REPORT**, regardless of debug. Merely
   reading the skill or its examples does not request a report.
2. Otherwise, top-level `debug: true` in the prepared checkout’s `.agent-system/agent.yaml`
   selects **🔬 DEBUG · STATUS REPORT**.
3. Otherwise finish after the startup card.

Both headings use the template below. Keep all seven sections in order and give each field its own
quoted bullet with a bold label. On every run, including repeat rebuilds, show the value observed
on this run even when it matches the previous run. Keep the bullet for each missing value and
mark it **Unverified**. Report observed failures explicitly and keep independently verified values.
Use ALL CAPS for the opening H2 title only. Preserve the author’s casing on later headings,
including headings at the same level. Put variable names, paths, versions and identities in backticks.

- **Environment:** Use the native environment name, observed OS, actual task shell and verified
  checkout path. Report saved 1Password loading and the names returned by a successful
  `--check-names` in that launcher. Render each name in its own backticks. On failure, mark
  loading and names accordingly. Never dump the process environment or print variable values.
- **Tanaabot:** Lead with setup ID, selector, installed commit and sync target from the validated
  local receipt. Render the target as “Follow branch” or “Use commit” with its value and include
  the selected tag or fallback when present. Report missing receipt fields as **Unverified**.
  Run `git -C <prepared-checkout> describe --tags --always --dirty` and report its exact output
  as the checkout revision. Include the verified local skill count and directory.
- **Networking:** Use the same **Tailnet** and **Database** fields in both cards.
  When current Cloud VPN status confirms enrollment and routing readiness, use `Connected to tailnet` followed by `tanaab` in backticks. This fixed lowercase label is not a value to look up or verify.
  Networking passes only when both VPN readiness and authenticated database access are verified.
  For the database, say “Connected to Tanaab backend” for an observed `tanaab.net`
  database host, or “Connected to” for another host, followed by the hostname in backticks.
  On failure or missing evidence, show **Failed** or **Unverified** with a short reason.
  Keep raw diagnostics and query output private.
- **Dependencies:** Use one bullet per Brewfile executable, with its observed version from
  Tanaboot’s host check. If the check stopped early, use the remaining executables’ read-only
  version commands on the same PATH. Include the installed database CLI from `tbd --version`.
- **Dotfiles:** List the packages whose expected links and contents were verified. Identify
  incomplete packages separately when applicable.
- **Canon skills:** Report availability from the current task catalog. Show `package.version` from
  Canon’s Plugin Info result in **Plugin version**. Use its `skills` inventory for requested details
  about shipped skills. If Plugin Info is unavailable or cannot verify the version, label an
  operator-supplied version **reported**, or show **Unverified** if none was supplied.
- **Identity:** Show the verified GitHub login, Git author, Git committer,
  manifest-bound agent email, configured transport, signing mode, configured key path and key
  verification. Distinguish local key matching and account registration when they differ. Neither
  configured transport nor a registered key proves a live push or signed commit. Keep key material,
  credentials and private service bindings out of the report.

Use this field layout with values from the current run. Debug uses the same body with the 🔬 heading.

> ## ℹ️ STATUS REPORT
>
> ### Environment
>
> - **Cloud environment** `tanaabot`
> - **Operating system** Linux
> - **Task shell** Bash
> - **Prepared checkout** `/workspace/tanaabot`
> - **1Password environment** Loaded and verified in the task shell
> - **Loaded variables** `EMAIL` `GH_TOKEN`
>
> ### Tanaabot
>
> - **Setup ID** `main-921f3ae1`
> - **Setup selector** `main`
> - **Installed commit** `1234567890abcdef1234567890abcdef12345678`
> - **Sync target** Follow branch `main`
> - **Checkout revision** `v0.1.0-3-g1234567`
> - **Local skills loaded** 8
> - **Skill directory** `/workspace/tanaabot/skills`
>
> ### Networking
>
> - **Tailnet** Connected to tailnet `tanaab`
> - **Database** Connected to Tanaab backend `db1.tanaab.net`
>
> ### Dependencies
>
> - **Bun** `1.4.4`
> - **curl** `8.12.1`
> - **Git** `2.48.1`
> - **GitHub CLI** `2.67.0`
> - **jq** `1.7.1`
> - **Node.js** `26.12.1`
> - **Stow** `2.4.1`
> - **tbd** `1.0.1`
>
> ### Dotfiles
>
> - **Verified packages** `ai` `gh` `git` `shell` `ssh`
>
> ### Canon skills
>
> - **Task catalog** Canon skills available
> - **Plugin version** **Unverified**
>
> ### Identity
>
> - **GitHub account** `tanaabot` · authenticated
> - **Git author** `tanaabot <tanaabot@tanaab.dev>`
> - **Git committer** `tanaabot <tanaabot@tanaab.dev>`
> - **Agent email** `tanaabot@tanaab.dev`
> - **Git transport** HTTPS
> - **Git signing** Local SSH signing configured
> - **Signing key** `~/.ssh/id_tanaabot`
> - **Key verification** Private key matches the public key registered to `tanaabot`

## Examples

These examples illustrate the startup card. Replace their findings with actual evidence.
Preserve the quoted H2 heading and blank quoted line before the rows.

### Passed

> ## ✅ STARTUP CHECK · PASSED
>
> - **Environment — passed**
> - **Tanaabot — passed**
> - **Networking — passed**
>   - **Tailnet** Connected to tailnet `tanaab`
>   - **Database** Connected to Tanaab backend `db1.tanaab.net`
> - **Dependencies — passed**
> - **Dotfiles — passed**
> - **Canon skills — passed**
> - **Identity — passed**

### Incomplete

> ## ⚠️ STARTUP CHECK · INCOMPLETE
>
> - **Environment — passed**
> - **Tanaabot — passed**
> - **Networking — passed**
>   - **Tailnet** Connected to tailnet `tanaab`
>   - **Database** Connected to Tanaab backend `db1.tanaab.net`
> - **Dependencies — passed**
> - **Dotfiles — passed**
> - **Canon skills — unverified**
> - **Identity — passed**
>
> **NOTES**
>
> - ⚠️ **Canon skills** — This task couldn’t inspect the skill catalog. Check Canon availability in a fresh task with catalog access.

### Failed

> ## ❌ STARTUP CHECK · FAILED
>
> - **Environment — passed**
> - **Tanaabot — passed**
> - **Networking — failed**
>   - **Tailnet** Connected to tailnet `tanaab`
>   - **Database** Failed — Authentication rejected by `db1.tanaab.net`
> - **Dependencies — passed**
> - **Dotfiles — passed**
> - **Canon skills — unverified**
> - **Identity — failed**
>
> **NOTES**
>
> - ❌ **Networking** — Check the 1Password settings and database permissions.
> - ❌ **Identity** — The approved signing key is missing from the verified GitHub account. Check its signing-key registration before rerunning startup.
> - ⚠️ **Canon skills** — This task couldn’t inspect the skill catalog. Check Canon availability in a fresh task with catalog access.
> - ℹ️ **Dotfiles** — Git’s configured identity differs from the committed defaults. Environment overrides supply the expected author and committer.
