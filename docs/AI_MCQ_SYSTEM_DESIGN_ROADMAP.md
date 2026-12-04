# AI MCQ System Design Roadmap

## Purpose

This document explains which system-design concepts can be applied to the EduTech backend, with special attention to AI MCQ generation. It is a practical roadmap for the current Express + TypeScript + Prisma + PostgreSQL/pgvector + Gemini architecture.

The project can meaningfully apply **30 system-design concepts**. They should not all be implemented immediately. The recommended approach is to strengthen the current modular monolith first, then add distributed components only when traffic or operational requirements justify them.

## Current architecture

```text
Client
  |
  v
Express REST API
  |-- Authentication and validation
  |-- AI MCQ generation
  |-- Exam attempts and grading
  |-- Credit and payment management
  |-- Courses, books and enrollment
  |
  +--> Gemini generation and embedding APIs
  +--> PostgreSQL + pgvector
  +--> Stripe
  +--> Cloudinary
```

The application is currently a **modular monolith**. This is a good architecture for the present stage. The modules are separated by domain, while deployment and database access remain simple.

## Concept inventory

Status meanings:

- **Implemented**: the main form of the concept exists.
- **Partial**: some foundations exist, but important guarantees are missing.
- **Not implemented**: the concept is a useful future addition.
- **Later**: useful only after scale or operational complexity increases.

| # | System-design concept | Current status | Priority | Application in this project |
|---:|---|---|---|---|
| 1 | Modular monolith | Implemented | Keep | Preserve domain modules such as AI MCQ, exam attempt, credit, payment and course. |
| 2 | Layered architecture | Implemented | Keep | Routes, controllers, services, validation and persistence are separated. |
| 3 | API contract validation | Implemented | Keep | Zod validates request and AI response structures. |
| 4 | Relational data modelling | Implemented | Keep | Prisma models sets, questions, attempts, answers, wallets and transactions. |
| 5 | Database transactions | Partial | Critical | MCQ persistence and credit operations are transactional, but credit spending and MCQ creation are separate transactions. |
| 6 | Vector search | Implemented | Keep | pgvector detects semantically similar questions. |
| 7 | Database indexing | Partial | High | Normal indexes exist; vector and workload-specific indexes need review. |
| 8 | Idempotency | Partial | Critical | Credit transactions have keys, but MCQ generation requests are not truly idempotent. |
| 9 | Concurrency control | Partial | High | Wallet mutations are protected; request-level duplicate generation protection remains under the idempotency workflow. |
| 10 | Asynchronous job processing | Not implemented | High | Run generation through a queue instead of holding an HTTP request open. |
| 11 | Queue-based load levelling | Not implemented | High | Limit simultaneous Gemini and embedding calls during traffic spikes. |
| 12 | Request state machine | Not implemented | High | Track generation as `PENDING`, `GENERATING`, `COMPLETED`, `FAILED` or `REFUNDED`. |
| 13 | Retry with exponential backoff | Not implemented | High | Retry transient Gemini, embedding and database connectivity failures safely. |
| 14 | Timeout management | Not implemented | Critical | Set explicit generation, embedding and database-query deadlines. |
| 15 | Circuit breaker | Not implemented | High | Stop repeatedly calling Gemini during a provider outage. |
| 16 | Rate limiting | Not implemented | Critical | Limit requests by user and IP, especially generation and authentication endpoints. |
| 17 | Backpressure | Not implemented | High | Reject or defer generation when workers or providers are saturated. |
| 18 | Caching | Not implemented | Medium | Cache safe read-heavy data such as courses, scheduled exam metadata and configuration. |
| 19 | Observability | Partial | Critical | Add structured logs, metrics, traces and correlation IDs. |
| 20 | Audit logging | Partial | High | Credit transactions exist, but admin and exam lifecycle actions need immutable audit records. |
| 21 | Data consistency strategy | Partial | Critical | Define atomicity and compensation boundaries for credits, generation and persistence. |
| 22 | Saga/compensating transaction | Partial | High | Refund is compensation, but it needs durable state and idempotent execution. |
| 23 | Outbox pattern | Not implemented | High | Reliably publish generation, refund and exam events after database commits. |
| 24 | Event-driven architecture | Not implemented | Medium | Use domain events for analytics, notifications and history updates. |
| 25 | Security hardening | Partial | Critical | Authentication exists; add security headers, payload limits, secret rotation and abuse controls. |
| 26 | Horizontal scaling/stateless API | Partial | High | JWT helps, but graceful shutdown, shared queues, distributed limits and connection sizing are needed. |
| 27 | Database replication | Later | Low now | Add read replicas when reporting and read traffic become significant. |
| 28 | Partitioning and archival | Later | Low now | Partition or archive large exam-answer, audit and transaction tables. |
| 29 | Multi-provider AI abstraction | Not implemented | Medium | Hide Gemini behind a provider interface and allow fallback models/providers. |
| 30 | Disaster recovery | Not implemented | High | Define backups, restore tests, recovery objectives and deployment rollback. |

## Count by current status

| Status | Count |
|---|---:|
| Implemented | 5 |
| Partially implemented | 10 |
| Not implemented | 13 |
| Later-stage concepts | 2 |
| **Total applicable concepts** | **30** |

## Recommended target design for AI MCQ generation

The largest architectural improvement is to change generation from a long synchronous request into a durable asynchronous workflow.

```text
Client
  |
  | POST /ai-mcq/generations + Idempotency-Key
  v
API service
  |-- authenticate
  |-- validate
  |-- enforce rate limit
  |-- reserve credits
  |-- create GenerationJob(PENDING)
  |-- commit transaction
  v
Job queue
  v
MCQ worker
  |-- mark GENERATING
  |-- call AI with timeout/retry/circuit breaker
  |-- create embeddings
  |-- select and deduplicate questions
  |-- save final set
  |-- capture reserved credits
  |-- mark COMPLETED
  |
  +-- failure -> release credits -> mark FAILED/REFUNDED

Client polls GET /ai-mcq/generations/:id
or receives a WebSocket/SSE notification
```

This design prevents HTTP timeouts, controls AI-provider load, supports safe retries and makes failures visible.

## Highest-priority implementation plan

### Phase 1: correctness and safety

Implement these before introducing microservices:

1. **Generation request table and state machine**
   - Store request ID, user ID, input, state, set ID, failure code and timestamps.
   - Use a client-supplied `Idempotency-Key` or return a server generation ID.

2. **Credit reservation instead of immediate irreversible spending** — ✅ Completed and verified
   - Reserve 10 credits after curriculum validation and before billable provider work.
   - Capture them only when the MCQ set is successfully created.
   - Release the reservation on permanent failure.
   - A durable `CreditReservation` record and stable generation-request reference make reserve, capture and release idempotent.
   - MCQ persistence, reservation capture and generation completion now commit in one database transaction.

3. **Concurrency-safe wallet updates** — ✅ Completed and verified
   - Use an atomic conditional update or row lock.
   - Enforce unique idempotency keys in the database.
   - Ensure concurrent requests cannot spend the same balance.
   - Wallet additions use atomic increments, while spending and reservation use conditional decrements.
   - Purchase, bonus, usage, refund and reservation workflows use serializable transactions with bounded conflict retries.
   - Stable idempotency keys prevent duplicate usage, refunds, purchases and daily rewards.

4. **Timeouts and safe retries**
   - Add deadlines to generation and embedding calls.
   - Retry only transient errors.
   - Never retry a non-idempotent operation without a stable request ID.

5. **Rate limiting and request limits**
   - Per-user generation limit.
   - Per-IP authentication limit.
   - Maximum JSON payload size.

6. **Observability baseline**
   - Structured JSON logs.
   - A correlation ID for every HTTP request and generation job.
   - Metrics for latency, provider failures, jobs, refunds and question counts.

### Phase 2: performance and resilience

1. Add a Redis-backed job queue such as BullMQ.
2. Run one or more independent MCQ workers.
3. Add exponential backoff with jitter and a dead-letter queue.
4. Add a circuit breaker around Gemini calls.
5. Batch or parallelize vector searches instead of running up to 22 sequential queries.
6. Add an approximate-nearest-neighbour pgvector index after measuring the dataset.
7. Add backpressure based on queue depth and provider quota.

### Phase 3: maintainability and extensibility

1. Introduce an `AIProvider` interface for generation and embeddings.
2. Separate question generation, selection, deduplication and persistence policies.
3. Use an outbox table for reliable domain events.
4. Consume events for analytics, notifications and recommendation/history updates.
5. Version prompts and record the model, prompt version, latency and token usage for each generation.

### Phase 4: large-scale architecture

Only consider these when measurements show a real need:

1. Read replicas for reporting and catalogue traffic.
2. Table partitioning for attempts, answers and audit events.
3. Dedicated AI generation service if it must scale independently.
4. Dedicated analytics storage for large reports.
5. Multi-region deployment and automated disaster recovery.

## Database design improvements

### Idempotency constraints

An idempotency key should be unique, not only generated as text in application code. Recommended constraints include:

```text
GenerationRequest.idempotencyKey UNIQUE
CreditTransaction.idempotencyKey UNIQUE
GenerationRequest.setId UNIQUE (when present)
```

### Credit consistency

The current read-then-update wallet flow can lose correctness under concurrent requests. Prefer one of these strategies:

- Atomic conditional update: decrement only where `balance >= cost`.
- PostgreSQL `SELECT ... FOR UPDATE` inside a transaction.
- Optimistic concurrency with a wallet version column.

Credit reservation fields already have a useful foundation through `reservedBalance`, but generation should use them explicitly.

### Vector lookup

The current service performs one similarity query for each candidate. A better design sends candidate vectors in one database operation and finds their nearest matches together. Add an HNSW or IVFFlat index only after checking question volume, recall requirements and query plans with `EXPLAIN ANALYZE`.

### Question identity consistency

When an existing question ID is reused, the response must use the stored question text and options belonging to that ID. Returning newly generated content with an existing database ID can cause grading inconsistency.

## Reliability policies

| Operation | Retry? | Idempotency requirement | Failure handling |
|---|---|---|---|
| Gemini question generation | Yes, for timeout/429/5xx | Stable generation job ID | Backoff, then dead-letter/fail job |
| Embedding generation | Yes, for transient errors | Stable question/candidate identity | Backoff or retry batch individually |
| Credit reservation | Yes | Unique generation ID | Atomic transaction |
| MCQ persistence | Yes | Unique generation ID/set link | Database transaction |
| Credit capture | Yes | Unique transaction key | Atomic and idempotent |
| Credit release/refund | Yes | Unique compensation key | Persist until successful |

## Observability design

At minimum, record:

- `requestId`, `generationId`, `userId` and `setId`
- endpoint, status code and duration
- queue waiting time and processing time
- Gemini model and prompt version
- generation/embedding latency and error category
- requested, generated, reused, rejected and fallback question counts
- credit reserved, captured, released and refunded counts
- database transaction failures and vector-query duration

Useful alerts include:

- generation failure rate above a threshold
- jobs stuck in `PENDING` or `GENERATING`
- unusually high refund rate
- provider latency or 429 increase
- queue depth above worker capacity
- MCQ sets completed with fewer questions than required

Do not log prompts or question content blindly; they may contain user-provided or sensitive data. Apply redaction and retention policies.

## Security design

Recommended controls:

- Add Helmet/security headers.
- Configure strict JSON body-size limits.
- Rate-limit costly and authentication endpoints.
- Keep Gemini, Stripe, JWT and database secrets in a managed secret store.
- Rotate secrets and support overlapping JWT keys during rotation.
- Validate authorization at the resource level, not only at the route level.
- Record admin changes in an immutable audit log.
- Avoid exposing provider errors or internal SQL details to clients.
- Add prompt-injection boundaries; treat `subject` and `topic` strictly as data.
- Establish retention and deletion rules for student attempt history.

## Caching guidance

Caching is useful for public catalogue data and stable scheduled-exam metadata. It is less useful for personalized generated MCQ sets.

Good initial cache candidates:

- course and book catalogue pages
- active credit-package configuration
- published scheduled-exam metadata
- non-sensitive aggregate statistics

Avoid caching:

- wallet balances without strict invalidation
- personalized question selection
- unsubmitted exam state
- authorization decisions for long periods

## Should this become microservices?

**Not yet.** A modular monolith is currently the safer and less expensive choice. It provides simple transactions and deployments while the domains are still evolving.

Extract a service only when at least one of these becomes true:

- AI generation requires independent scaling or deployment.
- Worker failures affect the main API's availability.
- A separate team owns the domain.
- Provider traffic needs a distinct security or network boundary.
- Database or release coupling becomes a measured bottleneck.

The first reasonable extraction would be an **AI generation worker/service**, while the API continues owning users, credits and final MCQ records.

## Suggested learning order

For applying system design while developing this project, study and implement concepts in this order:

1. Transactions and data consistency
2. Idempotency
3. Concurrency control
4. Timeouts and retries
5. Rate limiting
6. Observability
7. Queues and asynchronous processing
8. Backpressure and circuit breakers
9. Caching and indexing
10. Events, outbox and sagas
11. Horizontal scaling
12. Replication, partitioning and disaster recovery

## Final recommendation

All **30 concepts** are relevant at some stage, but the project should implement approximately **12 high-priority concepts first**: stronger transaction boundaries, idempotency, concurrency control, an asynchronous generation state machine, a job queue, retries, timeouts, rate limiting, backpressure, circuit breaking, observability and security hardening.

The immediate goal should be a **reliable modular monolith with background workers**, not a collection of microservices. This delivers the most important system-design benefits without creating unnecessary distributed-system complexity.
