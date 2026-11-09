/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "../../config/prisma";
import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/AppError";
import {
  CourseFilterQuery,
  ICourse,
  ICoursePaginationResult,
  ICourseLearnResponse,
  ICurrentLessonDetails,
  ILearnLessonItem,
  ILearnSectionItem,
} from "./course.interface";

// Helper: Parse duration string "MM:SS" or "HH:MM:SS" into total seconds
const parseDurationToSeconds = (duration?: string | null, fallbackSec = 600): number => {
  if (!duration) return fallbackSec;
  const parts = duration.split(":").map(Number);
  if (parts.length === 2) {
    const m = parts[0];
    const s = parts[1];
    if (m !== undefined && s !== undefined && !isNaN(m) && !isNaN(s)) {
      return m * 60 + s;
    }
  }
  if (parts.length === 3) {
    const h = parts[0];
    const m = parts[1];
    const s = parts[2];
    if (
      h !== undefined &&
      m !== undefined &&
      s !== undefined &&
      !isNaN(h) &&
      !isNaN(m) &&
      !isNaN(s)
    ) {
      return h * 3600 + m * 60 + s;
    }
  }
  return fallbackSec;
};

// Helper: Format seconds into human readable "1h 30m" or "45m"
const formatSecondsToReadable = (totalSeconds: number): string => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
};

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

const updateCourse = async (courseId: string, payload: any) => {
  const { _id, id, reviews, sections, ...data } = payload;
  const course = await prisma.course.update({
    where: { id: courseId },
    data,
  });
  return course;
};

/**
 * Optimized course learning data fetcher
 * - Uses exact field projection to avoid fetching large JSON overview/curriculum columns
 * - Uses indexed lookup for student's lesson progress
 * - Resolves previous/next navigation and active lesson in a single linear pass (O(N))
 */
const getCourseLearningData = async (
  courseId: string,
  userId?: string,
  requestedLessonId?: string
): Promise<ICourseLearnResponse> => {
  // 1. Fetch only essential course, section, and lesson fields (avoids overhead of heavy JSON columns)
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: {
      id: true,
      title: true,
      sections: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          title: true,
          order: true,
          lessons: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              title: true,
              videoUrl: true,
              duration: true,
              durationSeconds: true,
              order: true,
              isPreview: true,
            },
          },
        },
      },
    },
  });

  if (!course) {
    throw new AppError(httpStatus.NOT_FOUND, "Course not found");
  }

  // 2. Collect all lesson IDs across sections for targeted progress lookup
  const allLessonIds: string[] = [];
  course.sections.forEach((s) => {
    s.lessons.forEach((l) => allLessonIds.push(l.id));
  });

  // 3. Fetch user progress if authenticated, scoped only to this course's lessons
  const completedLessonSet = new Set<string>();
  const lastWatchedMap = new Map<string, number>();

  if (userId && allLessonIds.length > 0) {
    const progressList = await prisma.lessonProgress.findMany({
      where: {
        userId,
        lessonId: { in: allLessonIds },
      },
      select: {
        lessonId: true,
        isCompleted: true,
        lastWatchedTime: true,
      },
    });

    progressList.forEach((p) => {
      if (p.isCompleted) completedLessonSet.add(p.lessonId);
      if (p.lastWatchedTime) lastWatchedMap.set(p.lessonId, p.lastWatchedTime);
    });
  }

  // 4. Flatten all lessons for O(1) Prev/Next pointer arithmetic
  const flatLessons: {
    lesson: {
      id: string;
      title: string;
      videoUrl: string;
      duration: string | null;
      durationSeconds: number | null;
      order: number;
      isPreview: boolean;
    };
    sectionId: string;
    sectionTitle: string;
  }[] = [];

  course.sections.forEach((sec) => {
    sec.lessons.forEach((les) => {
      flatLessons.push({
        lesson: les,
        sectionId: sec.id,
        sectionTitle: sec.title,
      });
    });
  });

  // 5. Determine active lesson (requested -> last watched / first uncompleted -> first lesson)
  let activeIndex = 0;
  if (requestedLessonId) {
    const foundIndex = flatLessons.findIndex((item) => item.lesson.id === requestedLessonId);
    if (foundIndex !== -1) activeIndex = foundIndex;
  } else if (flatLessons.length > 0) {
    // If user has progress, find first uncompleted lesson
    const firstUncompletedIndex = flatLessons.findIndex(
      (item) => !completedLessonSet.has(item.lesson.id)
    );
    activeIndex = firstUncompletedIndex !== -1 ? firstUncompletedIndex : flatLessons.length - 1;
  }

  const activeItem = flatLessons[activeIndex] || null;

  const prevLesson = activeIndex > 0 ? flatLessons[activeIndex - 1] : null;
  const nextLesson =
    activeIndex < flatLessons.length - 1 ? flatLessons[activeIndex + 1] : null;

  // 6. Build currentLesson payload
  const currentLesson: ICurrentLessonDetails | null = activeItem
    ? {
        id: activeItem.lesson.id,
        sectionId: activeItem.sectionId,
        sectionTitle: activeItem.sectionTitle,
        title: activeItem.lesson.title,
        videoUrl: activeItem.lesson.videoUrl,
        duration: activeItem.lesson.duration || "10:00",
        durationSeconds:
          activeItem.lesson.durationSeconds ||
          parseDurationToSeconds(activeItem.lesson.duration, 600),
        isCompleted: completedLessonSet.has(activeItem.lesson.id),
        lastWatchedTime: lastWatchedMap.get(activeItem.lesson.id) || 0,
        previousLessonId: prevLesson ? prevLesson.lesson.id : null,
        nextLessonId: nextLesson ? nextLesson.lesson.id : null,
      }
    : null;

  // 7. Format Section Tree with durations and lesson stats
  let totalCourseLessons = 0;
  let totalCourseCompleted = 0;

  const formattedSections: ILearnSectionItem[] = course.sections.map((section, idx) => {
    let sectionDurationSec = 0;
    let sectionCompletedCount = 0;

    const lessons: ILearnLessonItem[] = section.lessons.map((les) => {
      const isCompleted = completedLessonSet.has(les.id);
      if (isCompleted) sectionCompletedCount++;

      const lesDurationSec =
        les.durationSeconds || parseDurationToSeconds(les.duration, 600);
      sectionDurationSec += lesDurationSec;

      return {
        id: les.id,
        title: les.title,
        duration: les.duration || "10:00",
        order: les.order,
        isCompleted,
        isPreview: les.isPreview,
      };
    });

    totalCourseLessons += lessons.length;
    totalCourseCompleted += sectionCompletedCount;

    // Extract module number if formatted like "Module 75: ..."
    const moduleMatch = section.title.match(/Module\s*(\d+)/i);
    const moduleNo = moduleMatch && moduleMatch[1] ? parseInt(moduleMatch[1], 10) : idx + 1;

    return {
      id: section.id,
      title: section.title,
      moduleNo,
      order: section.order,
      totalDuration: formatSecondsToReadable(sectionDurationSec),
      totalLessons: lessons.length,
      completedLessons: sectionCompletedCount,
      isCompleted: lessons.length > 0 && sectionCompletedCount === lessons.length,
      lessons,
    };
  });

  const progressPercentage =
    totalCourseLessons > 0
      ? Number(((totalCourseCompleted / totalCourseLessons) * 100).toFixed(1))
      : 0;

  // Extract running module number from the active lesson's section title
  const activeModuleMatch = activeItem?.sectionTitle
    ? activeItem.sectionTitle.match(/Module\s*(\d+)/i)
    : null;
  const runningModuleNo =
    activeModuleMatch && activeModuleMatch[1] ? parseInt(activeModuleMatch[1], 10) : 1;

  return {
    course: {
      id: course.id,
      title: course.title,
      runningModuleNo,
      totalModules: course.sections.length,
      completedLessons: totalCourseCompleted,
      totalLessons: totalCourseLessons,
      progressPercentage,
    },
    currentLesson,
    sections: formattedSections,
  };
};

export const CourseService = {
  createCourse,
  getAllCourses,
  getSingleCourse,
  getFullCourse,
  deleteCourse,
  updateCourse,
  getCourseLearningData,
};
