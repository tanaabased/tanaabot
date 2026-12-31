---
name: tanaabot-skill-author
description: Create, review, normalize or validate Tanaabot skills with Canon while preserving Tanaabot names, branding and packaging.
license: MIT
metadata:
  type: operation
  org: tanaab
  owner: tanaab
  tags: [skills, discovery]
  status: needs-review
  openclaw:
    emoji: '🛠️'
    homepage: https://github.com/tanaabased/tanaabot/tree/main/skills/skill-author
    requires:
      bins: [bun]
---

<!--
model-template: skill-operation.md.mtpl.txt
model-template-partials: [skill-packaged-execution.md.mtpl.txt, skill-output.md.mtpl.txt]
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

# Tanaabot Skill Author

## Modes

| Mode        | Effect                                                | Instructions                  |
| ----------- | ----------------------------------------------------- | ----------------------------- |
| `write`     | Create or update the requested Tanaabot skill.        | [Workflow](#workflow)         |
| `review`    | Check the skill and its callers without edits.        | [Workflow](#workflow)         |
| `normalize` | Review, then apply and verify authorized corrections. | [Workflow](#workflow)         |
| `validate`  | Check existing files without edits.                   | [Verification](#verification) |

Use `preview` with write or normalize to show proposed changes without writing.

## Target and inputs

Use the requested Tanaabot checkout, skill directory and intended behavior. Follow other
projects' own authoring guidance. Read `tanaabot-voice` from the same Tanaabot revision
before writing prose. Use normal sentence capitalization.

## Workflow

### Resolve Canon

1. Locate `tanaab-skill-advisor` in the host catalog, allowing plugin qualification.
   Read its full instructions and the primary guide it selects by the target's job.
   Resolve guides, templates and scripts from that same installation. For reader-only
   access, follow the advisor's **Packaged Command Execution** instructions, including
   verification against `runtime-files.json`.
2. From the target repository, set `validator` to the absolute path of the advisor's
   `scripts/validate-skill.js`. Check `bun --no-install "$validator" --help` for the
   options below before editing. Use the advisor's corresponding mode for writing,
   review or normalization. For validation alone, proceed to [Verification](#verification).
3. Invoke `tanaab-render-model-template` before creating or refreshing a file from the
   selected guide's type template, `readme.md.mtpl.txt` with its skill layout or
   `openai.yaml.mtpl.txt`. Follow the guide for any additional files. Keep local choices
   on updates. Do not copy Canon's authoring tools or standards into this plugin.

### Execute the requested mode

- Keep a single canonical `skills/<slug>/` tree. Use `tanaabot-<slug>` in frontmatter and
  `$tanaabot-<slug>` in the default prompt. Use `metadata.org: tanaab` for the publisher.
  Choose the current type, editorial status, tags and emoji for the job. Preserve assigned
  ownership and host requirements. Set the homepage to the skill directory on
  `https://github.com/tanaabased/tanaabot/tree/main/skills/`.
- Use the same base title throughout. For example, link **Instruction Sync** in
  `INVENTORY.md`, and use **Tanaabot Instruction Sync** for the H1 and
  `interface.display_name`. Update affected callers and keep the inventory sorted.
- Set `brand_color` to `#00ebfd`. Copy the repository's `assets/composer-icon.svg` and
  `assets/icon-large.png` as regular files into the skill's `assets/`. Use
  `./assets/composer-icon.svg` and `./assets/icon-large.png` for the small and large icons.
  Reserve the circle PNG for the profile avatar.

## Verification

Resolve Canon first. Set `target` to the absolute skill directory. Run this read-only check
from the project root for each changed skill. For a preview, inspect the proposed result
without writing it or claiming it passed the command.

```sh
bun --no-install "$validator" --skill-dir "$target" --org tanaab --namespace tanaabot --container codex-plugin
```

Require `status: ok` and review warnings and manual checks. Compare prompt, titles, homepage,
reading triggers and artwork with the intended behavior. Run the repository checks and verify
the extracted npm package contains the canonical tree and regular assets without checkout
dependencies. Test a matching request and a near miss separately from structural validation.

## Failure handling

Stop affected changes if a required skill, guide, command, option or integrity check is
unavailable or fails. Report what needs attention. Inspect partial edits before resuming.
Keep validation read-only and respect separate commit, publication and installation permissions.

## Output

<!-- model-template-partial: skill-output.md.mtpl.txt -->

Report the affected skills, proposed or actual changes, validation findings and any remaining
action in chat. Distinguish package checks from live discovery and instruction-following trials.

<!-- /model-template-partial -->
