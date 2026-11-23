import { prisma } from "../../config/prisma";
import { generateBatchEmbeddings } from "../../utils/embedding";

interface IRetrieveCurriculumInput {
  classLevel: number;
  subject: string;
  chapterCode: string;
  topic: string;
  limit?: number;
}

export interface IRetrievedKnowledgeChunk {
  id: string;
  chapterId: string;
  chapterCode: string;
  chapterTitle: string;
  pageNumber: number;
  chunkIndex: number;
  heading: string | null;
  content: string;
  similarity: number;
}

/**
 * Embed only the topic; exact class, subject and chapter boundaries are enforced by SQL.
 */
const buildRetrievalQuery = (input: IRetrieveCurriculumInput): string => {
  return input.topic.trim();
};

/**
 * Find the curriculum passages closest to the selected class, subject and topic.
 */
const retrieveRelevantChunks = async (
  input: IRetrieveCurriculumInput
): Promise<IRetrievedKnowledgeChunk[]> => {
  const limit = Math.min(Math.max(input.limit ?? 5, 1), 10);
  const retrievalQuery = buildRetrievalQuery(input);

  // Represent the curriculum selection with the same embedding model used at ingestion.
  const embeddings = await generateBatchEmbeddings([retrievalQuery]);
  const queryEmbedding = embeddings[0];

  if (!queryEmbedding || queryEmbedding.length !== 768) {
    throw new Error(
      "Failed to generate a valid curriculum retrieval embedding."
    );
  }

  const vector = `[${queryEmbedding.join(",")}]`;

  // pgvector cosine distance orders the most semantically similar chunks first.
  return prisma.$queryRaw<IRetrievedKnowledgeChunk[]>`
    SELECT
      kc.id,
      kc.chapter_id AS "chapterId",
      cc.chapter_code AS "chapterCode",
      cc.chapter_title AS "chapterTitle",
      kc.page_number AS "pageNumber",
      kc.chunk_index AS "chunkIndex",
      kc.heading,
      kc.content,
      1 - (kc.embedding <=> ${vector}::vector) AS similarity
    FROM knowledge_chunks kc
    INNER JOIN curriculum_chapters cc
      ON cc.id = kc.chapter_id
    WHERE cc.class_level = ${input.classLevel}
      AND LOWER(cc.subject) = LOWER(${input.subject})
      AND cc.chapter_code = ${input.chapterCode}
      AND kc.embedding IS NOT NULL
    ORDER BY kc.embedding <=> ${vector}::vector
    LIMIT ${limit};
  `;
};

export const CurriculumRetrievalService = {
  retrieveRelevantChunks,
};
