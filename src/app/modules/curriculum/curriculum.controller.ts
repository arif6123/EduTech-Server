import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { CurriculumService } from "./curriculum.service";
import { CurriculumValidation } from "./curriculum.validation";

/** Parse and validate a class-level route parameter. */
const parseClassLevel = (value: unknown): number => {
  const classLevel = Number(value);
  if (!Number.isInteger(classLevel) || classLevel < 1 || classLevel > 12) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid class level");
  }
  return classLevel;
};

const getClasses = catchAsync(async (_req: Request, res: Response) => {
  const result = await CurriculumService.getClasses();
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Curriculum classes retrieved successfully",
    data: result,
  });
});

const getSubjects = catchAsync(async (req: Request, res: Response) => {
  const result = await CurriculumService.getSubjects(
    parseClassLevel(req.params.classLevel)
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Curriculum subjects retrieved successfully",
    data: result,
  });
});

const getChapters = catchAsync(async (req: Request, res: Response) => {
  const subject = req.params.subject;
  if (typeof subject !== "string" || !subject.trim()) {
    throw new AppError(httpStatus.BAD_REQUEST, "Subject is required");
  }

  const result = await CurriculumService.getChapters(
    parseClassLevel(req.params.classLevel),
    subject
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Curriculum chapters retrieved successfully",
    data: result,
  });
});

const validateTopic = catchAsync(async (req: Request, res: Response) => {
  const validated = CurriculumValidation.validateTopicSchema.safeParse(req.body);
  if (!validated.success) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      validated.error.issues.map((issue) => issue.message).join(", ")
    );
  }

  const result = await CurriculumService.validateTopic(validated.data);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: result.isValid
      ? "Topic is supported by the selected curriculum chapter"
      : "Topic is outside the selected curriculum chapter",
    data: result,
  });
});

export const CurriculumController = {
  getClasses,
  getSubjects,
  getChapters,
  validateTopic,
};
