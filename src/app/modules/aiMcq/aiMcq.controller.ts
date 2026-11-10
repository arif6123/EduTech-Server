import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import AppError from "../../errorHelpers/AppError";
import { AiMcqService } from "./aiMcq.service";
import { AiMcqValidation } from "./aiMcq.validation";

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

export const AiMcqController = { generateMCQ };
