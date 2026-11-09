/* eslint-disable @typescript-eslint/no-unused-vars */
import { NextFunction, Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { CourseService } from "./course.service";
import { sendResponse } from "../../utils/sendResponse";
import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/AppError";

const createCourse = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const courseData = req.body;
    const course = await CourseService.createCourse(courseData);

    sendResponse(res, {
      success: true,
      statusCode: httpStatus.CREATED,
      message: "Course created successfully",
      data: course,
    });
  }
);

const getAllCourses = catchAsync(async (req: Request, res: Response) => {
  const result = await CourseService.getAllCourses(req.query);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Courses retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getSingleCourse = catchAsync(async (req: Request, res: Response) => {
  const courseId = req.params.id;

  if (!courseId) {
    throw new AppError(httpStatus.BAD_REQUEST, "Course ID is required");
  }

  const course = await CourseService.getSingleCourse(courseId);

  if (!course) {
    throw new AppError(httpStatus.NOT_FOUND, "Course not found");
  }

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK, // use OK instead of CREATED
    message: "Course retrieved successfully",
    data: course,
  });
});

const getFullCourse = async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;

  if (!id) {
    return next(new AppError(httpStatus.BAD_REQUEST, "Course ID is required"));
  }

  const data = await CourseService.getFullCourse(id);

  res.status(200).json({
    success: true,
    message: "Full course retrieved successfully",
    data,
  });
};

const deleteCourse = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    if (!id) {
      throw new AppError(httpStatus.BAD_REQUEST, "Course ID is required");
    }

    const result = await CourseService.deleteCourse(id);

    if (!result) {
      throw new AppError(httpStatus.NOT_FOUND, "Course not found");
    }

    sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: "Course and related data deleted successfully",
      data: null,
    });
  }
);

const getCourseLearn = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { lessonId } = req.query;
  const userId = (req as any).user?.id;

  if (!id) {
    throw new AppError(httpStatus.BAD_REQUEST, "Course ID is required");
  }

  const result = await CourseService.getCourseLearningData(
    id,
    userId,
    lessonId as string | undefined
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Course learning data retrieved successfully",
    data: result,
  });
});

const updateCourse = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const payload = req.body;

  if (!id) {
    throw new AppError(httpStatus.BAD_REQUEST, "Course ID is required");
  }

  const course = await CourseService.updateCourse(id, payload);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Course updated successfully",
    data: course,
  });
});

export const CourseController = {
  createCourse,
  getAllCourses,
  getSingleCourse,
  getFullCourse,
  deleteCourse,
  updateCourse,
  getCourseLearn,
};
