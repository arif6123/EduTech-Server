# EduTech — Product and System Design

**Status:** Current-state design draft from the client and server source  
**Last reviewed:** 2026-12-04  
**Related:** [PRD](PRD.md) · [User flows](userflows.md)

## 1. Purpose and boundaries

This document describes how EduTech is arranged today and the visual patterns that keep its pages coherent. The PRD owns product requirements; `userflows.md` owns user journeys; `techstack.md` will explain technology choices; `database_schema.md` will describe tables and relations. A diagram here describes source-code structure, not a verified production deployment or a future architecture promise.

EduTech has two main user-facing surfaces:

- **Public/student web app:** catalog browsing, checkout, enrolled learning, books, exams, wallet, blogs, and prototype community/resource pages.
- **Admin panel:** overview, scheduled exams, orders, credits, courses, resources, and blogs. The resource screen currently uses client seed data.

The course player and exam session use focused layouts that do not simply repeat the public catalog shell.

## 2. Current system context

```mermaid
flowchart LR
    U[Visitor / student / administrator] --> C[React web client]
    C -->|RTK Query + Axios, cookies| A[Express REST API /api]
    A --> M[Domain modules]
    M --> P[(PostgreSQL + pgvector via Prisma)]
    M --> AI[Configured AI providers]
    M --> S[Stripe]
    M --> CL[Cloudinary]
    A -->|JSON responses| C
```

The server is a **modular monolith**: one Express API process with domain modules for accounts, courses, lessons, books, orders, payments, credits, curriculum, AI MCQs, attempts, scheduled exams, blogs, and administration. Routes call controllers/services; Prisma owns persistence. The client renders route-level screens and calls those modules through shared API endpoints. The client and server live in separate repositories.

There is no Redis cache, background job queue, or separate worker in the inspected current architecture. An AI generation request is handled within the API request path, even though the database records generation states. Such distributed components belong to a future design only if approved and implemented.

## 3. Ownership and trust boundaries

| Concern | Source of truth | Client responsibility |
| --- | --- | --- |
| Identity and role | Server token verification and user record | Present sign-in/profile UI and send credentialed requests. |
| Catalog and enrollment | Server course, book, cart, payment, and enrollment records | Search/filter results, collect choices, and show confirmed state. |
| Curriculum availability | Server curriculum chapters and indexed chunks | Build dependent class → subject → chapter controls from returned data. |
| Exam questions and results | Server exam sets, answers, attempts, and scoring | Present session controls and submit selected answers. |
| Credits and payments | Server wallet, reservation, transaction, purchase, and provider confirmation | Show balances, initiate checkout, and refresh after confirmation. |
| Forum and resource prototype content | Local client seed/state today | Clearly distinguish demo content from persisted shared records. |

Protected API operations use server-side role checks. The `/admin` route also has a client guard for navigation, but it is not a security boundary. Credentialed Axios requests use cookies; provider secrets and payment verification remain on the server.

## 4. Client page composition

### Public/student shell

`CommonLayout` places a sticky white navbar above a centered content area (`max-w-[1256px]`) and a footer below. The navbar uses the sky-blue EduTech wordmark, search trigger, navigation links, and account/wallet actions where available. Public listing pages use `PublicPageBanner`: a full-viewport-width **solid `sky-500`** band with one left-aligned white title. Catalog content then uses pale-slate surroundings and white surfaces.

Courses and books use a filter sidebar plus result area. At narrower widths, filters move to a drawer and card grids reduce columns. Lists use the shared pagination control. The course player uses its own lesson header, video area, and right sidebar with Course List, AI Chating, and Transcripting tabs. The exam portal uses a dedicated question/timer/navigation layout so the student can focus on the attempt.

### Admin shell

`DashboardLayout` places the admin sidebar and a compact white header around a pale-slate work area. Page-level headers, KPI cards, filter/result panels, and tables share the same alignment and restrained border/shadow treatment. `AdminDataPanel` provides a white rounded shell for toolbars and their result lists, avoiding inconsistent detached filter heights. Admin pages should preserve their own actions and data behavior when using that shell.

### Content and state placement

- Route-level screens belong in `src/pages`; shared layout and reusable controls belong in `src/components`.
- Server data is requested and cached through feature endpoints in `src/redux`, built on one RTK Query `baseApi` and credentialed Axios base query.
- Local form, tab, modal, and filter state stays near its owning page. Persisted records must come from an API rather than being inferred from local UI state.
- Loading, empty, error, and success views must each describe the actual request state. A success toast alone is not proof of a completed payment or saved record.

## 5. Visual language and reusable patterns

| Element | Current design rule | Reference |
| --- | --- | --- |
| Palette | Sky blue for primary actions and selection; white cards; pale-slate page canvas; dark navy/slate text. Semantic accents distinguish KPI categories. | `EduTech-Client/src/index.css`, existing page components |
| Public page banner | Solid `bg-sky-500`, title only, centered inner width `1256px`; no decorative hero elements by default. | `EduTech-Client/.agents/page-header-design.md` |
| Small KPI cards | Consistent compact white cards with subtle border, semantic icon, and restrained three-layer wave at the bottom-right. The shared admin KPI implementation uses `min-h-[120px]`. | `EduTech-Client/.agents/card-corner-design.md`, `EduTech-Client/src/components/ui/card-corner-wave.tsx` |
| Segmented filter tabs | Muted rounded track, white animated active pill, sky active text, stable labels/counts. A tab group needs its own `layoutId`. Other existing tab families, such as the exam underline, retain their page context. | `EduTech-Client/.agents/tab-design.md` |
| Pagination | Shared `AppPagination` controls: 36px-tall buttons, sky active page, Prev/Next text, windowed page numbers, no control for a one-page result. | `EduTech-Client/.agents/pagination-design.md` |
| Admin filter/results | One bounded panel for connected toolbar and list/table content; search and filters keep their current API semantics. | `EduTech-Client/src/components/ui/admin-data-panel.tsx` |
| Dark mode | Pair light surfaces and slate text with existing dark variants; preserve accent meaning and readable contrast. | `EduTech-Client/src/index.css` and nearby components |

The corner wave is decoration, not a data chart: three filled curves at `132 × 72px`, approximately 6%, 10%, and 16% opacity, clipped inside the card. Text and controls stay above it. Do not scale it into the primary content area. Icons come from the established icon set, not emoji.

Motion is restrained and functional: active tabs may glide with the existing Motion spring, while loading, opening, and page transitions should avoid blocking a task or moving data under a user's pointer. Controls retain visible focus, keyboard use, and semantic disabled states. Respect reduced-motion preferences when adding new animation.

## 6. Key system interactions

### Curriculum-grounded AI practice

```mermaid
sequenceDiagram
    participant Student
    participant Client
    participant API
    participant DB as PostgreSQL / pgvector
    participant AI as AI provider
    Student->>Client: Select class, subject, chapter, optional topic
    Client->>API: Load curriculum options and validate topic
    API->>DB: Check indexed scope and retrieve evidence
    API-->>Client: Valid scope or rejection
    Student->>Client: Request 20-question set
    Client->>API: Generate with provider/model choice
    API->>DB: Record request and reserve 10 credits
    API->>DB: Retrieve chapter-matched chunks
    API->>AI: Generate grounded candidates
    AI-->>API: Candidate questions or transient failure
    API->>DB: Resolve question matches, save set and sources, capture credits
    API-->>Client: Stored set for exam session
```

The provider catalog exposes only configured choices. The server may try another configured candidate on an eligible transient failure. Question embeddings are generated in a batch and vector similarity is used for question-bank reuse; source chunks remain separate from the question bank. The generation request records states and metrics. If generation fails after a reservation, the API attempts to release credits and mark the request failed. A process crash, timeout, or unknown client result requires reconciliation; this document does not assume those cases are already fully solved.

**Transaction boundary:** credit capture happens with successful MCQ set persistence, before the student takes the exam. Attempt submission and scoring are a later operation. See [F04](userflows.md#f04--credits-and-ai-mcq-practice) for user-visible branches.

### Commerce and learning

Course and book catalogs load from their respective API modules. Course purchase/enrollment must establish server-side entitlement before the lesson player grants access. Book checkout handles physical, digital, and mixed carts, with address and payment choices based on format. Stripe confirmation and order state belong to the server; an unverified client payment form cannot grant entitlement. Wallet purchases and book/course orders are separate business records and must not be conflated with AI credit spending.

### Scheduled exams

Admin exam management creates, edits, schedules, and publishes exam records. Student pages read eligible exams, display their status, and open a session. Attempt submission sends answers to the server for scoring; results and leaderboard read stored data. The UI includes a time-expiry submission path and handles duplicate-submission responses by routing to an existing result. Server rules remain authoritative for timing and eligibility.

## 7. Failure, data integrity, and observability

- **AI generation:** show invalid curriculum, insufficient credits, provider outage, and unknown-result states distinctly. Record generation lifecycle, provider/model outcome, retrieval metrics, and wallet reservation resolution; do not retry a charge blindly.
- **Payments/orders:** confirm a successful provider outcome on the server before marking a purchase complete. Repeated callbacks or confirmations must not duplicate credits or entitlements. Mixed book orders need clear paid/due amounts.
- **Exams:** repeated submission should resolve to one attempt/result. The UI must not claim a score when the server rejected or could not save answers.
- **Access:** role and ownership checks belong to the API. Client guards improve navigation only.
- **Content provenance:** separate real transcript and purchased-item data from local fallbacks. Forum and resources currently use local data and should be labeled or integrated before public claims of persistence.

The code records some AI generation measurements, but there is no verified end-to-end dashboard or agreed service-level target in the inspected sources. Numerical performance and availability claims require measurement before inclusion in product material.

## 8. Open design decisions

1. Decide the launch scope for resource/forum persistence and real purchased-eBook entitlements.
2. Decide how the UI should represent an AI generation request whose client connection ended before a definitive response; align it with server reconciliation and wallet history.
3. Define payment-confirmation behavior for manual bKash/Nagad requests before treating that path as completed enrollment.
4. Confirm supported curriculum editions/chapters and display the coverage clearly in the generator.
5. Set measurable accessibility, performance, and reliability targets after baseline testing; record work in `task.md` rather than presenting proposed components as current architecture.
