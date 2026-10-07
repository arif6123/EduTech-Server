import { prisma } from "../../config/prisma";

const createReview = async (
  userId: string,
  courseId: string,
  rating: number,
  message: string
) => {
  const hasPurchased = await prisma.paymentCourse.findFirst({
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

  const alreadyReviewed = await prisma.review.findUnique({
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

  const review = await prisma.review.create({
    data: {
      userId,
      courseId,
      rating,
      message,
    },
  });

  return review;
};

const deleteReview = async (reviewId: string, userId: string, role: string) => {
  const review = await prisma.review.findUnique({ where: { id: reviewId } });

  if (!review) {
    throw new Error("Review not found");
  }

  if (review.userId !== userId && role !== "ADMIN") {
    throw new Error("Not authorized to delete this review");
  }

  await prisma.review.delete({ where: { id: reviewId } });
};

const updateReview = async (
  reviewId: string,
  userId: string,
  rating: number,
  message: string
) => {
  const review = await prisma.review.findUnique({ where: { id: reviewId } });

  if (!review) {
    throw new Error("Review not found");
  }

  if (review.userId !== userId) {
    throw new Error("Not authorized to edit this review");
  }

  return prisma.review.update({
    where: { id: reviewId },
    data: { rating, message },
  });
};

const getCourseReviews = async (courseId: string) => {
  const reviews = await prisma.review.findMany({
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

const getMyReview = async (userId: string, courseId: string) => {
  const review = await prisma.review.findUnique({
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

export const ReviewService = {
  createReview,
  deleteReview,
  updateReview,
  getCourseReviews,
  getMyReview,
};
