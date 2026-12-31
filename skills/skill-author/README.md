<!--
model-template: readme.md.mtpl.txt
model-template-partials: [readme-skill.md.mtpl.txt]
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

<h1 align="center">🛠️ Tanaabot Skill Author</h1>

<p align="center">
  <img src="./assets/composer-icon.svg" alt="Tanaabot" width="180" />
</p>

<p align="center">
  Create or check a skill with Canon while keeping Tanaabot’s names, icons and package layout.
</p>

<!-- model-template-partial: readme-skill.md.mtpl.txt -->

## Modes

| Mode        | What it does                                       |
| ----------- | -------------------------------------------------- |
| `write`     | Create or update a skill and its companion files.  |
| `review`    | Report findings and recommendations without edits. |
| `normalize` | Review and apply authorized corrections.           |
| `validate`  | Check the existing files without editing them.     |

Add `preview` to write or normalize to see the proposed changes first.

## Usage

[Set up Tanaabot and Canon](https://github.com/tanaabased/tanaabot#prerequisites).
Use a Codex chat with Bun and access to the target checkout. Try either prompt independently.

```text
# check an existing skill without edits
Use $tanaabot-skill-author to validate skills/skill-author.

# preview a new skill and its artwork
Use $tanaabot-skill-author to preview a skill that summarizes the last successful build.
```

<!-- /model-template-partial -->
