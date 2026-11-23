import httpStatus from "http-status-codes";
import { prisma } from "../../config/prisma";
import AppError from "../../errorHelpers/AppError";
import { CurriculumRetrievalService } from "./curriculumRetrieval.service";
import { matchesChapterIdentity } from "./curriculum.utils";

const MINIMUM_TOPIC_SIMILARITY = 0.62;

/** Return only class levels that currently have ingested curriculum chapters. */
const getClasses = async (): Promise<number[]> => {
  const chapters = await prisma.curriculumChapter.findMany({
    distinct: ["classLevel"],
    orderBy: { classLevel: "asc" },
    select: { classLevel: true },
  });

  return chapters.map(({ classLevel }) => classLevel);
};

/** Return subjects available for one curriculum class. */
const getSubjects = async (classLevel: number): Promise<string[]> => {
  const chapters = await prisma.curriculumChapter.findMany({
    where: { classLevel },
    distinct: ["subject"],
    orderBy: { subject: "asc" },
    select: { subject: true },
  });

  return chapters.map(({ subject }) => subject);
};

/** Return stable chapter codes and display metadata for one class and subject. */
const getChapters = async (classLevel: number, subject: string) => {
  return prisma.curriculumChapter.findMany({
    where: {
      classLevel,
      subject: { equals: subject, mode: "insensitive" },
    },
    orderBy: { chapterTitle: "asc" },
    select: {
      chapterCode: true,
      chapterTitle: true,
      chapterTitleBn: true,
      chapterAliases: true,
    },
  });
};

interface IValidateTopicInput {
  classLevel: number;
  subject: string;
  chapterCode: string;
  topic: string;
}

/** Validate free-text topic evidence inside an exact curriculum chapter. */
const validateTopic = async (input: IValidateTopicInput) => {
  const chapter = await prisma.curriculumChapter.findFirst({
    where: {
      classLevel: input.classLevel,
      subject: { equals: input.subject, mode: "insensitive" },
      chapterCode: input.chapterCode,
    },
    select: {
      chapterCode: true,
      chapterTitle: true,
      chapterTitleBn: true,
      chapterAliases: true,
    },
  });

  if (!chapter) {
    throw new AppError(
      httpStatus.UNPROCESSABLE_ENTITY,
      "Backend Error: The selected chapter does not belong to this class and subject."
    );
  }

  const chunks = await CurriculumRetrievalService.retrieveRelevantChunks({
    ...input,
    limit: 5,
  });
  const topSimilarity = chunks[0]?.similarity ?? 0;
  const matchesAlias = matchesChapterIdentity(input.topic, chapter);

  return {
    isValid: matchesAlias || topSimilarity >= MINIMUM_TOPIC_SIMILARITY,
    topSimilarity,
    chapter,
    matchedHeadings: chunks
      .filter(
        (chunk) =>
          matchesAlias || chunk.similarity >= MINIMUM_TOPIC_SIMILARITY
      )
      .map((chunk) => chunk.heading)
      .filter((heading): heading is string => Boolean(heading)),
  };
};

export const CurriculumService = {
  getClasses,
  getSubjects,
  getChapters,
  validateTopic,
};
