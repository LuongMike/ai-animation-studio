# ADR-002: Google-First AI with BYOK

- Status: Accepted (Phase 0 — design decision only)

- Context: The platform needs asset analysis, script/storyboard generation, and 2D video
  generation. Users want control over their own AI usage and costs.

## Decision
Use Google AI (Gemini for analysis/text, Veo for video) as the first provider, with
Bring-Your-Own-Key (BYOK) per user. Provider clients will be isolated behind interfaces
in `com.animationstudio.infrastructure` in future phases.

## Consequences
- Positive: no platform-owned AI billing burden; fast adoption of Google multimodal models.
- Positive: provider abstraction allows adding alternatives later.
- Negative: users must manage their own Google AI credentials and quotas.
- Phase 0 constraint: `GOOGLE_AI_API_KEY` / `GOOGLE_AI_MODEL` are placeholders only;
  no provider client exists and startup does not require credentials.
