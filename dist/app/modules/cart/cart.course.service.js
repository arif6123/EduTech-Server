"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CourseCartService = void 0;
const http_status_codes_1 = __importDefault(require("http-status-codes"));
const prisma_1 = require("../../config/prisma");
const AppError_1 = __importDefault(require("../../errorHelpers/AppError"));
const includeCourseCartItems = {
    items: {
        include: {
            course: true,
        },
    },
};
const recalculateCart = async (cartId) => {
    const items = await prisma_1.prisma.courseCartItem.findMany({ where: { cartId } });
    const totalPrice = items.reduce((sum, item) => sum + item.price, 0);
    return prisma_1.prisma.courseCart.update({
        where: { id: cartId },
        data: { totalPrice },
        include: includeCourseCartItems,
    });
};
const addToCart = async ({ userId, courseId, }) => {
    const course = await prisma_1.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
        throw new AppError_1.default(http_status_codes_1.default.NOT_FOUND, "Course not found");
    }
    const cart = await prisma_1.prisma.courseCart.upsert({
        where: { userId },
        update: {},
        create: { userId },
    });
    const existingItem = await prisma_1.prisma.courseCartItem.findUnique({
        where: {
            cartId_courseId: {
                cartId: cart.id,
                courseId,
            },
        },
    });
    if (existingItem) {
        throw new AppError_1.default(http_status_codes_1.default.BAD_REQUEST, "Course already in cart");
    }
    await prisma_1.prisma.courseCartItem.create({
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
const removeFromCart = async (userId, courseId) => {
    const cart = await prisma_1.prisma.courseCart.findUnique({ where: { userId } });
    if (!cart) {
        throw new AppError_1.default(http_status_codes_1.default.NOT_FOUND, "Cart not found");
    }
    const result = await prisma_1.prisma.courseCartItem.deleteMany({
        where: {
            cartId: cart.id,
            courseId,
        },
    });
    if (result.count === 0) {
        throw new AppError_1.default(http_status_codes_1.default.NOT_FOUND, "Course not found in cart");
    }
    return recalculateCart(cart.id);
};
const getUserCart = async (userId) => {
    const cart = await prisma_1.prisma.courseCart.findUnique({
        where: { userId },
        include: includeCourseCartItems,
    });
    if (!cart) {
        throw new AppError_1.default(http_status_codes_1.default.NOT_FOUND, "Cart not found");
    }
    return cart;
};
exports.CourseCartService = {
    addToCart,
    getUserCart,
    removeFromCart,
};
//# sourceMappingURL=cart.course.service.js.map