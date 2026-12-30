# ADR-001: Modular Monolith

- Status: Accepted (Phase 0)
- Context: The platform is a new product with uncertain feature boundaries. Distributed
  systems would add deployment, consistency, and observability overhead before product-market fit.

## Decision
Implement one deployable Spring Boot application (`backend/`) organized into `common/`,
`modules/`, and `infrastructure/` packages. Business modules communicate via in-process
published interfaces, not network calls. No message broker in Phase 0.

## Consequences
- Positive: simple local setup, strong transactional consistency, low operational cost.
- Positive: clear seams for extracting a module later if needed.
- Negative: all modules share one deployment and scaling unit.
- Phase 0 constraint: no microservices, no RabbitMQ, no async workers.
