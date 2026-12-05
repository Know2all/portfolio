---
name: system-design-principles
description: >-
  Use when designing new features, backend APIs, data models, caching strategies,
  distributed workflows, or refactoring cross-cutting architecture. Produces
  clear boundaries, trade-off analyses, failure mode plans, and concise ADRs.
---

# System Design Principles & Architecture Workflow

Apply these principles before writing non-trivial code so architecture stays simple, resilient, and evolvable.

## 1. Clarify Requirements & Constraints
- **Functional scope**: Core user journeys, inputs/outputs, and non-goals.
- **Scale & SLA targets**: Expected QPS, payload sizes, latency budget (p50/p95), and availability/consistency needs.
- **Constraints**: Runtime environment (Next.js App Router, serverless/Edge limits, bundle budget, third-party quotas).

## 2. Domain Boundaries & Modularity
- **Separation of Concerns**: Keep presentation (`components/`), transport/controllers (`app/api/`, Server Actions), domain logic (`lib/services/`), and persistence/external adapters cleanly separated.
- **Explicit Contracts**: Define TypeScript interfaces and schema validators at module boundaries; avoid leaky abstractions where DB rows or third-party payloads bleed directly into UI components.
- **Single Source of Truth**: Centralize configuration, constants, and data transformations instead of duplicating rules across client and server.

## 3. Data Modeling, State & Consistency
- Choose the simplest persistence and state mechanism that satisfies access patterns (static data -> cached fetch -> relational DB -> queue/cache).
- Design mutations to be **idempotent** where retries can occur (webhooks, payment/email/AI triggers).
- Distinguish **source-of-truth state** from **derived/cached state** and define explicit invalidation rules (`revalidateTag`, TTL, event-driven busting).

## 4. Resilience, Performance & Security by Design
- **Failure Modes**: For every network hop or heavy client subsystem (e.g., WebGL, external media/APIs), define timeouts, bounded retries with jitter, circuit-breaking/fallbacks, and graceful degradation.
- **Backpressure & Rate Limiting**: Bound request body sizes, pagination limits, concurrency, and public endpoint rates.
- **Least Privilege**: Minimize token scopes, validate all untrusted inputs at boundaries, and isolate secrets to server-only modules.

## 5. Architecture Decision Record (ADR) Template
When making a significant architectural choice, document it concisely:
1. **Context**: Problem statement and constraints.
2. **Options Considered**: 2-3 realistic alternatives with pros/cons.
3. **Decision**: Selected approach and exact boundaries.
4. **Consequences & Risks**: Operational costs, migration path, and mitigations.
