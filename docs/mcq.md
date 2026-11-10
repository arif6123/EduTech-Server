# MCQ schema and AI generation

The initial MCQ models are in `prisma/schema/mcq.prisma`. They reuse the existing UUID-based `User` and `CreditWallet`; no second user table or credit balance is introduced.

## Database setup

The migration `20261102000000_add_mcq_schema` adds six tables and their enums, indexes and foreign keys. It has been generated but not applied automatically.

Apply pending migrations against your intended database, then regenerate the client:

```sh
npx prisma migrate deploy
npm run prisma:generate
```

Changes from the initial database sketch:

- UUID IDs match the existing project.
- Schedule fields are nullable for AI practice sets.
- `isPublished` defaults to false; AI generation does not publish a set.
- `score` is a nullable decimal for ungraded attempts and fractional marks.
- `submittedAt`, `selectedOption` and `isCorrect` are nullable for unfinished work.
- `deadlineAt` can store the server-calculated attempt deadline.
- One attempt per student/set and unique question order within each set are enforced.
- `McqOption` restricts answers to A, B, C or D.

## Generate AI practice questions

`POST /api/ai-mcq/generate` requires the existing USER or ADMIN authentication token/cookie. Ownership comes from the authenticated user, never the request body. Blocked or deleted accounts cannot generate.

Set `GEMINI_API_KEY` in the server environment. `GEMINI_MODEL` optionally overrides the existing default.

```json
{
  "title": "Physics: Vector Practice",
  "classLevel": 11,
  "subject": "Physics",
  "topic": "Vectors"
}
```

`title` is optional. Class levels are 8–12. `count` is optional (defaults to and fixes at 20 questions). `topic` maps to `QuestionBank.chapter`.

The endpoint returns HTTP 201 with `data.id`, `data.title`, `data.type`, `data.creditsSpent` (10 credits) and `data.questions`. Each question contains `id`, `questionOrder`, `question` and `options`. Correct answers and explanations are withheld until submission.

The provider output generates a fixed 20 questions. Validated questions, bank entries and set links are saved in one atomic nested write after the AI request completes. The set has type `AI_GENERATED` and questions have source `AI`.

Correct answers and explanations are returned by the saved result endpoint after submission.

Generation costs 10 credits per exam set. If generation fails at any stage, the 10 credits are automatically refunded.

## Remaining scheduled-exam work

This change provides the schema and fixes AI generation. Scheduled exam CRUD, publishing, registration, timing enforcement, autosave, submission, scoring and leaderboards are not implemented here.

Those services must validate schedules before publishing, enforce question membership when saving answers, and prevent edits to questions used in started exams (or introduce question snapshots). Foreign keys alone do not enforce these rules. AI output format validation also does not verify factual accuracy or curriculum alignment.

## Validation

```sh
npm run prisma:validate
npx tsc --noEmit
npx eslint src/app/modules/aiMcq
node --test tests/aiMcq.test.cjs
```

The tests mock Gemini and persistence. They do not call the live provider or verify migrations against a running database.
