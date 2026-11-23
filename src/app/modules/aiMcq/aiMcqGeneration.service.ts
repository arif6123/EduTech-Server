import { AiMcqGenerationStatus, Prisma } from "@prisma/client";
import httpStatus from "http-status-codes";
import { prisma } from "../../config/prisma";
import AppError from "../../errorHelpers/AppError";
import { IGenerateMCQ } from "./aiMcq.interface";

export const AI_MCQ_FAILURE_CODE = {
  CURRICULUM_RETRIEVAL_ERROR: "CURRICULUM_RETRIEVAL_ERROR",
  AI_PROVIDER_ERROR: "AI_PROVIDER_ERROR",
  INVALID_AI_RESPONSE: "INVALID_AI_RESPONSE",
  EMBEDDING_ERROR: "EMBEDDING_ERROR",
  QUESTION_RESOLUTION_ERROR: "QUESTION_RESOLUTION_ERROR",
  PERSISTENCE_ERROR: "PERSISTENCE_ERROR",
  UNKNOWN_ERROR: "UNKNOWN_ERROR",
} as const;

export type AiMcqFailureCode =
  (typeof AI_MCQ_FAILURE_CODE)[keyof typeof AI_MCQ_FAILURE_CODE];

interface IRetrievalMetrics {
  topSimilarity: number;
  chunkCount: number;
  durationMs: number;
}

interface IGenerationMetrics {
  durationMs?: number;
  candidateCount?: number;
  newCount?: number;
  reusedCount?: number;
  actualModel?: string;
  fallbackUsed?: boolean;
  providerAttemptCount?: number;
  actualProvider?: string;
}

const createGenerationRequest = async (
  userId: string,
  payload: IGenerateMCQ,
  requestedCount: number
) => {
  return prisma.aiMcqGenerationRequest.create({
    data: {
      userId,
      title: payload.title ?? null,
      classLevel: payload.classLevel,
      subject: payload.subject,
      chapterCode: payload.chapterCode,
      topic: payload.topic,
      requestedCount,
      requestedModelMode: payload.modelMode,
      requestedProvider: payload.provider,
      requestedModel: payload.model ?? null,
      status: AiMcqGenerationStatus.PENDING,
    },
  });
};

const markGenerationStarted = async (requestId: string) => {
  const result = await prisma.aiMcqGenerationRequest.updateMany({
    where: {
      id: requestId,
      status: AiMcqGenerationStatus.PENDING,
    },
    data: {
      status: AiMcqGenerationStatus.GENERATING,
      startedAt: new Date(),
    },
  });

  if (result.count !== 1) {
    throw new AppError(
      httpStatus.CONFLICT,
      "AI MCQ generation cannot be started from its current state"
    );
  }
};

/** Preserve retrieval quality and latency for accepted and rejected topics. */
const recordRetrievalMetrics = async (
  requestId: string,
  metrics: IRetrievalMetrics
) => {
  return prisma.aiMcqGenerationRequest.update({
    where: { id: requestId },
    data: {
      retrievalTopSimilarity: metrics.topSimilarity,
      retrievedChunkCount: metrics.chunkCount,
      retrievalDurationMs: metrics.durationMs,
    },
  });
};

/** Incrementally record provider and question-resolution measurements. */
const recordGenerationMetrics = async (
  requestId: string,
  metrics: IGenerationMetrics
) => {
  return prisma.aiMcqGenerationRequest.update({
    where: { id: requestId },
    data: {
      ...(metrics.durationMs !== undefined
        ? { generationDurationMs: metrics.durationMs }
        : {}),
      ...(metrics.candidateCount !== undefined
        ? { candidateQuestionCount: metrics.candidateCount }
        : {}),
      ...(metrics.newCount !== undefined
        ? { newQuestionCount: metrics.newCount }
        : {}),
      ...(metrics.reusedCount !== undefined
        ? { reusedQuestionCount: metrics.reusedCount }
        : {}),
      ...(metrics.actualModel !== undefined
        ? { actualModel: metrics.actualModel }
        : {}),
      ...(metrics.fallbackUsed !== undefined
        ? { fallbackUsed: metrics.fallbackUsed }
        : {}),
      ...(metrics.providerAttemptCount !== undefined
        ? { providerAttemptCount: metrics.providerAttemptCount }
        : {}),
      ...(metrics.actualProvider !== undefined
        ? { actualProvider: metrics.actualProvider }
        : {}),
    },
  });
};

const markGenerationCompleted = async (
  tx: Prisma.TransactionClient,
  requestId: string,
  mcqSetId: string,
  savedQuestionCount: number
) => {
  const result = await tx.aiMcqGenerationRequest.updateMany({
    where: {
      id: requestId,
      status: AiMcqGenerationStatus.GENERATING,
      mcqSetId: null,
    },
    data: {
      status: AiMcqGenerationStatus.COMPLETED,
      mcqSetId,
      completedAt: new Date(),
      failureCode: null,
      savedQuestionCount,
    },
  });

  if (result.count !== 1) {
    throw new AppError(
      httpStatus.CONFLICT,
      "AI MCQ generation cannot be completed from its current state"
    );
  }
};

const markGenerationFailed = async (
  requestId: string,
  failureCode: AiMcqFailureCode
) => {
  const result = await prisma.aiMcqGenerationRequest.updateMany({
    where: {
      id: requestId,
      status: {
        in: [
          AiMcqGenerationStatus.PENDING,
          AiMcqGenerationStatus.GENERATING,
        ],
      },
    },
    data: {
      status: AiMcqGenerationStatus.FAILED,
      failureCode,
      failedAt: new Date(),
    },
  });

  if (result.count !== 1) {
    throw new AppError(
      httpStatus.CONFLICT,
      "AI MCQ generation cannot be failed from its current state"
    );
  }
};

export const AiMcqGenerationService = {
  createGenerationRequest,
  markGenerationStarted,
  recordRetrievalMetrics,
  recordGenerationMetrics,
  markGenerationCompleted,
  markGenerationFailed,
};
