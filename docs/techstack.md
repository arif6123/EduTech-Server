# EduTech — Technology Stack

**Status:** Current dependencies and integration boundaries from client and server source  
**Last reviewed:** 2026-12-04  
**Related:** [PRD](PRD.md) · [Design](design.md) · [Database schema](database_schema.md) · [Delivery tasks](task.md)

## 1. Repository split

EduTech is a React web client and an Express API in separate repositories. The client renders the public, student, and admin experiences. The server handles authorization, business rules, persistence, AI generation, and payment confirmation. This document describes checked-in code and dependencies, not a verified production inventory.

| Layer | Current technology | Role |
| --- | --- | --- |
| Client runtime and build | React 19, TypeScript 5.8, Vite 7 | Browser application and production bundle. |
| Routing and state | React Router 7, Redux Toolkit, RTK Query, React Redux, Axios | Navigation, API data fetching/cache, and credentialed requests. |
| UI and forms | Tailwind CSS 4, Radix UI, shadcn-style components, Motion, React Hook Form, Zod | Responsive components, interactions, form state, and validation. |
| Server runtime and API | Node.js, Express 5, TypeScript 5.9 | Modular REST API with domain routes, controllers, and services. |
| Persistence | PostgreSQL, Prisma 6, pgvector extension | Relational records, transactions, migrations, curriculum/question embeddings, and vector similarity lookup. |
| Identity | JWT, bcryptjs, HTTP cookies | Signed-in access, password hashing, and server-side role/ownership checks. |
| AI | Google GenAI SDK and configured provider integrations | Curriculum-grounded MCQ generation, embeddings, provider/model selection, and lesson AI features. Availability depends on server configuration. |
| Commerce and media | Stripe, Cloudinary, Multer | Payment integration, media storage, and uploads. |

The server's `prisma/schema/*.prisma` files define data structure. The API also uses Zod for input validation. The browser must not hold provider secrets or decide whether a payment or credit operation succeeded.

## 2. Important data paths

**Learning:** Catalog and enrollment records come from the server. The client reads entitled courses and lessons through API endpoints, renders video/transcript and progress, and sends progress changes back to the API.

**AI practice:** The server reads indexed `CurriculumChapter` and `KnowledgeChunk` records, retrieves evidence using pgvector, calls a configured AI provider, and saves `McqSet`, source links, and question-bank rows. `AiMcqGenerationRequest` records status and timing. Credit reservation/capture happens on the server; the student browser displays the returned result.

**Commerce:** Stripe handles configured payment flows. The server records course payments, book orders, and credit purchases separately. Cloudinary stores uploaded media; the database stores references and application records.

## 3. Environment and deployment boundaries

The server Dockerfile builds the TypeScript app, generates Prisma Client, and starts with `prisma migrate deploy` and startup user seeding before running the server. A pushed Docker image contains code; it does not include a local PostgreSQL volume or its rows. Local and deployed environments may use separate databases and require independent configuration and migration checks.

The client builds with `npm run build` (`tsc -b && vite build`). The server builds with `npm run build` (`tsc`). Server Prisma commands target the `prisma/schema` directory. Environment-specific keys and database URLs belong in secret configuration, never in this document.

## 4. Current limits and future decisions

- The inspected stack does **not** include a Redis cache, background worker/queue, or distributed rate limiter. These are design options tracked in [task.md](task.md), not shipped components.
- Forum and Resources are client prototypes in the current scope; their visible UI does not imply server persistence.
- The purchased eBook shelf and manual payment path need the end-to-end checks described in [task.md](task.md).
- Dependency versions above are package-manifest ranges at review time. Confirm lockfiles and deployed images for exact installed versions.
