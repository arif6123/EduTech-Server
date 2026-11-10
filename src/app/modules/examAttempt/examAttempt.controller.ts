import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { ExamAttemptService } from "./examAttempt.service";
import { ExamAttemptValidation } from "./examAttempt.validation";

const getStudentId = (req: Request): string => {
  const studentId: unknown = req.user?.userId;
  if (typeof studentId !== "string" || !studentId) {
    throw new AppError(httpStatus.UNAUTHORIZED, "Authentication is required");
  }
  return studentId;
};

const getSetId = (req: Request): string => {
  const parsed = ExamAttemptValidation.setIdParamSchema.safeParse(req.params.setId);
  if (!parsed.success) {
    throw new AppError(httpStatus.BAD_REQUEST, parsed.error.issues[0]?.message ?? "Invalid set ID");
  }
  return parsed.data;
};

const submitExam = catchAsync(async (req: Request, res: Response) => {
  const parsed = ExamAttemptValidation.submitExamSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      parsed.error.issues.map(({ message }) => message).join(", ")
    );
  }

  const result = await ExamAttemptService.submitExam(getStudentId(req), getSetId(req), parsed.data);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "MCQ submitted and result saved successfully",
    data: result,
  });
});

const getSavedResult = catchAsync(async (req: Request, res: Response) => {
  const result = await ExamAttemptService.getSavedResult(getStudentId(req), getSetId(req));
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Saved MCQ result retrieved successfully",
    data: result,
  });
});

const getCompletedSets = catchAsync(async (req: Request, res: Response) => {
  const parsed = ExamAttemptValidation.historyQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      parsed.error.issues.map(({ message }) => message).join(", ")
    );
  }

  const result = await ExamAttemptService.getCompletedSets(
    getStudentId(req),
    parsed.data.type
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Completed MCQ sets retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

export const ExamAttemptController = {
  submitExam,
  getSavedResult,
  getCompletedSets,
};
