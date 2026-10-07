"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CourseService = void 0;
/* eslint-disable @typescript-eslint/no-explicit-any */
const prisma_1 = require("../../config/prisma");
const createCourse = async (payload) => {
    const { _id, reviews, ...data } = payload;
    const course = await prisma_1.prisma.course.create({ data: data });
    return course;
};
const getAllCourses = async (query) => {
    const filter = {};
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
    const courses = await prisma_1.prisma.course.findMany({ where: filter });
    return courses;
};
const getSingleCourse = async (id) => {
    const course = await prisma_1.prisma.course.findUnique({ where: { id } });
    return course;
};
const getFullCourse = async (courseId) => {
    const course = await prisma_1.prisma.course.findUnique({ where: { id: courseId } });
    if (!course)
        return null;
    const sections = await prisma_1.prisma.section.findMany({
        where: { courseId },
        orderBy: { order: "asc" },
        include: { lessons: { orderBy: { order: "asc" } } },
    });
    return {
        course,
        sections,
    };
};
const deleteCourse = async (courseId) => {
    return prisma_1.prisma.$transaction(async (tx) => {
        const course = await tx.course.findUnique({ where: { id: courseId } });
        if (!course)
            return null;
        await tx.course.delete({ where: { id: courseId } });
        return true;
    });
};
exports.CourseService = {
    createCourse,
    getAllCourses,
    getSingleCourse,
    getFullCourse,
    deleteCourse,
};
//# sourceMappingURL=course.service.js.map