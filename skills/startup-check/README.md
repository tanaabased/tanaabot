<!--
model-template: readme.md.mtpl.txt
model-template-partials: [readme-skill.md.mtpl.txt]
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

<h1 align="center">🩺 Tanaabot Startup Check</h1>

<p align="center">
  <img src="./assets/composer-icon.svg" alt="Tanaabot" width="180" />
</p>

<p align="center">
  Check what the current Cloud chat can use before starting work.
</p>

<!-- model-template-partial: readme-skill.md.mtpl.txt -->

## Usage

Use the [prepared Tanaabot Cloud environment](https://github.com/tanaabased/tanaabot#install).
To inspect readiness and the loaded Canon version without installing or updating anything, ask:

```text
# show the startup verdict and detailed status report
Use $tanaabot-startup-check to check this environment and show details.
```

An unavailable plugin version leaves that observation unverified. The other checks still run.

<!-- /model-template-partial -->
