import { prisma } from "../../config/prisma";
import { ISection } from "./section.interface";

const createSection = async (payload: ISection) => {
  const { course, ...rest } = payload;
  const section = await prisma.section.create({
    data: {
      ...rest,
      courseId: String(course),
    },
  });
  return section;
};

const getSectionsByCourse = async (courseId: string) => {
  const sections = await prisma.section.findMany({
    where: { courseId },
    orderBy: { order: "asc" },
  });

  return sections;
};

export const SectionService = {
  createSection,
  getSectionsByCourse,
};
