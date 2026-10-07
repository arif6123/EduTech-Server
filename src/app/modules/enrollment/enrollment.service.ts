import { prisma } from "../../config/prisma";

const getMyEnrollments = async (userId: string) => {
  const enrollments = await prisma.payment.findMany({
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

export const EnrollmentService = {
  getMyEnrollments,
};
