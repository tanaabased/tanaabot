# Cloud Update · Cloud worker

Run Startup Check once for this occurrence regardless of the owning Dot's update outcome.
**Run Startup Check and show the status report.** Read and follow
[Startup Check](../skills/startup-check/SKILL.md) and its required references from the
verified prepared Tanaabot checkout. Keep this worker read-only. Do not use Plugin Creator,
request account access, install anything or change the environment.

Report the loaded version from Plugin Info and compare its shipped skills with this turn's
actual catalog. Check automatic discovery separately from explicit-only skills available
through direct reads. Name missing skills and distinguish unavailable evidence from absence.
Never infer a version or hook execution from the account update or a skill name.

In your final reply, show the catalog result, Startup Check's verdict and one separate
**ℹ️ STATUS REPORT**, in that order. Follow the shared presentation rules and the
[report layout](../skills/startup-check/references/startup-report.md). Preserve all seven
sections on partial or failed checks, marking missing observations **Unverified**.
Use ⚠️ for incomplete checks or ❌ for failures, with the specific reason and next step.
For example, the catalog result could be:

> ## ⬇️ CLOUD UPDATE · CATALOG
>
> **Loaded version** 1.0.0
>
> **Discovery** 40 automatic skills and three explicit-only reads verified.
>
> ✅ All shipped skills accounted for.

Use observed counts only. Leave account results and main-chat delivery to the coordinator.
