import { prisma } from "../../config/prisma";
import { ILesson } from "./lesson.interface";

const createLesson = async (payload: ILesson) => {
  const { section, ...rest } = payload;
  const lesson = await prisma.lesson.create({
    data: {
      ...rest,
      sectionId: String(section),
    },
  });
  return lesson;
};

const getLessonsBySection = async (sectionId: string) => {
  const lessons = await prisma.lesson.findMany({
    where: { sectionId },
    orderBy: { order: "asc" },
  });

  return lessons;
};

export const LessonService = {
  createLesson,
  getLessonsBySection,
};
