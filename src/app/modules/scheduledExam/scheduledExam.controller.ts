/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { ScheduledExamService } from "./scheduledExam.service";
import { ScheduledExamValidation } from "./scheduledExam.validation";

// শিডিউলড এক্সাম তৈরি (Admin only)
const createScheduledExam = catchAsync(async (req: Request, res: Response) => {
  const validatedPayload = ScheduledExamValidation.createScheduledExamSchema.parse(req.body);
  const adminId = (req.user as any).userId;

  const result = await ScheduledExamService.createScheduledExam(adminId, validatedPayload);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Scheduled exam created successfully",
    data: result,
  });
});

// সব শিডিউলড এক্সামের তালিকা ফেচ (Public & Filterable)
const getAllScheduledExams = catchAsync(async (req: Request, res: Response) => {
  const query = ScheduledExamValidation.filterQuerySchema.parse(req.query);
  const userRole = (req.user as any)?.role;

  const result = await ScheduledExamService.getAllScheduledExams(query, userRole);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Scheduled exams retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

// নির্দিষ্ট শিডিউলড এক্সামের বিবরণ ও প্রশ্ন ফেচ
const getSingleScheduledExam = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const user = req.user as any;

  const result = await ScheduledExamService.getSingleScheduledExam(id as string, user);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Scheduled exam retrieved successfully",
    data: result,
  });
});

// স্টুডেন্ট কর্তৃক এক্সামে রেজিস্ট্রেশন
const registerForScheduledExam = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const studentId = (req.user as any).userId;

  const result = await ScheduledExamService.registerForScheduledExam(id as string, studentId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: result.message,
    data: result,
  });
});

// লাইভ / সম্পন্ন এক্সামের লিডারবোর্ড ফেচ
const getScheduledExamLeaderboard = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const query = ScheduledExamValidation.leaderboardQuerySchema.parse(req.query);
  const currentUserId = (req.user as any)?.userId;

  const result = await ScheduledExamService.getScheduledExamLeaderboard(
    id as string,
    query,
    currentUserId
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Leaderboard retrieved successfully",
    meta: result.meta,
    data: {
      leaderboard: result.data,
      myRank: result.myRank,
    },
  });
});

// এডমিন কর্তৃক এক্সাম আপডেট
const updateScheduledExam = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const payload = ScheduledExamValidation.updateScheduledExamSchema.parse(req.body);

  const result = await ScheduledExamService.updateScheduledExam(id as string, payload);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Scheduled exam updated successfully",
    data: result,
  });
});

// এডমিন কর্তৃক এক্সাম ডিলিট
const deleteScheduledExam = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;

  const result = await ScheduledExamService.deleteScheduledExam(id as string);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: result.message,
    data: null,
  });
});

// সার্বিক গ্লোবাল লিডারবোর্ড ফেচ (Discover Exams -> Leaderboard ট্যাব)
const getGlobalLeaderboard = catchAsync(async (req: Request, res: Response) => {
  const query = ScheduledExamValidation.globalLeaderboardQuerySchema.parse(req.query);
  const currentUserId = (req.user as any)?.userId;

  const result = await ScheduledExamService.getGlobalLeaderboard(query, currentUserId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Global leaderboard retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

export const ScheduledExamController = {
  createScheduledExam,
  getAllScheduledExams,
  getSingleScheduledExam,
  registerForScheduledExam,
  getScheduledExamLeaderboard,
  getGlobalLeaderboard,
  updateScheduledExam,
  deleteScheduledExam,
};
