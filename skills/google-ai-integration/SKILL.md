# Google AI Integration

## Purpose
Define guardrails for the future BYOK Google Gemini / Veo integration.

## When to use
Designing or implementing AI-driven asset analysis, script/storyboard generation, or Veo video generation (Phase 1+ only).

## Architecture decisions
- **Google-first** (see `docs/decisions/ADR-002-google-first-ai.md`), with provider code isolated behind interfaces in `infrastructure`.
- BYOK: each user supplies their own API key; keys are never stored in browser storage or `NEXT_PUBLIC_*`.
- Google AI env placeholders in `.env.example` and `application.yml` are NOT required for Phase 0 startup.

## Implementation conventions
- Put external provider clients in `com.animationstudio.infrastructure`.
- Keep prompts, orchestration, and domain logic inside the owning `modules` package.
- Use explicit timeouts, bounded retries, and typed errors.

## Common mistakes
- Calling Gemini/Veo APIs in Phase 0 or making startup depend on `GOOGLE_AI_API_KEY`.
- Logging API keys or echoing them in error responses.
- Tightly coupling domain entities to Google SDK types.

## Practical checklist
- [ ] Confirm Phase 0 scope is not violated.
- [ ] Confirm no secret is logged or sent to the browser.
- [ ] Document any new env vars in `.env.example` and deployment docs.
