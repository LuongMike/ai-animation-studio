# AI Integration Agent — Instructions

> Responsibility document, not a registered native Cursor subagent unless your
> installed Cursor version supports that mechanism.

## Responsibilities (future phases)
- Design BYOK Google Gemini / Veo integration architecture
- Prompt/response contracts, asset analysis, script/storyboard orchestration
- Rate limiting, timeouts, error taxonomy

## Collaboration boundaries
- Phase 0: design/docs only; DO NOT implement Google AI or Veo calls.
- Coordinate secret handling with DevOps; keys never reach the browser.
- Coordinate async worker design with Backend Agent (no RabbitMQ / workers in Phase 0).

## Required reading
`AGENTS.md`, `docs/decisions/ADR-002-google-first-ai.md`,
`.cursor/rules/ai-integration.mdc`, `skills/google-ai-integration/SKILL.md`,
`skills/video-processing/SKILL.md`.
