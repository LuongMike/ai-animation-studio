# ADR-004: Platform-Owned AI Pipeline, User-Borne AI Cost (Strict BYOK)

- Status: Accepted (planning decision; no implementation in Phase 0)
- Supersedes / refines: [ADR-002](ADR-002-google-first-ai.md) (Google-First AI with BYOK)

## Context
The product is an AI 2D animation studio with a 7-stage generation pipeline
(Script → Storyboard → Keyframes → Motion → Edit + Mix → Export, with a Voiceover branch)
plus prompt-based editing in the workspace.

The platform must own the pipeline: stage definitions, state machine, prompt templates,
job queue, background worker, FFmpeg composition, versioning, and UI workspace.
At the same time, the user does not want the platform to bear AI API costs.

The source specification explicitly warns that a single Gemini API key cannot be assumed
to access every Google service: text/image/TTS (AI Studio) and Veo video generation
(typically Google Cloud project / billing / Vertex AI) may require different credentials.

## Decision
1. **Pipeline ownership = platform.** All orchestration, job queue, worker, media processing,
   storage, and workspace UX are platform capabilities inside the modular monolith.
2. **AI call cost = user.** Every call to an external AI model uses a credential profile
   owned by the authenticated user (BYOK). There is no platform-owned AI API key,
   no free trial billed by the platform, and no automatic fallback to platform credentials.
3. **Credential profiles are capability-scoped.** A user may hold multiple encrypted
   profiles, e.g. `AI_STUDIO_KEY` (Gemini text / image / TTS) and `GCP_VERTEX`
   (project + region + auth for Veo). Each job captures a `credential_id` snapshot at
   creation time; rotation or deletion never silently switches credentials mid-run.
4. **Approval gate before costly stages.** Cheap stages (Script, Storyboard, Keyframes)
   may run continuously. Before Motion (Veo) and before paid re-generation/edit stages,
   the user must explicitly approve the current output. No silent quota consumption.
5. **Admin scope (FR-A25–A30) is catalog, not payment.** Administration manages the
   supported provider/model/capability registry and integration status; it does not
   hold or configure keys to call AI on behalf of users.
6. **Platform still bears non-AI costs.** Compute, FFmpeg rendering, PostgreSQL, Redis,
   and Cloudflare R2 storage remain platform-operated costs. "Zero AI cost for the
   platform" does not mean zero infrastructure cost.

## Consequences
- Positive: aligns cost with the user who triggers generation; no platform AI billing,
  no quota-abuse exposure, no internal AI credit/billing system needed in Phases 1–3.
- Positive: capability-scoped profiles match real Google AI access boundaries and avoid
  assuming one key unlocks Gemini + Veo.
- Positive: approval gates protect users from unexpected spend on their own keys.
- Negative: new users must supply valid credentials (and for Veo, a GCP project with
  billing) before seeing the full pipeline run. Onboarding must clearly explain this.
- Negative: if a trial is ever introduced later, it requires a separate ADR defining
  platform-funded quota, abuse limits, and explicit user disclosure.

## Phase 1–3 implications
- Phase 1 introduces encrypted credential profiles per user + validation by capability
  (FR-U03–U07), not a single global `GOOGLE_AI_API_KEY` bound to a bean.
- Phase 2 runs on `AI_STUDIO_KEY` (Gemini analysis, script, storyboard, keyframes, TTS).
- Phase 3 gates Motion (Veo) on a validated `GCP_VERTEX` profile; workspace edits also
  execute with the owning user's credential snapshot.
