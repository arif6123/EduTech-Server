# EduTech — Database Schema

**Status:** Current Prisma schema reference (not a live database audit)  
**Last reviewed:** 2026-12-04  
**Related:** [PRD](PRD.md) · [User flows](userflows.md) · [Design](design.md)

## 1. Source of truth and conventions

The backend's `prisma/schema/*.prisma` files define the current data model: **38 models** across identity, learning, commerce, content, curriculum, exams, and credits. Prisma uses PostgreSQL through `DATABASE_URL` and enables the `vector` extension. This document describes the checked-in schema; it does not establish which migrations have run against a particular local or production database.

Every model has a UUID string primary key named `id`. Most models use timestamps, but their names and presence differ; the Prisma files remain authoritative for exact field types, defaults, mapped table/column names, and delete behavior. Optional fields are nullable. A Prisma `@unique` or `@@unique` constraint prevents duplicate rows for the stated key; an `@@index` supports lookup but does not imply uniqueness.

## 2. Domain map

| Schema file | Models | Main relationships and purpose |
| --- | --- | --- |
| `auth.prisma` | `User`, `AuthProvider` | One user can have multiple linked sign-in providers and owns most student records. |
| `course.prisma` | `Course`, `Section`, `Lesson`, `LessonProgress`, `CourseEnrollment` | A course has ordered sections and lessons; enrollment and per-lesson progress connect students to learning content. |
| `review.prisma` | `Review` | Course review belongs to a user and course. |
| `book.prisma` | `Book`, `BookReview` | Book catalog and user reviews. |
| `cart.prisma` | `BookCart`, `BookCartItem`, `CourseCart`, `CourseCartItem` | Separate book and course carts with item rows. |
| `order.prisma` | `BookOrder`, `BookOrderItem`, `UserBookLibrary`, `UserAddress` | Book purchases, physical delivery, digital-book entitlement, and saved addresses. |
| `payment.prisma` | `Payment`, `PaymentCourse` | Course payment intent and the courses associated with that payment. |
| `blog.prisma` | `Blog`, `BlogLike`, `BlogComment` | User-authored posts and engagement. |
| `curriculum.prisma` | `CurriculumChapter`, `KnowledgeChunk` | Curriculum metadata, page-aware source passages, and their embeddings. |
| `mcq.prisma` | `McqSet`, `McqSetKnowledgeChunk`, `QuestionBank`, `SetQuestion`, `ExamRegistration`, `ExamAttempt`, `ExamAnswer`, `AiMcqGenerationRequest` | Scheduled and AI-generated sets, reusable questions, source provenance, registration, attempts, answers, and generation telemetry. |
| `credit.prisma` | `CreditPackage`, `CreditWallet`, `CreditReservation`, `CreditTransaction`, `CreditPurchase` | Credit catalog, student balance, holds, ledger entries, and purchases. |

The course's `instructor`, `instructors`, `overview`, and `curriculum` fields are JSON; the ordered `Section` and `Lesson` models are separate relational records. `CourseEnrollment.lastLessonId` is a string field, not a declared relation to `Lesson`.

## 3. Core relationships

```mermaid
flowchart LR
    User --> CourseEnrollment --> Course
    Course --> Section --> Lesson
    User --> LessonProgress --> Lesson
    User --> BookOrder --> BookOrderItem --> Book
    User --> Payment --> PaymentCourse --> Course
    User --> CreditWallet --> CreditReservation
    CreditWallet --> CreditTransaction
    User --> CreditPurchase --> CreditPackage
    User --> AiMcqGenerationRequest --> McqSet
    CurriculumChapter --> KnowledgeChunk --> McqSetKnowledgeChunk --> McqSet
    McqSet --> SetQuestion --> QuestionBank
    McqSet --> ExamAttempt --> ExamAnswer --> QuestionBank
```

This diagram shows the principal paths. It omits some relationships for readability, including reviews, carts, blog engagement, exam registration, and the optional link from `CreditPurchase` to `CreditTransaction`.

## 4. Identity, catalog, and commerce

- **Identity:** `User.email` is unique; role is `ADMIN` or `USER`. `AuthProvider` is unique by `(provider, providerId)`, allowing multiple external identities to map to a user.
- **Course learning:** `CourseEnrollment` is unique by `(userId, courseId)` and `LessonProgress` by `(userId, lessonId)`. `Section` and `Lesson` have order fields and indexes on their parent ID plus order. `Review` is unique by `(userId, courseId)`.
- **Books:** `Book` stores catalog data, prices, stock, and an optional PDF URL. `BookReview` stores user ratings and comments. A `BookCart` and `CourseCart` are each unique per user. Book cart items are unique by `(cartId, bookId, copyType)`; course cart items by `(cartId, courseId)`.
- **Purchases:** `BookOrder` holds total, paid, and due amounts, payment method/status, delivery status, and shipping details. `BookOrderItem` stores the selected copy type, quantity, and price. `UserBookLibrary` is unique by `(userId, bookId)` and records when a digital book was unlocked. `UserAddress` stores reusable delivery addresses.
- **Course payments:** `Payment.paymentIntentId` is unique. `PaymentCourse` is unique by `(paymentId, courseId)`; successful enrollment is represented separately in `CourseEnrollment`.
- **Blog:** `Blog` belongs to an author and records visibility, pinning, tags, and view count. `BlogLike` is unique by `(userId, blogId)`; comments have no equivalent one-per-user limit.

The existing course/book/order/payment price and amount fields use Prisma `Float`. Credit package prices and credit-purchase amounts use `Decimal(10, 2)`. These are distinct schema choices; do not assume identical monetary precision across domains.

## 5. Curriculum and MCQ data

`CurriculumChapter` identifies a chapter by a unique `chapterCode` and stores class, subject, bilingual titles, curriculum year, source document, source type, and publication state. Its `(classLevel, subject, curriculumYear)` and `(classLevel, subject, isPublished)` indexes support the dependent class → subject → chapter selectors. `KnowledgeChunk` stores page number, within-page index, text, and an optional `vector(768)` embedding. `(chapterId, pageNumber, chunkIndex)` is unique; a chapter has many chunks.

`McqSet` represents either `SCHEDULED` or `AI_GENERATED` exams. Schedule fields are nullable so AI practice sets need no start/end time. `QuestionBank` stores the question, four options, correct option, explanation, class/subject/chapter, source (`ADMIN` or `AI`), and an optional `vector(768)` embedding. `SetQuestion` links reusable questions to sets, with unique `(setId, questionId)` and `(setId, questionOrder)` keys.

`McqSetKnowledgeChunk` links the ordered retrieved passages to a set, including similarity. Its unique `(setId, chunkId)` and `(setId, contextOrder)` constraints preserve source membership and ordering. `ExamRegistration` and `ExamAttempt` each allow one row per `(setId, studentId)`. `ExamAnswer` permits one answer row per `(attemptId, questionId)`; answer selection and correctness may be null. Attempt score is nullable `Decimal(10, 2)` so an ungraded attempt is distinguishable from a zero score.

`AiMcqGenerationRequest` records the requesting user, input scope, requested and actual AI provider/model, fallback use, provider attempt count, status, failure code, retrieval/generation durations, question counts, and timestamps. An optional, unique `mcqSetId` links a request to its resulting set. The schema tracks `PENDING`, `GENERATING`, `COMPLETED`, and `FAILED`; it does not by itself establish an asynchronous worker or retry queue.

## 6. Credit data and integrity

| Model | Important fields and constraints |
| --- | --- |
| `CreditPackage` | Named credit quantity, `Decimal(10, 2)` price, active flag. |
| `CreditWallet` | Unique `studentId`; integer `balance` and `reservedBalance`, both defaulting to zero. |
| `CreditReservation` | Unique `referenceId`, amount, and `RESERVED` / `CAPTURED` / `RELEASED` status; indexed by `(walletId, status)`. |
| `CreditTransaction` | Type, amount, `balanceAfter`, optional reference, unique `idempotencyKey`; indexed by `(walletId, createdAt)` and `referenceId`. |
| `CreditPurchase` | Student, package, credit and amount snapshot, payment provider, unique optional `paymentReference`, purchase status, and unique optional link to its credit transaction; indexed by `(studentId, status)`. |

A wallet belongs to a user. A reservation belongs to a wallet and uses `onDelete: Restrict`; its reference identifies one held operation. A purchase belongs to a student and package and may point to the ledger transaction that credited the wallet. `CreditTransactionType` distinguishes `PURCHASE`, `USAGE`, `REFUND`, `BONUS`, `ADJUSTMENT`, `RESERVE`, and `RELEASE`. The schema keys support idempotency and audit lookup, while balance sufficiency, state transitions, and atomic updates are application/transaction responsibilities.

## 7. Schema maintenance and limits

Change the relevant backend `prisma/schema/*.prisma` file and add/apply a Prisma migration when persistence changes. Validate the merged schema and migration in the server project, then update this reference if models or constraints change. A Docker image contains application code and migration files; it does not carry the local database rows or Docker volume into a separate deployment. Check the target database and migration state independently before assuming parity.

The forum UI and current resource prototype are not represented by dedicated Prisma models in this schema. The schema also does not specify an explicit vector index in Prisma for the embedding fields; inspect SQL migrations for database-level vector indexes before making performance claims. This reference intentionally describes structure, not row counts, seed data, or production contents.
