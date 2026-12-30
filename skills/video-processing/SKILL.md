# Video Processing

## Purpose
Define boundaries for future 2D video assembly, FFmpeg, and export pipelines.

## When to use
Designing video rendering, frame composition, audio mixing, or export jobs (Phase 1+ only).

## Architecture decisions
- Video rendering/FFmpeg is a future infrastructure concern; no FFmpeg dependency in Phase 0.
- Generated artifacts will live in Cloudflare R2 / S3-compatible storage (see `ADR-003-cloudflare-r2.md`).
- Long-running rendering jobs will execute asynchronously once workers are introduced in a later phase.

## Implementation conventions
- Keep FFmpeg command builders in `com.animationstudio.infrastructure`.
- Enforce timeouts, resource limits, and input validation for media processing.
- Never execute user-controlled strings directly as shell commands.

## Common mistakes
- Adding FFmpeg/R2 dependencies or worker queues in Phase 0.
- Blocking HTTP request threads with long render jobs.
- Shell injection via unescaped file paths.

## Practical checklist
- [ ] Confirm no video/FFmpeg feature is added in Phase 0.
- [ ] Confirm no subprocess execution from untrusted input.
- [ ] Coordinate storage contracts with DevOps before implementing.
