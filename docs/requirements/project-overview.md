# Project Overview

## Vision
An AI Animation Studio platform where users connect their own Google AI credentials (BYOK),
upload 2D assets (characters, backgrounds, props, audio), generate scripts, storyboards,
and 2D animation videos, review and edit them in a workspace, export videos, and trade
2D assets in a marketplace.

## Phase 0 scope (implemented)
Strictly technical foundation — no product features:
- Spring Boot 3.5.16 / Java 21 modular monolith with Maven Wrapper 3.9.11
- PostgreSQL + Flyway + `ddl-auto: validate` + `open-in-view: false`
- Optional Redis (not required at startup)
- Actuator / custom public health endpoint, minimal Spring Security, local CORS
- Next.js 16.5.3 App Router / React 19 / TypeScript strict / Tailwind CSS v4 / shadcn/ui / Zustand
- Dev and prod Docker Compose, Dockerfiles, Nginx foundation
- Cursor rules, agent instruction docs, project skills, validation scripts, GitHub Actions CI

## Explicitly out of scope for Phase 0
Authentication, user management, asset management, marketplace, Google Gemini / Veo calls,
Cloudflare R2 integration, FFmpeg, AI orchestration, async workers, RabbitMQ, microservices,
and production deployment.

## Roadmap (future phases, not implemented)
1. Phase 1: identity, capability-scoped BYOK credentials, asset upload foundation
2. Phase 2: Gemini-based asset analysis, script and storyboard generation
3. Phase 3: Veo video generation (gated on user GCP credential), workspace review/editing, export
4. Phase 4: marketplace and monetization

## Cost & credential model
Per [ADR-004](decisions/ADR-004-platform-pipeline-strict-byok.md), the platform owns the
AI pipeline (orchestration, worker, FFmpeg, R2, workspace), while every external AI call
runs strictly on the user's own credential profile (BYOK). There is no platform AI key,
free trial, or automatic fallback. Admin manages the supported provider/model catalogue,
not keys to call AI on behalf of users. Compute/storage costs remain platform-operated.
