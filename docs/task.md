# EduTech — Delivery Tasks

**Status:** Working backlog; no task below is marked complete without its acceptance evidence  
**Last reviewed:** 2026-12-04  
**Related:** [PRD](PRD.md) · [User flows](userflows.md) · [Design](design.md) · [Database schema](database_schema.md)

## How to use this backlog

The client and server contain implementations for many core flows, but source-code presence does not prove that a flow works in a deployed environment. The unchecked boxes below mean **acceptance is not recorded here**; they do not mean no code exists. Complete a task only after recording the test environment, relevant command or test case, result, and links to the change or evidence. Keep secrets, personal data, and live payment details out of evidence.

Priorities: **P0** protects money, credits, access, and exam correctness; **P1** completes and verifies the main student/admin journeys; **P2** promotes prototypes and improves operations. Reorder after the launch scope and target environment are agreed. Product requirements and flow IDs refer to the linked documents.

## P0 — Correctness and release blockers

| ID | Task | Done when / evidence | Links |
| --- | --- | --- | --- |
| T01 | Verify server authorization and ownership for admin, enrolled lessons, wallet, purchases, and exam records. | Direct API calls with a student, admin, other student, and unauthenticated session show the intended allow/deny results; protected data is not exposed by changing IDs. | AUTH-01, AUTH-02; F01, F02, F04, F06 |
| T02 | Verify Stripe credit purchases and payment retries. | A confirmed payment credits one wallet once; duplicate callback/confirmation, pending payment, failed payment, and retry produce one purchase/ledger outcome and no false success UI. | CREDIT-02; F04 |
| T03 | Test AI generation reservation and capture under concurrent requests. | Insufficient spendable credits block the request; concurrent requests cannot overspend; one successful generation yields one saved set and one captured charge; duplicate request/confirmation does not double debit. | AI-03, CREDIT-03; F04 |
| T04 | Reconcile interrupted or uncertain AI generations. | A process exit, provider timeout, or disconnected client cannot strand a reserved balance indefinitely; status, reservation, saved set, and ledger agree after recovery. Document the retry rule and expose a safe history/wallet path in the UI. | AI-03, CREDIT-01, CREDIT-03; F04 |
| T05 | Verify book and course checkout entitlement rules. | Failed/unverified payment grants no enrollment or digital book access; confirmed payment grants each entitlement once; repeated checkout does not create unintended duplicate orders. Physical, digital, and mixed book carts show correct paid/due amounts. | LEARN-01, SHOP-01; F02, F03 |
| T06 | Verify exam eligibility, timing, submission, and scoring. | Unpublished/upcoming/ended sets are rejected at the API where appropriate; simultaneous or repeated submissions result in one scored attempt; negative marking, timeout, and result ownership are checked. | EXAM-01, EXAM-02; F05 |

## P1 — Complete the core journeys

| ID | Task | Done when / evidence | Links |
| --- | --- | --- | --- |
| T07 | Run a student and admin acceptance pass for discovery, learning, orders, exams, blogs, and credits. | Record a pass/fail result for each PRD requirement and user flow against the intended environment, including loading, empty, invalid-input, and failed-request states. Open separate defects for failures. | DISC-01, LEARN-01–03, SHOP-01, EXAM-01–03, AI-01–04, CREDIT-01–03, ADMIN-01; F01–F07 |
| T08 | Confirm curriculum coverage and source provenance. | List the indexed class/subject/chapter/year combinations actually available; selectors exclude unsupported chapters; invalid topic and insufficient evidence stop generation before charging; saved sets retain ordered source chunks. | AI-01, AI-02, AI-03; F04 |
| T09 | Verify AI provider selection, fallback, and generation results. | The client lists only server-configured choices; explicit provider/model and automatic mode behave as documented; an eligible transient failure follows the configured fallback and records actual provider/model and failure outcome. | AI-03, AI-04; F04 |
| T10 | Connect the purchased eBook shelf to real entitlements. | `/books/purchased` reads the signed-in user's `UserBookLibrary`/eligible order data rather than sample entries; unauthorized users cannot access another user's files. | SHOP-01; F03 |
| T11 | Resolve manual course-payment semantics. | Choose a supported verified approval flow for bKash/Nagad submissions or clearly mark them pending; enrollment is never granted from an unverified client submission. | LEARN-01; F02 |
| T12 | Remove misleading lesson transcript fallback from production experience. | The player shows the real lesson transcript when present and an honest unavailable state when absent; AI chat receives the selected lesson context after lesson changes. | LEARN-02, LEARN-03; F02 |
| T13 | Validate deployment data and migrations per environment. | Local and production database targets are identified separately; Prisma migrations, pgvector support, curriculum seed/ingestion, and required startup seed accounts are checked in each intended environment without copying credentials into docs. | AI-01, AUTH-01; F01, F04 |

## P2 — Product expansion and operational hardening

| ID | Task | Done when / evidence | Links |
| --- | --- | --- | --- |
| T14 | Decide whether Resources and Forum are in the next release; implement persistence only if approved. | If in scope, add server models/API, authorization, and client integration; verify content survives reload and is visible to permitted users. If deferred, label prototype behavior accurately. | PRD §4; F07 |
| T15 | Establish performance and reliability baselines. | Measure AI generation success/fallback rate, retrieval and generation duration, embedding API calls per exam, catalog response time, and credit/payment reconciliation failures; publish method, sample size, environment, and p50/p95 results before setting targets. | PRD §7–8; Design §7 |
| T16 | Evaluate a worker/queue and Redis-based controls only from measured needs. | Document the failure or load case, proposed ownership of generation and retries, idempotency and reservation reconciliation, operational cost, and a rollback plan; implement and test only after a design decision. | PRD §4; Design §2, §8 |
| T17 | Complete cross-device and accessibility checks for core journeys. | On desktop and mobile, forms, filtering, pagination, checkout, player, exam session, and admin actions are keyboard-usable with visible focus and intelligible status/error messages. | PRD §7; F01–F06 |

## Release decisions and completion record

- [ ] Define the first public-release scope, target environment, supported curriculum chapters, and physical/digital book fulfilment rules.
- [ ] Set numerical performance/reliability targets only after T15 produces a baseline.
- [ ] Confirm the release pass with P0 tasks closed and the applicable P1 flow results recorded.

For each closed task, add a short record in this format beneath the relevant row or in a linked issue: `Completed YYYY-MM-DD · environment · evidence/test · change link · remaining limitation`. Keep incomplete or future architecture items unchecked; do not describe them as shipped in the PRD, portfolio, or CV.
