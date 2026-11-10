# EduTech database ERD

Source of truth: `prisma/schema/*.prisma` (34 Prisma models, PostgreSQL). This documents the **current schema**, including AI MCQ generation tracking and credit tables.

Each Mermaid block is a separate, readable ERD page. `User`, `Course`, and `Book` recur across pages as shared entities; they are each one database table. `PK` is primary key, `FK` is a Prisma foreign key, and `UK` is a unique field. An `o` end means optional/zero; `|` means one; `{` means many. Fields shown are identifiers, relationships, and important domain attributes. The Prisma schema remains authoritative for every scalar field, default, index, and database column mapping.

## Identity, courses, and progress

```mermaid
erDiagram
  User {
    String id PK
    String email UK
    String name
    String password "nullable"
    Role role
    IsActive isActive
    Boolean isDeleted
    Boolean isVerified
  }
  AuthProvider {
    String id PK
    String userId FK
    String provider
    String providerId
  }
  Course {
    String id PK
    String title
    CourseCategory category
    CourseLanguage language
    CourseClassLevel classLevel
    CourseLevel level
    Float price "nullable"
  }
  Section {
    String id PK
    String courseId FK
    String title
    Int order
  }
  Lesson {
    String id PK
    String sectionId FK
    String title
    String videoUrl
    Int order
    Boolean isPreview
  }
  LessonProgress {
    String id PK
    String userId FK
    String lessonId FK
    Boolean isCompleted
    Float lastWatchedTime
  }
  CourseEnrollment {
    String id PK
    String userId FK
    String courseId FK
    String lastLessonId "nullable; no FK relation in schema"
  }
  Review {
    String id PK
    String userId FK
    String courseId FK
    Int rating
    String message
  }

  User ||--o{ AuthProvider : authenticates_with
  Course ||--o{ Section : contains
  Section ||--o{ Lesson : contains
  User ||--o{ LessonProgress : records
  Lesson ||--o{ LessonProgress : has
  User ||--o{ CourseEnrollment : enrolls
  Course ||--o{ CourseEnrollment : receives
  User ||--o{ Review : writes
  Course ||--o{ Review : receives
```

Constraints: `AuthProvider(provider, providerId)`, `LessonProgress(userId, lessonId)`, `CourseEnrollment(userId, courseId)`, and `Review(userId, courseId)` are unique pairs. `CourseEnrollment.lastLessonId` is a scalar string, not a declared relation to `Lesson`.

## Books, carts, orders, and course payments

```mermaid
erDiagram
  User {
    String id PK
    String email UK
  }
  Book {
    String id PK
    String title
    String author
    CopyType copyType
    BookCategory category
    Float softPrice
    Float hardPrice
    Int stock
  }
  BookReview {
    String id PK
    String userId FK
    String bookId FK
    Int rating
    String comment
  }
  BookCart {
    String id PK
    String userId FK,UK
    Float totalPrice
  }
  BookCartItem {
    String id PK
    String cartId FK
    String bookId FK
    CopyType copyType
    Int quantity
    Float price
  }
  Course {
    String id PK
    String title
    Float price "nullable"
  }
  CourseCart {
    String id PK
    String userId FK,UK
    Float totalPrice
  }
  CourseCartItem {
    String id PK
    String cartId FK
    String courseId FK
    Float price
  }
  BookOrder {
    String id PK
    String userId FK
    Float totalAmount
    Float paidAmount
    Float dueAmount
    PaymentMethod paymentMethod
    PaymentStatus paymentStatus
    DeliveryStatus deliveryStatus
  }
  BookOrderItem {
    String id PK
    String orderId FK
    String bookId FK
    CopyType copyType
    Float price
    Int quantity
  }
  UserBookLibrary {
    String id PK
    String userId FK
    String bookId FK
    DateTime unlockedAt
  }
  UserAddress {
    String id PK
    String userId FK
    String address
    String phone
    Boolean isDefault
  }
  Payment {
    String id PK
    String userId FK
    String paymentIntentId UK
    Float amount
    PaymentStatus status
  }
  PaymentCourse {
    String id PK
    String paymentId FK
    String courseId FK
  }

  User ||--o{ BookReview : writes
  Book ||--o{ BookReview : receives
  User ||--o| BookCart : owns
  BookCart ||--o{ BookCartItem : contains
  Book ||--o{ BookCartItem : added_to
  User ||--o| CourseCart : owns
  CourseCart ||--o{ CourseCartItem : contains
  Course ||--o{ CourseCartItem : added_to
  User ||--o{ BookOrder : places
  BookOrder ||--o{ BookOrderItem : contains
  Book ||--o{ BookOrderItem : ordered_as
  User ||--o{ UserBookLibrary : unlocks
  Book ||--o{ UserBookLibrary : unlocked_as
  User ||--o{ UserAddress : stores
  User ||--o{ Payment : makes
  Payment ||--o{ PaymentCourse : covers
  Course ||--o{ PaymentCourse : purchased_via
```

Constraints: `BookCart.userId` and `CourseCart.userId` are unique, so each user has at most one cart of each type. `BookCartItem(cartId, bookId, copyType)`, `CourseCartItem(cartId, courseId)`, `UserBookLibrary(userId, bookId)`, and `PaymentCourse(paymentId, courseId)` are unique pairs/tuples. `BookReview` and `BookOrderItem` have no pair uniqueness constraint.

## Credits and purchases

```mermaid
erDiagram
  User {
    String id PK
    String email UK
  }
  CreditPackage {
    String id PK
    String name
    Int credits
    Decimal price
    Boolean isActive
  }
  CreditWallet {
    String id PK
    String studentId FK,UK
    Int balance
    Int reservedBalance
    DateTime lastDailyClaimAt "nullable"
  }
  CreditTransaction {
    String id PK
    String walletId FK
    CreditTransactionType type
    Int amount
    Int balanceAfter
    String referenceId "nullable"
    String idempotencyKey UK
  }
  CreditPurchase {
    String id PK
    String studentId FK
    String packageId FK
    String transactionId "FK,UK,nullable"
    String paymentReference "UK,nullable"
    CreditPurchaseStatus status
    Int credits
    Decimal amount
  }

  User ||--o| CreditWallet : has
  CreditWallet ||--o{ CreditTransaction : records
  User ||--o{ CreditPurchase : buys
  CreditPackage ||--o{ CreditPurchase : selected_in
  CreditTransaction o|--o| CreditPurchase : settles
```

`CreditPurchase.transactionId` is optional and unique. Thus one purchase may reference zero or one transaction, and one transaction may settle zero or one purchase. The wallet is one per user by the unique `studentId` constraint, even though the current Prisma back relation on `User` is declared as a list. `CreditTransaction.referenceId` is indexed but not unique.

## AI MCQ, scheduled exams, and answers

```mermaid
erDiagram
  User {
    String id PK
    String email UK
  }
  McqSet {
    String id PK
    String createdBy FK
    String title
    McqType type
    Int classLevel
    String subject
    DateTime startTime "nullable"
    DateTime endTime "nullable"
    Int durationMinutes "nullable"
    Boolean isPublished
    Int creditsSpent
  }
  QuestionBank {
    String id PK
    String question
    String optionA
    String optionB
    String optionC
    String optionD
    McqOption correctOption
    String explanation
    Int classLevel
    String subject
    String chapter
    QuestionSource source
    vector768 embedding "nullable"
  }
  SetQuestion {
    String id PK
    String setId FK
    String questionId FK
    Int questionOrder
  }
  ExamRegistration {
    String id PK
    String setId FK
    String studentId FK
    DateTime registeredAt
  }
  ExamAttempt {
    String id PK
    String setId FK
    String studentId FK
    Decimal score "nullable"
    DateTime startedAt
    DateTime deadlineAt "nullable"
    DateTime submittedAt "nullable"
  }
  ExamAnswer {
    String id PK
    String attemptId FK
    String questionId FK
    McqOption selectedOption "nullable"
    Boolean isCorrect "nullable"
  }
  AiMcqGenerationRequest {
    String id PK
    String userId FK
    String mcqSetId "FK,UK,nullable"
    AiMcqGenerationStatus status
    Int classLevel
    String subject
    String topic
    Int requestedCount
    String failureCode "nullable"
    DateTime startedAt "nullable"
    DateTime completedAt "nullable"
    DateTime failedAt "nullable"
  }

  User ||--o{ McqSet : creates
  User ||--o{ AiMcqGenerationRequest : requests
  McqSet o|--o| AiMcqGenerationRequest : generated_by
  McqSet ||--o{ SetQuestion : contains
  QuestionBank ||--o{ SetQuestion : reused_in
  User ||--o{ ExamRegistration : registers
  McqSet ||--o{ ExamRegistration : accepts
  User ||--o{ ExamAttempt : attempts
  McqSet ||--o{ ExamAttempt : attempted_as
  ExamAttempt ||--o{ ExamAnswer : records
  QuestionBank ||--o{ ExamAnswer : answered_as
```

Constraints: `SetQuestion(setId, questionId)` and `(setId, questionOrder)` are unique. `ExamRegistration(setId, studentId)`, `ExamAttempt(setId, studentId)`, and `ExamAnswer(attemptId, questionId)` are unique. `AiMcqGenerationRequest.mcqSetId` is optional and unique, so active or failed requests have no set and a completed request links to at most one set. AI and scheduled sets share `McqSet`; `type` distinguishes them. `QuestionBank.embedding` is an optional PostgreSQL `vector(768)` column.

## Blog and engagement

```mermaid
erDiagram
  User {
    String id PK
    String email UK
  }
  Blog {
    String id PK
    String authorId FK
    String title
    String content
    BlogVisibility visibility
    Boolean isPinned
    Int viewsCount
  }
  BlogLike {
    String id PK
    String userId FK
    String blogId FK
  }
  BlogComment {
    String id PK
    String userId FK
    String blogId FK
    String content
  }

  User ||--o{ Blog : authors
  User ||--o{ BlogLike : likes
  Blog ||--o{ BlogLike : receives
  User ||--o{ BlogComment : comments
  Blog ||--o{ BlogComment : receives
```

`BlogLike(userId, blogId)` is unique. Users may leave multiple comments on one blog.

## Store and edit this ERD

Keep **this file in `docs/ERD.md` in Git** next to the Prisma schema. This keeps the diagram versioned with code changes and lets GitHub render the Mermaid blocks. For a polished presentation, copy each block into a separate page of a draw.io diagram and save the optional `docs/EduTech-ERD.drawio` file in the same repository. Use **Arrange > Insert > Mermaid** in draw.io. Eraser is useful for collaborative notes and diagram as code, but the repository should remain the canonical copy; an external workspace can drift from migrations.

When the schema changes, update the Prisma model and this ERD in the same change. Phase 1.1 added `AiMcqGenerationRequest`; later Phase 1 issues will extend the diagram with idempotency and credit reservation relationships.
