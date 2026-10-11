/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "../../config/prisma";
import {
  CourseFilterQuery,
  ICourse,
  ICoursePaginationResult,
} from "./course.interface";

const createCourse = async (payload: ICourse) => {
  const { _id, reviews, ...data } = payload;
  const course = await prisma.course.create({ data: data as any });
  return course;
};

const getAllCourses = async (
  query: CourseFilterQuery
): Promise<ICoursePaginationResult> => {
  const filter: any = {};

  // 1. Search Term (Title or Subject case-insensitive search)
  if (query.searchTerm) {
    filter.OR = [
      { title: { contains: query.searchTerm, mode: "insensitive" } },
      { subject: { contains: query.searchTerm, mode: "insensitive" } },
    ];
  }

  // 2. Category Filter (single or comma-separated list like "Academic,Technology")
  if (query.category) {
    const categories = query.category.includes(",")
      ? query.category.split(",").map((c) => c.trim())
      : [query.category];

    filter.category = categories.length === 1 ? categories[0] : { in: categories };
  }

  // 3. Subject Filter
  if (query.subject) {
    const subjects = query.subject.includes(",")
      ? query.subject.split(",").map((s) => s.trim())
      : [query.subject];

    filter.subject =
      subjects.length === 1
        ? { contains: subjects[0], mode: "insensitive" }
        : { in: subjects };
  }

  // 4. Class Level Filter (handles "Class 11-12" or "Class_11_12" and "Versity")
  if (query.classLevel) {
    const classLevels = (
      query.classLevel.includes(",")
        ? query.classLevel.split(",").map((cl) => cl.trim())
        : [query.classLevel]
    ).map((cl) => (cl === "Class 11-12" ? "Class_11_12" : cl));

    filter.classLevel = classLevels.length === 1 ? classLevels[0] : { in: classLevels };
  }

  // 5. Course Level Filter (Beginner, Intermediate, Advanced)
  if (query.level) {
    const levels = query.level.includes(",")
      ? query.level.split(",").map((l) => l.trim())
      : [query.level];

    filter.level = levels.length === 1 ? levels[0] : { in: levels };
  }

  // 6. Language Filter (English, Bangla)
  if (query.language) {
    const languages = query.language.includes(",")
      ? query.language.split(",").map((lang) => lang.trim())
      : [query.language];

    filter.language = languages.length === 1 ? languages[0] : { in: languages };
  }

  // 7. Price Range Filter
  if (query.minPrice || query.maxPrice) {
    filter.price = {};
    if (query.minPrice) {
      filter.price.gte = Number(query.minPrice);
    }
    if (query.maxPrice) {
      filter.price.lte = Number(query.maxPrice);
    }
  }

  // 8. Rating Filter
  if (query.minRating) {
    filter.averageRating = { gte: Number(query.minRating) };
  }

  // 9. Sorting (Default: Newest courses first)
  const orderBy: any = {};
  if (query.sortBy) {
    orderBy[query.sortBy] = query.sortOrder === "asc" ? "asc" : "desc";
  } else {
    orderBy.createdAt = "desc";
  }

  // 10. Pagination (Default 12 per page, Max limit capped at 100)
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 12, 1), 100);
  const skip = (page - 1) * limit;

  const findOptions: any = {
    where: filter,
    orderBy,
    skip,
    take: limit,
  };

  const [courses, total] = await Promise.all([
    prisma.course.findMany(findOptions),
    prisma.course.count({ where: filter }),
  ]);

  return {
    meta: {
      page,
      limit,
      total,
      totalPage: Math.ceil(total / limit),
    },
    data: courses as unknown as ICourse[],
  };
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
