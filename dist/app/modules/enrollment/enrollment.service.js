"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EnrollmentService = void 0;
const prisma_1 = require("../../config/prisma");
const getMyEnrollments = async (userId) => {
    const enrollments = await prisma_1.prisma.payment.findMany({
        where: {
            userId,
            status: "completed",
        },
        include: {
            courses: {
                include: {
                    course: {
                        select: {
                            title: true,
                            thumbnail: true,
                            instructor: true,
                            price: true,
                            overview: true,
                        },
                    },
                },
            },
        },
        orderBy: { createdAt: "desc" },
    });
    return enrollments;
};
exports.EnrollmentService = {
    getMyEnrollments,
};
//# sourceMappingURL=enrollment.service.js.map