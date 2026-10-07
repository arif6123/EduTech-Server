"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminService = void 0;
const prisma_1 = require("../../config/prisma");
const getDashboardData = async () => {
    const [totalCourses, totalBooks, totalUsers, completedPayments, avgCourse] = await Promise.all([
        prisma_1.prisma.course.count(),
        prisma_1.prisma.book.count(),
        prisma_1.prisma.user.count({ where: { role: "USER" } }),
        prisma_1.prisma.payment.findMany({
            where: { status: "completed" },
            include: { courses: true },
        }),
        prisma_1.prisma.course.aggregate({
            _avg: { averageRating: true },
        }),
    ]);
    const totalRevenue = completedPayments.reduce((sum, payment) => sum + payment.amount, 0);
    const enrolledStudents = completedPayments.reduce((sum, payment) => sum + payment.courses.length, 0);
    const enrollmentTrendMap = new Map();
    completedPayments.forEach((payment) => {
        const key = `${payment.createdAt.getFullYear()}-${payment.createdAt.getMonth() + 1}`;
        enrollmentTrendMap.set(key, (enrollmentTrendMap.get(key) ?? 0) + payment.courses.length);
    });
    const enrollmentTrend = Array.from(enrollmentTrendMap.entries())
        .map(([key, enrolled]) => {
        const [year = 0, month = 0] = key.split("-").map(Number);
        return { year, month, enrolled };
    })
        .sort((a, b) => a.year - b.year || a.month - b.month);
    const paymentCourses = await prisma_1.prisma.paymentCourse.groupBy({
        by: ["courseId"],
        where: {
            payment: { status: "completed" },
        },
        _count: { courseId: true },
        orderBy: { _count: { courseId: "desc" } },
        take: 5,
    });
    const courses = await prisma_1.prisma.course.findMany({
        where: { id: { in: paymentCourses.map((item) => item.courseId) } },
        select: { id: true, title: true },
    });
    const coursePopularity = paymentCourses.map((item) => {
        const course = courses.find((entry) => entry.id === item.courseId);
        return {
            name: course?.title ?? "Unknown course",
            value: item._count.courseId,
        };
    });
    const avgCourseRating = avgCourse._avg.averageRating ?? 0;
    return {
        stats: {
            activeCourses: totalCourses,
            totalRevenue,
            enrolledStudents,
            totalBooks,
            avgCourseRating: Number(avgCourseRating.toFixed(2)),
            totalStudents: totalUsers,
        },
        charts: {
            enrollmentTrend,
            coursePopularity,
        },
    };
};
exports.AdminService = {
    getDashboardData,
};
//# sourceMappingURL=admin.service.js.map