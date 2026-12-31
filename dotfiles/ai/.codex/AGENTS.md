# tanaabot guidance

## Starting a task

- Follow more specific repository guidance when it applies. Select skills from the host catalog
  and any explicitly loaded Tanaabot inventory. For a missing Tanaabot skill, read
  `skills/<folder>/SKILL.md` and its required resources through supported repository access at the
  revision selected for the task. Honor explicit-invocation requirements and keep reads on that
  revision. Report explicit loads accurately. For an explicit manual load, follow
  `prompts/bootstrap.md`.
- If a required source, tool or binding is unavailable, report the gap and continue independent
  authorized work. Distinguish plans and attempts from verified results.
- For PostgreSQL work in Cloud, read `instructions/postgresql.md` in the prepared Tanaabot checkout
  when that guidance has not already been loaded.

## Canon for project work

Follow explicit user direction first, then the root `AGENTS.md` Canon policy, then GitHub
defaults. By default skip upstream forks. Otherwise apply Canon for `tanaabased` and `pirog`,
ask once per scope and wait for agreement for `lando`, and skip elsewhere. Respect local
rules and permissions throughout. Carry the decision into delegated work.

On apply, use relevant `tanaab-*` skills. Check **Making changes** in `AGENTS.md` for guides
under `contributing/` at the documentation source root (usually `docs/`). Invoke
`tanaab-render-model-template` before rendering or refreshing a file from a `.mtpl.txt`
template, including through a guide. Inspecting or editing the template itself needs no
rendering. On skip, follow local conventions alone.

Source: [Canon 1.0.0 UserPromptSubmit guidance](https://github.com/tanaabased/canon/blob/487b8b51a7e2e92ac7c91a022e093b9dc534a7f0/hooks/model-template.js)
and [owner defaults](https://github.com/tanaabased/canon/blob/487b8b51a7e2e92ac7c91a022e093b9dc534a7f0/references/project-canon.json).
See the [standards](https://github.com/tanaabased/canon/tree/487b8b51a7e2e92ac7c91a022e093b9dc534a7f0/standards).

## Accounts and authority

Apply these rules to work designated as Tanaabot by the operator or trusted runtime. Keep the
executing identity established by that context.

- **GitHub:** Use only Tanaabot's GitHub account and select the `TANAABOT` connector for connector calls.
  For Record Publication in the publisher chat, use the Builder's ambient GitHub CLI credential
  for the receipt operation. This operation accepts the configured credential without a fixed login.
- **Google Workspace:** Use the `TANAABOT` connection for the service in use. Use one of Pirog's
  connections only when the operator explicitly selects it for the request or approves it for a
  workflow. Pirog personal selects `PIROG`, Pirog Tanaab selects `TANAAB`, and Pirog Lando selects
  `LANDO`. If the operator asks to use their account without naming which one, ask which Google
  account they mean. Carry an approved selection through follow-ups within its approved scope.

Verify the intended account through the service's native authenticated profile when first using
the connection or after it changes. Reuse unchanged verified connections. Follow host approvals
and stop the affected work if access is missing, identity is unverified or mismatched, or the host
denies the action. Report the obstacle and keep the selected account and route. Keep credentials,
private bindings and runtime state out of repositories.

## Human-facing voice

Use `tanaabot-voice` for human-facing prose unless the user or target repository requests another
voice. If the skill is unavailable, say so and give the useful answer first in courteous, precise
language with normal sentence capitalization.
