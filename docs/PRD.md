# EduTech — Product Requirements Document

**Status:** Draft based on the client and server source code  
**Last reviewed:** 2026-12-04  
**Owner:** Project team

## 1. Product summary

EduTech is a web-based learning platform for students and administrators. Students can find courses and books, learn through video lessons, ask lesson-aware AI questions, take scheduled exams, and generate curriculum-grounded AI MCQ practice exams. Administrators manage the content, exams, orders, and credit operations that support those experiences.

This document defines product behavior and scope. It does not specify component structure, API contracts, database tables, or implementation tasks; those belong in the other project documents. A feature appearing in source code is **not** evidence that its production deployment or end-to-end behavior has been verified.

## 2. Problem and intended outcomes

Students currently need separate places to find learning material, practise against their syllabus, buy resources, and understand their progress. EduTech aims to provide a connected journey from discovery through learning, assessment, and review.

The product should let a student:

1. Find a relevant course or book and complete the appropriate purchase or enrollment flow.
2. Follow lessons, track progress, and ask questions in the context of the current lesson.
3. Take a scheduled exam or generate a practice exam from an indexed curriculum chapter.
4. Review results, ranking, and credit activity without losing the history of what happened.

Administrators should be able to maintain the content and operational records behind those journeys.

## 3. Users and access

| User | Primary needs |
| --- | --- |
| Visitor | Browse public courses, books, blogs, and exam information; create an account or sign in to continue. |
| Student | Enroll, study, purchase books and credits, take exams, inspect results, and manage their account. |
| Administrator | Manage courses, scheduled exams, orders, credits, blogs, and platform overview data through role-restricted pages. |

Authentication and authorization must be enforced by the server for protected operations. A hidden button or client-side route guard alone is not an access-control boundary.

## 4. Scope and current state

The table describes what is visible in the repositories, not a production acceptance sign-off. **Implemented in source** means both a client flow and relevant server modules/routes exist. **Client prototype** means the page relies on local sample data or local state instead of a persistent product workflow.

| Area | Current state | Product boundary |
| --- | --- | --- |
| Accounts and roles | Implemented in source | Registration, sign-in, profile, and student/admin access. |
| Courses and learning | Implemented in source | Course catalog, details, enrollment, lesson player, progress, lesson transcript, and lesson-aware AI chat. |
| Books and orders | Implemented in source | Book catalog, cart, checkout, order management, and order history. Format-specific digital access needs end-to-end verification. |
| Scheduled exams | Implemented in source | Admin exam management, student discovery, attempts, results, and leaderboard. |
| AI MCQ practice | Implemented in source | Dynamic curriculum selection, topic validation, retrieval-grounded generation, provider/model selection, attempts, and source records. Coverage is limited to chapters actually ingested into the curriculum store. |
| Credits and payment | Implemented in source | Packages, Stripe credit purchase, wallet and transaction views, reservations, capture, and release/refund paths. |
| Blogs | Implemented in source | Public reading and admin management. |
| Resources | Client prototype | Public and admin resource screens use seeded client data; persistent resource management is outside the current verified scope. |
| Community forum | Client prototype | Questions and interactions use client state/sample data; cross-session persistence and a forum API are not implemented in the inspected server routes. |
| Purchased eBook shelf | Client prototype | The inspected shelf uses sample purchased-book data; real entitlement display needs verification. |

Redis, background workers, distributed rate limiting, and other system-design roadmap ideas are **future work**, not current product capabilities. Their implementation and priority should be recorded in `task.md` when agreed.

## 5. Functional requirements

These requirements describe the intended product behavior. Acceptance means the behavior is verified end to end, not merely that a page or route exists.

### 5.1 Account and discovery

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| AUTH-01 | A visitor can register or sign in, and a signed-in user can view their profile. | A valid account can access its own protected pages; invalid or expired credentials cannot perform protected actions. |
| AUTH-02 | Student and administrator permissions are distinct. | Student requests cannot invoke admin-only operations, including by calling the API directly. |
| DISC-01 | Visitors can browse and filter available courses and books and open their detail pages. | Search, filters, sort, and pagination return the corresponding catalog results; empty states are understandable. |

### 5.2 Learning and commerce

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| LEARN-01 | A student can enroll in a course and access entitled lessons from their learning area. | An eligible purchase/enrollment grants access; an unenrolled user cannot open protected lesson content. |
| LEARN-02 | The course player presents video, lesson navigation, progress, and transcript where available. | Switching lessons loads the selected lesson; progress and transcript belong to that lesson. Missing transcripts have an honest empty state. |
| LEARN-03 | A student can ask the AI assistant about the current lesson. | The server receives the lesson context, returns a reply or clear error, and the conversation remains associated with the open player session. |
| SHOP-01 | A customer can add books to a cart, check out, and review the resulting order. | The order records purchased items and payment/fulfilment state; physical and digital formats follow their respective fulfilment rules. |

### 5.3 Exams and AI practice

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| EXAM-01 | An administrator can create, edit, schedule, and publish an exam with questions. | Only published, eligible exams are available to students at the appropriate time. |
| EXAM-02 | A student can take an eligible exam and review the result. | Answers are recorded once, scoring follows the configured answer key, and the student can see their result/history. |
| EXAM-03 | A student can view ranking information derived from submitted exams. | The leaderboard uses stored results and respects its class/subject filters and pagination. |
| AI-01 | The AI practice form obtains available classes, subjects, and chapters from the curriculum service. | Each selection narrows the next; a chapter with no indexed content is not treated as supported. |
| AI-02 | An optional topic is validated against the selected curriculum scope before generation. | Unsupported or out-of-scope topics are rejected with actionable feedback before a credit charge. |
| AI-03 | A student can choose an available AI provider/model or automatic selection and request a fixed 20-question practice set. | Only server-configured options appear; generated questions are tied to the selected chapter and stored source references. A provider failure returns a clear result or follows the configured transient-failure fallback. |
| AI-04 | A generated practice set can be attempted and reviewed. | The student can submit answers, inspect scoring, and access their own exam history and source information where exposed. |

### 5.4 Credits and administration

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| CREDIT-01 | A student can see available and reserved credits and a transaction history. | Displayed balances reconcile with recorded wallet operations. |
| CREDIT-02 | A student can buy a published credit package through Stripe. | A verified, successful payment credits the wallet once; repeated confirmation does not duplicate credits. |
| CREDIT-03 | AI generation reserves its stated credit cost and resolves that reservation. | Insufficient balance blocks generation; success captures the reservation once; failed or interrupted generation releases it without a duplicate debit. |
| ADMIN-01 | Administrators can manage courses, scheduled exams, orders, credit packages/adjustments, and blogs. | Admin changes are authorized and appear in the corresponding student or admin views as appropriate. |

## 6. Main user journeys

The detailed screens, branching paths, and error states will be specified in `userflows.md`.

1. **Learn:** browse course → inspect details → enroll/pay → open lesson → watch video → read transcript or ask AI → continue to next lesson.
2. **Buy a book:** browse/filter books → inspect format and price → add to cart → checkout → view order and delivery/digital-access status.
3. **AI practice:** choose class → subject → indexed chapter → optionally validate topic → choose provider/model → reserve credits → generate and save MCQs → capture or release credits → take exam → review result and sources.
4. **Scheduled exam:** admin prepares and publishes exam → student discovers eligible exam → answers within the session → submits → reviews score and leaderboard.
5. **Admin operations:** sign in as administrator → manage content or transactions → verify the updated state in the relevant list and, where applicable, the student view.

## 7. Quality and safety requirements

- **Correctness:** Payments, credit reservations, exam submissions, and scoring must resist retries and duplicate requests. The transaction history should explain every wallet balance change.
- **Security:** Protected content and operations require server-side authorization. Payment success must be verified by the server. User secrets and provider keys must not be exposed to the browser.
- **Curriculum grounding:** AI MCQs must be generated only from retrieved, chapter-matched evidence. If evidence is insufficient, the request fails before spending credits. Source references remain available for review.
- **Failure handling:** Provider outages, invalid topics, insufficient credits, payment failures, and disconnected sessions need clear user feedback and a safe final state.
- **Usability:** Core learning, catalog, checkout, and exam flows should work on desktop and mobile layouts with keyboard-accessible controls and visible loading/empty/error states.
- **Performance and operations:** Measure catalog response time, AI generation latency, generation failures, payment confirmation failures, and credit inconsistencies before setting numerical service targets. Do not claim unmeasured latency or availability levels.

## 8. Success measures and release evidence

Product success should be measured by completed enrollments, course participation, book purchases, completed exams, AI practice completions, and repeat learning activity. Operational measures should include AI generation success/fallback rate, credit reconciliation failures, payment confirmation failures, and support incidents. **Targets are TBD** until baseline instrumentation and a testing period exist.

A release is ready for acceptance when the core journeys above have been exercised against the intended environment, role restrictions have been checked through API calls, payment and credit retry cases have been tested, and the indexed curriculum coverage is documented. Source-code presence alone does not satisfy these checks.

## 9. Dependencies, limitations, and decisions to confirm

- AI practice depends on indexed curriculum PDFs/chunks, configured AI provider credentials, and an operational vector store. The dynamic selectors expose available data; they do not imply complete national curriculum coverage.
- Course AI chat depends on lesson content/transcripts and an available AI service. Its answers should not be presented as verified textbook facts without supporting evidence.
- Stripe-dependent flows require a configured account and webhook/payment-confirmation path in each environment.
- Forum, resources, and the purchased eBook shelf need persistent backend/entitlement integration before they can be described as complete product workflows.
- Confirm the first public launch scope, supported curriculum chapters, book fulfilment rules, and which prototype areas should be promoted next. Record approved delivery work in `task.md`.

## 10. Documentation relationship

- [User flows](userflows.md) expand journeys and error branches.
- [Design](design.md) documents UI rules and system behavior.
- [Technology stack](techstack.md) describes current dependencies and integrations.
- [Database schema](database_schema.md) describes the checked-in server models and constraints.
- [Delivery tasks](task.md) tracks verification, priorities, and completion evidence.
