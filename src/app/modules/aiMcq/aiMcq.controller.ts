import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import AppError from "../../errorHelpers/AppError";
import { AiMcqService } from "./aiMcq.service";
import { AiMcqValidation } from "./aiMcq.validation";
import { getAvailableProviderCatalog } from "./aiMcq.provider";

/** Return the safe provider/model catalog configured for this server. */
const getProviderCatalog = catchAsync(async (_req: Request, res: Response) => {
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "AI provider catalog retrieved successfully",
    data: getAvailableProviderCatalog(),
  });
});

const generateMCQ = catchAsync(async (req: Request, res: Response) => {
  const userId: unknown = req.user?.userId;
  if (typeof userId !== "string" || !userId) {
    throw new AppError(httpStatus.UNAUTHORIZED, "Authentication is required");
  }

  const validated = AiMcqValidation.generateMcqRequestSchema.safeParse(req.body);
  if (!validated.success) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      validated.error.issues.map((issue) => issue.message).join(", ")
    );
  }

  const result = await AiMcqService.generateMCQ(userId, validated.data);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "MCQ set generated and saved successfully",
    data: result,
  });
});

/**
 * Expose the stored RAG sources to the set owner or an administrator.
 */
const getMCQCurriculumSources = catchAsync(
  async (req: Request, res: Response) => {
    const userId: unknown = req.user?.userId;
    const role: unknown = req.user?.role;
    const setId: unknown = req.params.setId;

    if (typeof userId !== "string" || typeof role !== "string") {
      throw new AppError(httpStatus.UNAUTHORIZED, "Authentication is required");
    }

    if (typeof setId !== "string" || !setId) {
      throw new AppError(httpStatus.BAD_REQUEST, "MCQ set ID is required");
    }

    const result = await AiMcqService.getMCQCurriculumSources(
      setId,
      userId,
      role
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "MCQ curriculum sources retrieved successfully",
      data: result,
    });
  }
);

export const AiMcqController = {
  getProviderCatalog,
  generateMCQ,
  getMCQCurriculumSources,
};
