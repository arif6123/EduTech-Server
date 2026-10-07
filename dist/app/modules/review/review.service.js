"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReviewService = void 0;
const prisma_1 = require("../../config/prisma");
const createReview = async (userId, courseId, rating, message) => {
    const hasPurchased = await prisma_1.prisma.paymentCourse.findFirst({
        where: {
            courseId,
            payment: {
                userId,
                status: "completed",
            },
        },
    });
    if (!hasPurchased) {
        throw new Error("You must enroll in the course to review it");
    }
    const alreadyReviewed = await prisma_1.prisma.review.findUnique({
        where: {
            userId_courseId: {
                userId,
                courseId,
            },
        },
    });
    if (alreadyReviewed) {
        throw new Error("You already reviewed this course");
    }
    const review = await prisma_1.prisma.review.create({
        data: {
            userId,
            courseId,
            rating,
            message,
        },
    });
    return review;
};
const deleteReview = async (reviewId, userId, role) => {
    const review = await prisma_1.prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) {
        throw new Error("Review not found");
    }
    if (review.userId !== userId && role !== "ADMIN") {
        throw new Error("Not authorized to delete this review");
    }
    await prisma_1.prisma.review.delete({ where: { id: reviewId } });
};
const updateReview = async (reviewId, userId, rating, message) => {
    const review = await prisma_1.prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) {
        throw new Error("Review not found");
    }
    if (review.userId !== userId) {
        throw new Error("Not authorized to edit this review");
    }
    return prisma_1.prisma.review.update({
        where: { id: reviewId },
        data: { rating, message },
    });
};
const getCourseReviews = async (courseId) => {
    const reviews = await prisma_1.prisma.review.findMany({
        where: { courseId },
        include: {
            user: {
                select: {
                    name: true,
                    email: true,
                },
            },
        },
        orderBy: { createdAt: "desc" },
    });
    return reviews;
};
const getMyReview = async (userId, courseId) => {
    const review = await prisma_1.prisma.review.findUnique({
        where: {
            userId_courseId: {
                userId,
                courseId,
            },
        },
        include: {
            user: {
                select: {
                    name: true,
                    email: true,
                },
            },
        },
    });
    return review;
};
exports.ReviewService = {
    createReview,
    deleteReview,
    updateReview,
    getCourseReviews,
    getMyReview,
};
//# sourceMappingURL=review.service.js.map