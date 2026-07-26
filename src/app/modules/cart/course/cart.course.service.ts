import httpStatus from "http-status-codes";
import { prisma } from "../../../config/prisma";
import AppError from "../../../errorHelpers/AppError";

const includeCourseCartItems = {
  items: {
    include: {
      course: true,
    },
  },
};

const recalculateCart = async (cartId: string) => {
  const items = await prisma.courseCartItem.findMany({ where: { cartId } });
  const totalPrice = items.reduce((sum, item) => sum + item.price, 0);

  return prisma.courseCart.update({
    where: { id: cartId },
    data: { totalPrice },
    include: includeCourseCartItems,
  });
};

const addToCart = async ({
  userId,
  courseId,
}: {
  userId: string;
  courseId: string;
}) => {
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) {
    throw new AppError(httpStatus.NOT_FOUND, "Course not found");
  }

  const cart = await prisma.courseCart.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });

  const existingItem = await prisma.courseCartItem.findUnique({
    where: {
      cartId_courseId: {
        cartId: cart.id,
        courseId,
      },
    },
  });

  if (existingItem) {
    throw new AppError(httpStatus.BAD_REQUEST, "Course already in cart");
  }

  await prisma.courseCartItem.create({
    data: {
      cartId: cart.id,
      courseId,
      title: course.title,
      price: Number(course.price ?? 0),
      thumbnail: course.thumbnail,
    },
  });

  return recalculateCart(cart.id);
};

const removeFromCart = async (userId: string, courseId: string) => {
  if (!courseId || courseId === "undefined") {
    throw new AppError(httpStatus.BAD_REQUEST, "Valid Course ID is required");
  }

  const cart = await prisma.courseCart.findUnique({ where: { userId } });

  if (!cart) {
    throw new AppError(httpStatus.NOT_FOUND, "Cart not found");
  }

  // Support deletion by either course foreign key or cart item primary key
  const result = await prisma.courseCartItem.deleteMany({
    where: {
      cartId: cart.id,
      OR: [
        { courseId },
        { id: courseId },
      ],
    },
  });

  if (result.count === 0) {
    throw new AppError(httpStatus.NOT_FOUND, "Course not found in cart");
  }

  return recalculateCart(cart.id);
};

const getUserCart = async (userId: string) => {
  const cart = await prisma.courseCart.findUnique({
    where: { userId },
    include: includeCourseCartItems,
  });

  if (!cart) {
    throw new AppError(httpStatus.NOT_FOUND, "Cart not found");
  }

  return cart;
};

export const CourseCartService = {
  addToCart,
  getUserCart,
  removeFromCart,
};

