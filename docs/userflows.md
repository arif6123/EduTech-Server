# EduTech — User Flows

**Status:** Draft mapped to the current client and server source  
**Last reviewed:** 2026-12-04  
**Product scope:** [PRD.md](PRD.md)

## How to read this document

Each flow names the actor, entry point, normal path, meaningful branches, and completion state. A route or screen existing in source code does not mean the flow has passed end-to-end testing. **Prototype** marks a client-only experience without a persistent server workflow. Product acceptance criteria remain in the PRD; `task.md` will record verification and implementation work.

| Flow | Actor | PRD requirements | Main entry |
| --- | --- | --- | --- |
| F01 — Account and discovery | Visitor, student | AUTH-01, AUTH-02, DISC-01 | `/`, `/courses`, `/books`, `/login`, `/register` |
| F02 — Course purchase and learning | Student | LEARN-01 to LEARN-03 | `/courses` |
| F03 — Book purchase and order | Student | SHOP-01 | `/books` |
| F04 — Credits and AI MCQ practice | Student | AI-01 to AI-04, CREDIT-01 to CREDIT-03 | `/exams/ai-practice` |
| F05 — Scheduled exam and ranking | Admin, student | EXAM-01 to EXAM-03 | `/admin/scheduled-exams`, `/exams` |
| F06 — Admin operations | Administrator | ADMIN-01, AUTH-02 | `/admin` |
| F07 — Content and prototype areas | Visitor, student, admin | Product scope §4 | `/blogs`, `/resources`, `/forum` |

## Shared rules

- A student signs in before a protected purchase, wallet, lesson, exam, or account action. The server must check ownership and role even if the UI already hides the action.
- Empty results, loading, invalid input, unavailable service, and expired session states need a visible recovery path. The user must not infer payment or credit success from a client message alone.
- Prices, credit balances, orders, exam eligibility, scores, and curriculum availability come from the server. Local sample data is identified explicitly below.
- A retry after a timeout must not silently create a second order, credit purchase, wallet debit, or exam submission. This is a product requirement to verify, not a claim that every path already satisfies it.

## F01 — Account and discovery

**Goal:** Find learning material and establish the right access level.

1. A visitor opens the home page, course catalog (`/courses`), book catalog (`/books`), blogs, or public exam pages.
2. The visitor searches, filters, sorts, or paginates a catalog and opens an item detail page.
3. When a protected action is needed, the visitor goes to `/register` or `/login`.
4. After successful authentication, the student can open their profile and student-specific pages. An administrator can open `/admin` and its management sections.

**Branches:** Invalid credentials show an error without granting access. An expired session requires a new sign-in. No matching catalog items show an empty state and a way to clear filters. A student attempting an admin API operation is denied by the server.

**Completion:** The user reaches the intended public page or authenticated destination with only the permissions of their role.

## F02 — Course purchase and learning

**Goal:** Move from discovery to an entitled lesson and contextual help.

1. The student browses `/courses`, applies filters, and opens `/courses/:id` to inspect the course and curriculum.
2. The student adds an eligible course to the course cart (`/cart`) and reviews its total.
3. The course checkout presents card/Stripe and manual bKash/Nagad inputs. Enrollment must be granted only after a server-confirmed eligible payment or another valid enrollment rule.
4. The enrolled course appears under `/courses/enrolled` or `/my-courses`.
5. The student opens `/courses/enrolled/:id`, watches the selected lesson, navigates modules, and sees progress.
6. The player offers Course List, AI Chating, and Transcripting tabs. In AI Chating, the student asks about the current lesson; in Transcripting, they read or search time-linked transcript segments.

**Branches and recovery:** An unenrolled student cannot access protected lesson content. A failed payment must leave enrollment unchanged. A missing video or transcript needs an explicit unavailable state. An AI chat failure leaves the lesson usable and offers retry. Switching lessons must update the player, transcript, and AI context together.

**Current limitation:** The manual bKash/Nagad form displays a submitted request but its inspected client code does not itself verify a payment. The lesson transcript service can return sample fallback segments when a real transcript is absent. Neither state should be presented as a completed payment or verified lesson transcript.

**Completion:** The student has valid course access, can continue the correct lesson, and can distinguish live lesson data from missing or fallback content.

## F03 — Book purchase and order

**Goal:** Buy physical books, digital books, or both and track the result.

1. The student browses `/books`, filters or sorts results, and opens `/books/:id` to choose an available format.
2. Items enter the book cart (`/cart`); the student reviews quantities and the order summary.
3. At `/checkout`, the student selects an existing delivery address or enters a new one **only when the cart contains a physical book**.
4. The checkout presents the applicable payment choice: full online payment, hybrid online/delivery payment for a mixed cart, or cash on delivery when a physical book is present.
5. The server creates the order; the client opens `/order-success/:orderId`. The student can later inspect `/orders`.
6. Digital access is granted according to the confirmed payment and fulfilment rule, while physical items proceed through dispatch and delivery tracking.

**Branches and recovery:** A digital-only cart does not ask for a shipping address. Missing physical delivery details block submission. Payment failure or an order API error keeps the cart visible and avoids a false success page. Mixed carts must display what is payable now and what is due on delivery. A repeated checkout request must not create an unintended duplicate order.

**Current limitation:** The `/books/purchased` shelf uses sample purchased-eBook data in the inspected client. The order and entitlement path needs end-to-end verification before the shelf is treated as proof of digital fulfilment.

**Completion:** The student has one identifiable order with clear payment, digital-access, and delivery state.

## F04 — Credits and AI MCQ practice

**Goal:** Generate a curriculum-grounded 20-question practice set without an incorrect credit charge.

### Credit top-up, when needed

1. The student opens `/wallet` or `/credits` and reviews spendable/reserved balance, packages, and transaction history.
2. They choose a published package and complete Stripe checkout.
3. The server confirms the payment and credits the wallet once. The updated balance and transaction appear in the wallet.

If payment fails or confirmation is still pending, the UI must not show a completed top-up. Retrying confirmation must not add credits again.

### Generate and take a practice exam

1. At `/exams/ai-practice`, the student selects a class. The subject list then loads for that class; the chapter list loads for the selected subject.
2. The student selects an **indexed** chapter and may enter a narrower topic. The chapter title is used when the optional topic is empty.
3. The student selects a server-configured provider/model or automatic selection. The form displays the fixed **20 questions / 10 credits** specification.
4. The client checks available credits and requests curriculum-topic validation. The server must reject unsupported scope before reserving credits or calling a generation provider.
5. The server creates a generation request, reserves the credit cost, retrieves chapter-matched curriculum evidence, generates and validates questions, and stores the complete set with source references.
6. When storage and credit capture commit successfully, the server returns the set. The student enters `/exams/session/:id`, answers questions, submits, and opens `/exams/result/:id` or exam history.

**Branches and recovery:** No indexed classes/chapters means generation cannot proceed; offer a clear empty state. An invalid topic is rejected without charge. Insufficient spendable credits opens the top-up path. A transient provider failure may try another configured candidate; otherwise the error is shown and the reservation is released. If the result of a request is uncertain after a disconnect, the student should inspect history/wallet before retrying. Duplicate submission should lead to the existing result rather than a second attempt.

**Important ordering:** Credit capture occurs when the generated set is saved successfully, **before** the student takes or submits the exam. A failed generation should release the reservation. Leaving a successfully generated exam is not itself a generation failure or an automatic credit refund.

**Completion:** One stored, source-linked practice set is available for one resolved 10-credit operation; its attempt and result can be reviewed by its owner.

## F05 — Scheduled exam and ranking

**Goal:** Publish an eligible exam, let a student complete it, and show the result.

1. An administrator opens `/admin/scheduled-exams`, creates or edits an exam, assembles questions, sets schedule and publication state, and reviews the saved record.
2. A student browses `/exams`, filters the available list, and opens `/exams/:id` for timing, subject, and status.
3. When the exam is eligible and live, the student enters `/exams/session/:id`, answers questions, and submits before the timer expires. The client also has a time-expiry submission path.
4. The server stores and scores the attempt. The student opens `/exams/result/:id`, participation history (`/exams/perticipated` in the current router), and the leaderboard.

**Branches and recovery:** An upcoming exam cannot be started early; an ended or unpublished exam cannot be started as live. A failed submission keeps the student informed so they can retry or inspect the existing result. A duplicate-submission response routes to the existing result. Ranking filters and pagination must reflect stored attempt data.

**Completion:** The eligible student has one scored attempt and can find its result and relevant ranking.

## F06 — Admin operations

**Goal:** Maintain the content and transactions behind student flows.

1. An administrator signs in and opens `/admin`; the server verifies the admin role for protected requests.
2. They choose Scheduled Exams, Orders, Credit Management, Course, or Blog from the sidebar.
3. They create, update, publish, review, or adjust a record according to that section's permissions.
4. They confirm the saved state in the admin list and, when relevant, the corresponding student-facing view.

**Branches and recovery:** Invalid form input is reported without saving. A failed mutation does not display a success state. Financial adjustments and payment reviews must retain an attributable record; duplicate actions should be identifiable. A non-admin request is rejected by the server.

**Current limitation:** The Admin Resources screen uses client seed data and local state. Resource edits there are a prototype, not persistent administration.

**Completion:** A permitted change is stored once and appears consistently in the relevant views.

## F07 — Blogs, resources, and forum

- **Blogs:** A visitor browses `/blogs` and reads `/blogs/:id`; an administrator manages posts under `/admin/blog`. Client screens and server blog routes exist, but publishing behavior still needs end-to-end acceptance.
- **Resources — prototype:** A student filters and previews `/resources` or opens `/resources/saved`. The inspected public/admin resource screens start from local seed data; persistent uploads, saves, and cross-session visibility must not be assumed.
- **Forum — prototype:** A student browses `/forum`, filters questions, opens `/forum/:id`, or asks a question. The inspected forum list uses local sample questions and React state; questions/answers are not a persistent shared community workflow yet.

## Verification checklist for later `task.md`

- Test protected routes and APIs as a visitor, student, and administrator.
- Test course payment and entitlement separately for Stripe and any manual-payment path before describing either as complete.
- Test physical-only, digital-only, and mixed book carts, including payment failure and repeated checkout.
- Test AI practice with invalid topic, insufficient credits, provider outage/fallback, disconnected request, and duplicate retry; reconcile wallet, reservation, set, and transaction records.
- Test scheduled exam timing, expiration, duplicate submission, score, history, and ranking.
- Replace or clearly mark sample transcripts, purchased eBooks, resources, and forum data before presenting them as live records.
