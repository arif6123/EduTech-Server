import { AiMcqGenerationStatus, Prisma } from "@prisma/client";
import httpStatus from "http-status-codes";
import { prisma } from "../../config/prisma";
import AppError from "../../errorHelpers/AppError";
import { IGenerateMCQ } from "./aiMcq.interface";

export const AI_MCQ_FAILURE_CODE = {
  AI_PROVIDER_ERROR: "AI_PROVIDER_ERROR",
  INVALID_AI_RESPONSE: "INVALID_AI_RESPONSE",
  EMBEDDING_ERROR: "EMBEDDING_ERROR",
  QUESTION_RESOLUTION_ERROR: "QUESTION_RESOLUTION_ERROR",
  PERSISTENCE_ERROR: "PERSISTENCE_ERROR",
  UNKNOWN_ERROR: "UNKNOWN_ERROR",
} as const;

export type AiMcqFailureCode =
  (typeof AI_MCQ_FAILURE_CODE)[keyof typeof AI_MCQ_FAILURE_CODE];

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
      topic: payload.topic,
      requestedCount,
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

const markGenerationCompleted = async (
  tx: Prisma.TransactionClient,
  requestId: string,
  mcqSetId: string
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
  markGenerationCompleted,
  markGenerationFailed,
};
