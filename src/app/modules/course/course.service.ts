/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "../../config/prisma";
import { CourseFilterQuery, ICourse } from "./course.interface";

const createCourse = async (payload: ICourse) => {
  const { _id, reviews, ...data } = payload;
  const course = await prisma.course.create({ data: data as any });
  return course;
};

const getAllCourses = async (query: CourseFilterQuery): Promise<ICourse[]> => {
  const filter: any = {};

  if (query.minRating) {
    filter.averageRating = { gte: Number(query.minRating) };
  }

  if (query.language) {
    filter.language = query.language;
  }

  if (query.level) {
    filter.level = query.level;
  }

  if (query.category) {
    filter.category = query.category;
  }

  if (query.minPrice || query.maxPrice) {
    filter.price = {};
    if (query.minPrice) {
      filter.price.gte = Number(query.minPrice);
    }
    if (query.maxPrice) {
      filter.price.lte = Number(query.maxPrice);
    }
  }

  const courses = await prisma.course.findMany({ where: filter });
  return courses as unknown as ICourse[];
};

const getSingleCourse = async (id: string) => {
  const course = await prisma.course.findUnique({ where: { id } });
  return course;
};

const getFullCourse = async (courseId: string) => {
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) return null;

  const sections = await prisma.section.findMany({
    where: { courseId },
    orderBy: { order: "asc" },
    include: { lessons: { orderBy: { order: "asc" } } },
  });

  return {
    course,
    sections,
  };
};

const deleteCourse = async (courseId: string) => {
  return prisma.$transaction(async (tx) => {
    const course = await tx.course.findUnique({ where: { id: courseId } });
    if (!course) return null;

    await tx.course.delete({ where: { id: courseId } });
    return true;
  });
};

export const CourseService = {
  createCourse,
  getAllCourses,
  getSingleCourse,
  getFullCourse,
  deleteCourse,
};
