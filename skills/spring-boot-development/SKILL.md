# Spring Boot Development

## Purpose
Guide Java 21 / Spring Boot 3.x development in `backend/`.

## When to use
Any change to backend Java code, `pom.xml`, or `application*.yml`.

## Architecture decisions
- Spring Boot 3.5.x, Java 21, Maven Wrapper 3.9.11.
- Explicit env var mapping via `${VAR:default}`; no arbitrary `.env` auto-loading.
- `ddl-auto: validate`, `open-in-view: false`.
- Minimal Spring Security: health permitAll, other paths denied until Phase 1 auth.

## Implementation conventions
- Base package `com.animationstudio`; controllers under `<module>/web`.
- Use constructor injection; avoid field injection and unnecessary abstractions.
- Actuator exposes `health,info` only.
- Redis health indicator disabled unless `REDIS_REQUIRED=true`.
- Google AI / R2 properties exist as placeholders but are not bound to beans in Phase 0.

## Common mistakes
- Hardcoding DB passwords or enabling wildcard CORS with credentials.
- Disabling Spring Security globally to make health checks work.
- Relying on a globally installed `mvn` instead of `mvnw`.

## Practical checklist
- [ ] `cd backend && ./mvnw.cmd clean verify`
- [ ] Confirm no new credentials in source or logs.
- [ ] Confirm `ddl-auto: validate` and `open-in-view: false` unchanged.
- [ ] Add/update tests for new behavior.
