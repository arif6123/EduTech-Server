import "dotenv/config";
import { CurriculumSourceType } from "@prisma/client";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { prisma } from "../app/config/prisma";
import { generateBatchEmbeddings } from "../app/utils/embedding";

interface IChapterMetadata {
  chapterCode: string;
  chapterTitle: string;
  chapterTitleBn?: string;
  chapterAliases: string[];
  sourceDocument: string;
  fileName: string;
  pageCount: number;
}

interface ICurriculumMetadata {
  classLevel: number;
  subject: string;
  subjectBn?: string;
  curriculumYear: number;
  sourceType: string;
  language: string;
  embeddingDimensions: number;
  chapters: IChapterMetadata[];
}

interface IProcessedChunk {
  chapterCode: string;
  pageNumber: number;
  chunkIndex: number;
  heading: string;
  content: string;
  characterCount: number;
  estimatedWordCount: number;
}

interface IChunkFile {
  chapter: IChapterMetadata;
  chunks: IProcessedChunk[];
}

interface IPreparedChapter {
  chapter: IChapterMetadata;
  chunks: {
    chunk: IProcessedChunk;
    embedding: number[];
  }[];
}

const projectRoot = resolve(process.cwd());
const sourceDirectory = join(
  projectRoot,
  "data",
  "nctb",
  "class-9",
  "physics"
);
const processedDirectory = join(projectRoot, "data", "nctb", "processed");
const metadataPath = join(sourceDirectory, "curriculum-metadata.json");

// Read a JSON artifact using the shape expected by the ingestion pipeline.
const readJson = <T>(filePath: string): T => {
  return JSON.parse(readFileSync(filePath, "utf8")) as T;
};

// Include curriculum identity in the embedding input so similar text remains chapter-aware.
const buildEmbeddingText = (
  metadata: ICurriculumMetadata,
  chapter: IChapterMetadata,
  chunk: IProcessedChunk
): string => {
  return [
    `Class: ${metadata.classLevel}`,
    `Subject: ${metadata.subject}`,
    `Chapter: ${chapter.chapterTitle}`,
    `Chapter Bangla: ${chapter.chapterTitleBn || ""}`,
    `Heading: ${chunk.heading}`,
    "",
    chunk.content,
  ].join("\n");
};

// Reject incomplete or malformed vectors before the database transaction starts.
const validateEmbeddings = (
  embeddings: number[][],
  expectedCount: number,
  expectedDimensions: number
): void => {
  if (embeddings.length !== expectedCount) {
    throw new Error(
      `Expected ${expectedCount} embeddings but received ${embeddings.length}.`
    );
  }

  embeddings.forEach((embedding, index) => {
    if (embedding.length !== expectedDimensions) {
      throw new Error(
        `Embedding ${index} has ${embedding.length} dimensions; expected ${expectedDimensions}.`
      );
    }

    if (embedding.some((value) => !Number.isFinite(value))) {
      throw new Error(`Embedding ${index} contains an invalid number.`);
    }
  });
};

// Generate all vectors before any persistent records are replaced.
const prepareChapters = async (
  metadata: ICurriculumMetadata
): Promise<IPreparedChapter[]> => {
  const preparedChapters: IPreparedChapter[] = [];

  for (const chapter of metadata.chapters) {
    const fileStem = chapter.fileName.replace(/\.pdf$/iu, "");
    const chunkPath = join(processedDirectory, `${fileStem}.chunks.json`);
    const chunkFile = readJson<IChunkFile>(chunkPath);

    if (chunkFile.chapter.chapterCode !== chapter.chapterCode) {
      throw new Error(
        `Chapter mismatch in ${chunkPath}: expected ${chapter.chapterCode}.`
      );
    }

    if (chunkFile.chunks.length === 0) {
      throw new Error(`No chunks were found for ${chapter.chapterCode}.`);
    }

    const embeddingTexts = chunkFile.chunks.map((chunk) =>
      buildEmbeddingText(metadata, chapter, chunk)
    );
    const embeddings = await generateBatchEmbeddings(embeddingTexts);

    validateEmbeddings(
      embeddings,
      chunkFile.chunks.length,
      metadata.embeddingDimensions
    );

    preparedChapters.push({
      chapter,
      chunks: chunkFile.chunks.map((chunk, index) => {
        const embedding = embeddings[index];
        if (!embedding) {
          throw new Error(`Missing embedding ${index} for ${chapter.chapterCode}.`);
        }

        return { chunk, embedding };
      }),
    });
  }

  return preparedChapters;
};

// Convert the manifest value into the database enum and reject unknown source types.
const resolveSourceType = (sourceType: string): CurriculumSourceType => {
  const normalized = sourceType.toUpperCase();

  if (
    !Object.values(CurriculumSourceType).includes(
      normalized as CurriculumSourceType
    )
  ) {
    throw new Error(`Unsupported curriculum source type: ${sourceType}`);
  }

  return normalized as CurriculumSourceType;
};

// Upsert chapters and chunks atomically after every embedding is ready.
const savePreparedChapters = async (
  metadata: ICurriculumMetadata,
  preparedChapters: IPreparedChapter[]
): Promise<number> => {
  const sourceType = resolveSourceType(metadata.sourceType);
  let storedChunkCount = 0;

  await prisma.$transaction(
    async (tx) => {
      for (const prepared of preparedChapters) {
        const { chapter } = prepared;
        const optionalNames = {
          ...(metadata.subjectBn ? { subjectBn: metadata.subjectBn } : {}),
          ...(chapter.chapterTitleBn
            ? { chapterTitleBn: chapter.chapterTitleBn }
            : {}),
        };

        const chapterRecord = await tx.curriculumChapter.upsert({
          where: { chapterCode: chapter.chapterCode },
          update: {
            classLevel: metadata.classLevel,
            subject: metadata.subject,
            chapterTitle: chapter.chapterTitle,
            chapterAliases: chapter.chapterAliases,
            curriculumYear: metadata.curriculumYear,
            sourceType,
            sourceDocument: chapter.sourceDocument,
            sourceFileName: chapter.fileName,
            language: metadata.language,
            ...optionalNames,
          },
          create: {
            classLevel: metadata.classLevel,
            subject: metadata.subject,
            chapterCode: chapter.chapterCode,
            chapterTitle: chapter.chapterTitle,
            chapterAliases: chapter.chapterAliases,
            curriculumYear: metadata.curriculumYear,
            sourceType,
            sourceDocument: chapter.sourceDocument,
            sourceFileName: chapter.fileName,
            language: metadata.language,
            isPublished: false,
            ...optionalNames,
          },
        });

        for (const preparedChunk of prepared.chunks) {
          const { chunk, embedding } = preparedChunk;
          const vector = `[${embedding.join(",")}]`;

          const existingChunk = await tx.knowledgeChunk.findUnique({
            where: {
              chapterId_pageNumber_chunkIndex: {
                chapterId: chapterRecord.id,
                pageNumber: chunk.pageNumber,
                chunkIndex: chunk.chunkIndex,
              },
            },
            select: { id: true },
          });

          // Preserve an existing chunk ID so historical MCQ source links remain valid.
          if (existingChunk) {
            await tx.$executeRaw`
              UPDATE knowledge_chunks
              SET
                heading = ${chunk.heading},
                content = ${chunk.content},
                embedding = ${vector}::vector,
                updated_at = NOW()
              WHERE id = ${existingChunk.id};
            `;
          } else {
            // Prisma exposes pgvector as Unsupported, so new vectors use parameterized SQL.
            await tx.$executeRaw`
              INSERT INTO knowledge_chunks (
                id,
                chapter_id,
                page_number,
                chunk_index,
                heading,
                content,
                embedding,
                created_at,
                updated_at
              ) VALUES (
                gen_random_uuid(),
                ${chapterRecord.id},
                ${chunk.pageNumber},
                ${chunk.chunkIndex},
                ${chunk.heading},
                ${chunk.content},
                ${vector}::vector,
                NOW(),
                NOW()
              );
            `;
          }

          storedChunkCount += 1;
        }
      }
    },
    { maxWait: 10_000, timeout: 30_000 }
  );

  return storedChunkCount;
};

// Coordinate input validation, embedding generation, and atomic persistence.
const main = async (): Promise<void> => {
  const metadata = readJson<ICurriculumMetadata>(metadataPath);

  if (metadata.embeddingDimensions !== 768) {
    throw new Error(
      "The current database schema requires 768-dimensional embeddings."
    );
  }

  const preparedChapters = await prepareChapters(metadata);
  const insertedChunkCount = await savePreparedChapters(
    metadata,
    preparedChapters
  );

  console.log(
    `Stored ${preparedChapters.length} curriculum chapters and ${insertedChunkCount} knowledge chunks.`
  );
};

main()
  .catch((error) => {
    console.error("Curriculum ingestion failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
