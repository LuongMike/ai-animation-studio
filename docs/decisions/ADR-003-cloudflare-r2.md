# ADR-003: Cloudflare R2 for Media Storage

- Status: Accepted (Phase 0 — design decision only)

- Context: Generated videos, uploaded 2D assets, and storyboard frames require durable
  object storage with S3-compatible APIs and predictable egress costs.

## Decision
Use Cloudflare R2 (S3-compatible) as the target object store for user assets and exported
videos in future phases, accessed through an infrastructure storage adapter.

## Consequences
- Positive: S3-compatible tooling, no egress fees, fits media-heavy workloads.
- Positive: adapter boundary keeps business modules independent of the vendor SDK.
- Negative: R2 setup is deferred; local development has no storage emulator in Phase 0.
- Phase 0 constraint: `R2_*` variables are placeholders only; no storage client exists and
  startup does not require R2 credentials.
- Phase 1 (Slice 1C) implementation: `StorageAdapter` is the vendor-neutral boundary.
  Until R2 credentials are available, `LocalStorageAdapter` writes only under
  `ASSET_LOCAL_DIR` on drive `D:` (never `C:`); swapping in an R2/S3-compatible adapter
  later does not require changes in the `assets` business module.
