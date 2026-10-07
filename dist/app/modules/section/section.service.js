"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SectionService = void 0;
const prisma_1 = require("../../config/prisma");
const createSection = async (payload) => {
    const { course, ...rest } = payload;
    const section = await prisma_1.prisma.section.create({
        data: {
            ...rest,
            courseId: String(course),
        },
    });
    return section;
};
const getSectionsByCourse = async (courseId) => {
    const sections = await prisma_1.prisma.section.findMany({
        where: { courseId },
        orderBy: { order: "asc" },
    });
    return sections;
};
exports.SectionService = {
    createSection,
    getSectionsByCourse,
};
//# sourceMappingURL=section.service.js.map