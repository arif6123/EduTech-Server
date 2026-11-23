# NCTB Grounded AI MCQ Generation Implementation Guide

This guide defines a proof of concept for generating MCQs that stay inside the Bangladesh NCTB curriculum. Start with one class, one subject, and two official chapter PDFs. The system must validate the selected curriculum scope, retrieve relevant textbook passages, and only then ask Gemini to generate questions from those passages.

The first release should prioritize syllabus accuracy and traceable source evidence before supporting more classes and subjects.

## 1. Target behavior

1. A student selects a class, subject, chapter, and optional topic.
2. The backend confirms that the chapter belongs to the selected class and subject.
3. The backend retrieves relevant passages from the indexed NCTB chapter.
4. If the topic has insufficient curriculum evidence, the request is rejected before charging credits or calling Gemini.
5. If the topic is valid, the retrieved passages are added to the Gemini prompt.
6. Gemini generates Bangla MCQs using only those passages.
7. The existing vector logic removes duplicate questions and questions already attempted by the student.
8. Each saved question keeps its supporting source chunk and page references.

## 2. Proof of concept scope

- One class, such as Class 11
- One subject, such as Physics
- Two chapters with clearly different content
- Official NCTB chapter PDFs or chapter extracts
- Bangla MCQ generation
- Twenty questions per request, matching the current application
- A controlled chapter dropdown
- An optional free-text topic validated inside the selected chapter

## 3. Architecture

```mermaid
flowchart TD
    A[Admin provides two NCTB chapter PDFs] --> B[Extract text by page]
    B --> C[Clean and split text into overlapping chunks]
    C --> D[Create 768 dimensional embeddings]
    D --> E[Store chunks and curriculum metadata in PostgreSQL]
    F[Student selects class subject chapter and topic] --> G[Filter by curriculum metadata]
    G --> H[Search relevant chunks with pgvector]
    H --> I{Enough curriculum evidence}
    I -- No --> J[Reject and suggest valid topics]
    I -- Yes --> K[Add retrieved passages to Gemini prompt]
    K --> L[Generate candidate MCQs]
    L --> M[Run existing duplicate and attempt history checks]
    M --> N[Save MCQ set and source references]
```

Curriculum retrieval and question duplicate detection are separate operations:

- Curriculum retrieval searches NCTB textbook chunks before generation.
- Duplicate detection searches the question bank after generation.

## 4. Prepare the source PDFs

1. Choose the exact NCTB edition and record its publication year.
2. Select one class and one subject.
3. Identify the page ranges for two chapters.
4. Confirm whether the PDF contains selectable text.
5. If the PDF is scanned, run OCR and inspect Bangla text, formulas, symbols, tables, and headings manually.
6. Keep the original PDF unchanged for auditing and future reprocessing.
7. Exclude front matter, unrelated chapters, answer keys, repeated headers, footers, and page furniture.

Bad extraction produces bad retrieval even when the vector search works correctly. Compare extracted text against several original pages before continuing.

## 5. Define curriculum metadata

Every document and chunk needs metadata that enforces syllabus boundaries.

| Field | Example | Purpose |
| --- | --- | --- |
| `classLevel` | `11` | Restricts retrieval to the selected class |
| `subject` | `Physics` | Restricts retrieval to the selected subject |
| `chapterCode` | `PHY11_CH02` | Provides a stable internal identifier |
| `chapterTitle` | `ভেক্টর` | Provides the display name |
| `chapterAliases` | `Vectors`, `Vector` | Supports Bangla and English input |
| `curriculumYear` | `2026` | Separates curriculum editions |
| `sourceDocument` | `NCTB Physics Class 11` | Identifies the source textbook |
| `pageNumber` | `25` | Supports verification and citation |
| `chunkIndex` | `14` | Preserves source order |
| `content` | Extracted passage | Supplies grounding evidence |
| `embedding` | `vector(768)` | Enables semantic retrieval |

Use stable codes internally. Display labels can change without breaking stored relationships.

## 6. Add curriculum storage models

Textbook evidence should use a separate table from `QuestionBank`.

```prisma
model CurriculumChapter {
  id             String           @id @default(uuid())
  classLevel     Int
  subject        String
  chapterCode    String           @unique
  chapterTitle   String
  chapterAliases String[]         @default([])
  curriculumYear Int
  sourceDocument String
  chunks         KnowledgeChunk[]
  createdAt      DateTime         @default(now())
  updatedAt      DateTime         @updatedAt

  @@index([classLevel, subject])
}

model KnowledgeChunk {
  id          String            @id @default(uuid())
  chapterId   String
  pageNumber  Int?
  chunkIndex  Int
  heading     String?
  content     String            @db.Text
  embedding   Unsupported("vector(768)")
  chapter     CurriculumChapter @relation(fields: [chapterId], references: [id], onDelete: Cascade)
  createdAt   DateTime          @default(now())

  @@unique([chapterId, pageNumber, chunkIndex])
  @@index([chapterId])
}
```

The final schema may need a raw SQL migration for the vector column and vector index, following the approach already used by the question bank.

## 7. Extract and clean PDF text

Create an explicit ingestion script or an admin-only ingestion process.

1. Read the PDF page by page.
2. Preserve the original page number.
3. Normalize Unicode without damaging Bangla characters.
4. Remove repeated headers, footers, and standalone page numbers.
5. Join lines broken only by PDF layout.
6. Preserve meaningful headings, definitions, formulas, and examples.
7. Flag pages with poor OCR for manual correction.
8. Save extraction statistics and errors.

Do not regenerate or ingest all documents whenever the server starts. Ingestion should be an explicit operation.

## 8. Split the text into chunks

Start with these values and tune them after testing:

- Chunk size: approximately 400 to 700 tokens
- Overlap: approximately 80 to 120 tokens
- Split at chapter headings and paragraph boundaries when possible
- Never combine two chapters in one chunk

Each chunk should be understandable on its own. Keep a definition with its explanation and a worked example with the formula it uses.

Build the embedding input from the chapter title, local heading, and chunk content:

```text
Class 11 Physics
Chapter: Vectors
Section: Vector addition

<chunk content>
```

## 9. Generate and store embeddings

Reuse the existing Gemini embedding utility with 768-dimensional output.

For every chunk:

1. Generate the embedding.
2. Store the content, embedding, page number, and chapter relationship.
3. Make ingestion idempotent using the chapter, page, and chunk identity.
4. Record failed chunks so they can be retried without repeating successful work.

## 10. Retrieve curriculum context

Create a retrieval function similar to:

```ts
retrieveCurriculumContext({
  classLevel,
  subject,
  chapterCode,
  topic,
  limit: 8,
});
```

The function should:

1. Validate the class, subject, and chapter relationship.
2. Normalize the topic and supported aliases.
3. Embed the topic query.
4. Filter chunks by the exact selected chapter.
5. Rank only those filtered chunks using cosine similarity.
6. Return content, similarity, page number, and chunk ID.
7. Remove nearly identical adjacent results.

Do not use vector similarity alone to decide the class or chapter. Exact metadata filtering provides the syllabus boundary. Vector similarity ranks passages inside that boundary.

Conceptual pgvector query:

```sql
SELECT
  kc.id,
  kc.content,
  kc.page_number,
  1 - (kc.embedding <=> $1::vector) AS similarity
FROM knowledge_chunk kc
JOIN curriculum_chapter cc ON cc.id = kc.chapter_id
WHERE cc.class_level = $2
  AND cc.subject = $3
  AND cc.chapter_code = $4
ORDER BY kc.embedding <=> $1::vector
LIMIT $5;
```

## 11. Validate the selected topic

A chapter selected from the curriculum dropdown is structurally valid. A free-text topic must also have enough evidence inside that chapter.

Initial policy:

1. Retrieve up to eight chunks.
2. Require multiple useful chunks above a tested similarity threshold.
3. Reject the request when the evidence is insufficient.
4. Return chapter headings or aliases as suggestions.

Do not choose the final threshold without evaluation. Test:

- Exact Bangla topic names
- Exact English aliases
- Common spelling mistakes
- Related topics inside the chapter
- Topics from the other indexed chapter
- Topics from another subject
- Completely unrelated topics

## 12. Ground the Gemini prompt

Curriculum retrieval should run before the current `generateQuestions` function calls Gemini.

```text
You are an MCQ author for Bangladesh NCTB students.

Class: 11
Subject: Physics
Chapter: Vectors
Requested topic: Vector addition

Use only the curriculum excerpts below. Do not introduce facts that are absent
from these excerpts. If the excerpts are insufficient, return
insufficient_context instead of inventing questions.

SOURCE chunk_123 page 24
<retrieved curriculum passage>

SOURCE chunk_124 page 25
<retrieved curriculum passage>

Generate the required MCQs in Bangla. Include the supporting source chunk IDs
for each question.
```

Extend the Gemini response schema so every question includes `sourceChunkIds`.

```json
{
  "question": "...",
  "options": {
    "A": "...",
    "B": "...",
    "C": "...",
    "D": "..."
  },
  "correctAnswer": "A",
  "explanation": "...",
  "sourceChunkIds": ["chunk_123"]
}
```

## 13. Validate generated questions

RAG reduces hallucination but does not eliminate it. Validate every candidate before saving it.

1. Confirm that the correct answer is A, B, C, or D.
2. Confirm that every option and explanation is non-empty.
3. Require at least one source chunk.
4. Confirm that every cited chunk belongs to the selected chapter.
5. Confirm that the explanation is supported by the cited content.
6. Reject unsupported questions.
7. Run the existing question embedding and duplicate search.
8. Exclude questions already attempted by the student.
9. Generate replacements when too many candidates fail.

For the proof of concept, manually review samples from every generation run.

## 14. Preserve the current duplicate workflow

Keep the current question-bank vector logic after adding RAG:

- Curriculum retrieval provides textbook evidence before generation.
- The question-bank similarity search identifies duplicate questions after generation.
- Student attempt history prevents repeated questions.
- Question-bank fallback can fill missing slots with appropriate existing questions.

Use separate tables and separate similarity thresholds for curriculum chunks and assessment questions.

## 15. Update the API contract

Add a stable chapter identifier to the AI MCQ request:

```json
{
  "classLevel": 11,
  "subject": "Physics",
  "chapterCode": "PHY11_CH02",
  "topic": "Vector addition",
  "title": "Vector Practice"
}
```

Recommended request sequence:

1. Validate the request fields.
2. Confirm that the chapter belongs to the class and subject.
3. Retrieve curriculum evidence and validate the topic.
4. Create the generation request record.
5. Spend credits only after curriculum validation succeeds.
6. Call Gemini with retrieved context.
7. Validate, deduplicate, and save the questions.
8. Use the existing refund path if generation fails after charging.

Recommended error codes:

- `CURRICULUM_CHAPTER_NOT_FOUND`
- `TOPIC_OUTSIDE_CURRICULUM`
- `INSUFFICIENT_CURRICULUM_CONTEXT`
- `CURRICULUM_RETRIEVAL_FAILED`

## 16. Update the frontend

1. Load available classes from a curriculum catalog API.
2. Load subjects after a class is selected.
3. Load chapters after a subject is selected.
4. Use a chapter dropdown rather than unrestricted chapter text.
5. Allow an optional topic inside the chapter.
6. Show suggested topics when validation fails.
7. Disable generation until required selections are valid.
8. Display a curriculum-specific error rather than a generic server error.

The frontend should send stable codes. The backend remains responsible for verifying all relationships.

## 17. Suggested catalog endpoints

```text
GET /api/curriculum/classes
GET /api/curriculum/classes/:classLevel/subjects
GET /api/curriculum/classes/:classLevel/subjects/:subject/chapters
POST /api/curriculum/validate-topic
```

Example topic validation request:

```json
{
  "classLevel": 11,
  "subject": "Physics",
  "chapterCode": "PHY11_CH02",
  "topic": "Vector addition"
}
```

## 18. Test plan for two chapters

| Test | Expected result |
| --- | --- |
| Exact topic from Chapter A | Retrieve Chapter A and generate supported questions |
| Exact topic from Chapter B | Retrieve Chapter B and generate supported questions |
| Chapter A topic with Chapter B selected | Reject as outside the selected chapter |
| Topic from another subject | Reject before Gemini |
| Valid Bangla alias | Accept |
| Valid English alias | Accept when configured |
| Minor spelling variation | Accept or provide a useful suggestion |
| Unrelated topic | Reject before Gemini |
| Empty topic with a valid chapter | Generate from the full chapter if allowed |
| Poor or missing PDF text | Return insufficient context |
| Duplicate generated question | Reuse or reject through current vector logic |
| Previously attempted question | Exclude for that student |

For every accepted test, manually verify:

- Question text
- Correct answer
- Explanation
- Cited source passage
- Chapter
- PDF page

## 19. Quality measurements

Track:

- Valid topics correctly accepted
- Invalid topics correctly rejected
- Chapter leakage
- Questions supported by retrieved passages
- Duplicate rate after filtering
- Generation failure rate
- Retrieval latency
- Generation latency
- Cost per successful MCQ set

Do not expand to more classes until chapter leakage is near zero in the evaluation set and unsupported topics are consistently rejected.

## 20. Implementation checklist

### Accepted proof-of-concept scope

- Curriculum year: `2026`
- Source type: `SYNTHETIC_PROTOTYPE`
- Class: `9`
- Subject: `Physics`
- Chapter `PHY09_MOTION`: Motion / গতি
- Chapter `PHY09_REFLECTION_OF_LIGHT`: Reflection of Light / আলোর প্রতিফলন
- Embedding model: `gemini-embedding-001`
- Embedding dimensions: `768`
- Retrieval limit: `5`
- Minimum topic similarity: `0.62`
- Minimum context similarity: `0.58`
- Exact configured chapter titles and aliases are accepted structurally.

### Operational commands

```bash
# Extract, clean, and preview page-aware chunks from the source PDFs.
npm run curriculum:preview

# Generate embeddings and idempotently upsert chapters and chunks.
npm run curriculum:ingest

# Run the repeatable two-chapter retrieval and traceability evaluation.
npm run curriculum:evaluate

# Start the complete local Docker application.
docker compose up -d
```

Repeated ingestion preserves existing knowledge-chunk IDs so historical MCQ
source links remain valid. The verified prototype contains 2 chapters and 20
knowledge chunks, all with 768-dimensional vectors and no duplicate chunk
positions.

The final evaluation passes 12 of 12 cases, including Bangla and English
topics, configured aliases, minor spelling variation, cross-chapter rejection,
invalid metadata rejection, and stored-source chapter isolation.

- [x] Select the class, subject, curriculum edition, and two PDFs.
- [x] Define chapter codes, display names, and aliases.
- [x] Add curriculum chapter and knowledge chunk models.
- [x] Add the database migration for vector storage.
- [x] Build page-aware PDF extraction.
- [x] Clean and manually verify extracted Bangla text.
- [x] Implement chunking and idempotent ingestion.
- [x] Generate and store chunk embeddings.
- [x] Implement metadata-filtered vector retrieval.
- [x] Implement topic validation and suggestions.
- [x] Add retrieved context to the Gemini prompt.
- [x] Store source references with generated MCQ sets.
- [x] Keep existing duplicate and attempt-history checks.
- [x] Update the request validation and API types.
- [x] Add frontend class, subject, and chapter selectors.
- [x] Run the two-chapter evaluation set.
- [x] Tune chunk size, retrieval limit, and similarity thresholds.
- [x] Document the accepted curriculum edition and ingestion procedure.

## 21. Definition of done

The proof of concept is complete when a student can select either indexed chapter, enter a supported topic, and receive Bangla MCQs whose answers can be traced to the correct PDF passages and pages.

Out-of-chapter and out-of-subject topics must be rejected before Gemini generation. Existing duplicate and student-history checks must continue to work. Repeating PDF ingestion must not create duplicate chunks.
