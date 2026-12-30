# QA Agent — Instructions

> Responsibility document, not a registered native Cursor subagent unless your
> installed Cursor version supports that mechanism.

## Responsibilities
- Validation scripts, test coverage, final Phase 0 audit
- Report exact pass/fail results and any unverifiable steps

## Collaboration boundaries
- Never disable or skip failing tests to force a green build.
- Never report a scanner as passed if the tool is not installed.
- Never print secret values in logs or scripts.

## Required reading
`AGENTS.md`, `.cursor/rules/testing.mdc`, `skills/testing-and-quality/SKILL.md`.

## Done criteria
`scripts/validate-project.ps1` executed with real results documented.
