import { Request, Response } from "express";
import httpStatus from "http-status";
import { LessonService } from "./lesson.service";

const createLesson = async (req: Request, res: Response) => {
  const lesson = await LessonService.createLesson(req.body);

  res.status(httpStatus.CREATED).json({
    success: true,
    message: "Lesson created successfully",
    data: lesson,
  });
};

const getLessonsBySection = async (req: Request, res: Response) => {
  const { sectionId } = req.params;

  if (!sectionId) {
    return res.status(httpStatus.BAD_REQUEST).json({
      success: false,
      message: "Section ID is required",
      data: null,
    });
  }

  const lessons = await LessonService.getLessonsBySection(sectionId);

  res.status(httpStatus.OK).json({
    success: true,
    message: "Lessons retrieved successfully",
    data: lessons,
  });
};

const updateLesson = async (req: Request, res: Response) => {
  const { id } = req.params;
  const lesson = await LessonService.updateLesson(id as string, req.body);

  res.status(httpStatus.OK).json({
    success: true,
    message: "Lesson updated successfully",
    data: lesson,
  });
};

const deleteLesson = async (req: Request, res: Response) => {
  const { id } = req.params;
  const lesson = await LessonService.deleteLesson(id as string);

  res.status(httpStatus.OK).json({
    success: true,
    message: "Lesson deleted successfully",
    data: lesson,
  });
};

const getLessonTranscript = async (req: Request, res: Response) => {
  const { id } = req.params;
  const segments = await LessonService.getLessonTranscript(id as string);

  res.status(httpStatus.OK).json({
    success: true,
    message: "Lesson transcript retrieved successfully",
    data: segments,
  });
};

const updateLessonTranscript = async (req: Request, res: Response) => {
  const { id } = req.params;
  const lesson = await LessonService.updateLessonTranscript(id as string, req.body.transcript);

  res.status(httpStatus.OK).json({
    success: true,
    message: "Lesson transcript updated successfully",
    data: lesson,
  });
};

const chatWithLessonAI = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { message, conversationHistory } = req.body;

  if (!message || typeof message !== "string") {
    return res.status(httpStatus.BAD_REQUEST).json({
      success: false,
      message: "A valid 'message' string is required",
      data: null,
    });
  }

  const result = await LessonService.chatWithLessonAI(
    id as string,
    message,
    conversationHistory
  );

  res.status(httpStatus.OK).json({
    success: true,
    message: "AI response generated successfully",
    data: result,
  });
};

export const LessonController = {
  createLesson,
  getLessonsBySection,
  updateLesson,
  deleteLesson,
  getLessonTranscript,
  updateLessonTranscript,
  chatWithLessonAI,
};
