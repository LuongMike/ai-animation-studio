# Implementation Plan — Slice-Based Roadmap

> Status: **Implemented (Slice 1A complete)** — see `docs/plan/slice-roadmap.md` and `README.md`.
> Phase 0 (technical foundation) is complete and running; see `README.md`.

## Rationale
The full specification (~150 functional requirements across Guest, User, Provider,
Moderator, Admin) is too large to deliver in a few big phases. Each delivery unit is
therefore a **vertical slice**: 3–8 FRs that produce one runnable, verifiable outcome
(end-to-end API + minimal UI + tests), roughly 1–2 days of work per slice.
This keeps token usage and review surface small while guaranteeing visible progress.

## Standing decisions
- [ADR-001](decisions/ADR-001-modular-monolith.md): single deployable Spring Boot modular
  monolith, no microservices, no RabbitMQ.
- [ADR-002](decisions/ADR-002-google-first-ai.md): Google AI first (Gemini / Veo).
- [ADR-003](decisions/ADR-003-cloudflare-r2.md): Cloudflare R2 (S3-compatible) storage.
- [ADR-004](decisions/ADR-004-platform-pipeline-strict-byok.md): **platform owns the AI
  pipeline; every AI call uses the user's own capability-scoped credential (strict BYOK,
  no platform key, no trial, no fallback).** Admin manages the model/capability catalogue,
  not keys to call AI on behalf of users.
- Pipeline stages (from the product specification and diagram):
  `Script → Storyboard → Keyframes → Motion → Edit + Mix → Export`, with a `Voiceover`
  branch from Script into Edit + Mix.
- Async work: PostgreSQL job table + background worker inside the same JVM
  (`FOR UPDATE SKIP LOCKED`), with checkpoint/resume and idempotency keys.

## Slice order

### Phase 1 — Identity, Credentials & Assets
| Slice | Scope | FRs | Verifiable exit criterion |
| --- | --- | --- | --- |
| **1A** | Authentication + JWT + Role + basic profile | FR-G07–G09, FR-U01, FR-A03–A07 | Register / login / forgot password, JWT, role-based access, profile update |
| **1B** | BYOK credential profiles | FR-U03–U07 | Encrypted per-user credential profiles by capability (`AI_STUDIO_KEY`, `GCP_VERTEX`), live validation, model list |
| **1C** | Asset upload & library | FR-U08, FR-U10–U12 | Upload image/audio to R2 (local fallback in dev), preview, categorize/organize |

### Phase 2 — AI Planning
| Slice | Scope | FRs | Verifiable exit criterion |
| --- | --- | --- | --- |
| **2A** | Create video project & input | FR-U13–U15 | Project with story description, 15s / 16:9 requirements, attached assets |
| **2B** | Gemini concept & script | FR-U16–U18 | Real Gemini call with user key → concept + script, job checkpoint saved |
| **2C** | Storyboard & keyframes | FR-U19 + Gemini Image | Scenes → shots → frames, consistency 0.9, keyframe preview |

### Phase 3 — Video Generation, Audio & Editing Workspace
| Slice | Scope | FRs | Verifiable exit criterion |
| --- | --- | --- | --- |
| **3A** | Veo Motion for one scene | FR-U20–U22 | Approval gate + user GCP credential → generate 1 clip, progress, preview |
| **3B** | Full pipeline & regeneration | FR-U23, FR-U24 | Multi-scene generation, regenerate, generated-video list |
| **3C** | Audio & minimal export | FR-U39–U41, FR-U44–U46 | Voiceover (TTS), background music, FFmpeg concat, export & download |
| **3D** | Subtitles & sound effects | FR-U42, FR-U43 | Generate subtitles, add SFX, re-render |
| **3E** | Workspace selection UI | FR-U25–U28 | Custom timeline: select segment, select object, input edit prompt |
| **3F** | AI edit-by-prompt & versions | FR-U29–U38 | Analyze/edit/preserve unselected, compare, apply, undo/redo, restore version |

### Phase 4 — Marketplace (Buyer Side)
| Slice | Scope | FRs | Verifiable exit criterion |
| --- | --- | --- | --- |
| **4A** | Catalog & discovery | FR-G01–G06, FR-U47–U52 | Guest browse / search / filter / detail / provider profile |
| **4B** | Cart, purchase & import | FR-U53–U60 | Cart, payment, purchase history, access & import purchased assets |
| **4C** | Review & report | FR-U61 | Rate purchased asset, submit violation report |

### Phase 5 — Provider, Moderation & Administration
| Slice | Scope | FRs | Verifiable exit criterion |
| --- | --- | --- | --- |
| **5A** | Provider onboarding & asset submission | FR-P01–P13 | Register as provider, upload/preview/price/license asset, submit for moderation |
| **5B** | Provider sales & payouts | FR-P14–P25 | Moderation status, published assets, sales dashboard, commission, payout requests |
| **5C** | Moderator: provider applications | FR-M01–M05 | Review queue, approve / reject provider, history |
| **5D** | Moderator: assets & reports | FR-M06–M20 | Approve/reject/revise/suspend assets, handle copyright & content reports |
| **5E** | Admin: platform & users | FR-A01–A09, FR-A31–A35 | Admin dashboard, user/role management, settings, logs, policies |
| **5F** | Admin: marketplace & AI catalogue | FR-A10–A16, FR-A25–A30 | Categories, licenses, commission config, supported AI providers/models & status |
| **5G** | Admin: finance | FR-A17–A24 | Transactions, refunds, payout approve/reject, platform revenue & reports |

**Total: 22 slices**, 3–8 FRs each, covering all ~150 FRs in the specification.

## Definition of Done for a slice
1. One runnable end-to-end outcome (Flyway migration + backend API + minimal frontend UI).
2. Automated tests for the main path (JUnit 5 + Mockito; provider SDKs mocked).
3. Live AI calls (slices 2B, 2C, 3A, 3F) are verified manually with the user's own key
   and recorded as such — never automated against paid APIs in CI.
4. `powershell -ExecutionPolicy Bypass -File scripts/validate-project.ps1` green.
5. No scope creep: new ideas discovered mid-slice go to the backlog, not into the slice.
6. Docs (`docs/api/api-conventions.md`, `docs/database/database-design.md`,
   `.env.example`) updated in the same change when contracts or variables change.

## Dependency notes
- 1A must precede 1B (credentials belong to a `user_id`); 1B must precede 2B; 1C must
  precede 2A; 2C must precede 3A; 3A/3C must precede 3E/3F.
- Slices 4A–5G can be scheduled after the core video pipeline is usable, or interleaved
  if marketplace onboarding becomes a priority.
