"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LessonService = void 0;
const prisma_1 = require("../../config/prisma");
const createLesson = async (payload) => {
    const { section, ...rest } = payload;
    const lesson = await prisma_1.prisma.lesson.create({
        data: {
            ...rest,
            sectionId: String(section),
        },
    });
    return lesson;
};
const getLessonsBySection = async (sectionId) => {
    const lessons = await prisma_1.prisma.lesson.findMany({
        where: { sectionId },
        orderBy: { order: "asc" },
    });
    return lessons;
};
exports.LessonService = {
    createLesson,
    getLessonsBySection,
};
//# sourceMappingURL=lesson.service.js.map