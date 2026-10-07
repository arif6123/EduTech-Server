"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CartService = void 0;
const http_status_codes_1 = __importDefault(require("http-status-codes"));
const prisma_1 = require("../../config/prisma");
const AppError_1 = __importDefault(require("../../errorHelpers/AppError"));
const includeCartItems = {
    items: {
        include: {
            book: {
                select: {
                    title: true,
                    image: true,
                    softPrice: true,
                    hardPrice: true,
                    copyType: true,
                    category: true,
                    language: true,
                },
            },
        },
    },
};
const recalculateCart = async (cartId) => {
    const items = await prisma_1.prisma.bookCartItem.findMany({ where: { cartId } });
    const totalPrice = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    return prisma_1.prisma.bookCart.update({
        where: { id: cartId },
        data: { totalPrice },
        include: includeCartItems,
    });
};
const addToCart = async (payload) => {
    const { userId, bookId, quantity, copyType } = payload;
    const book = await prisma_1.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) {
        throw new AppError_1.default(http_status_codes_1.default.NOT_FOUND, "Book not found");
    }
    const cart = await prisma_1.prisma.bookCart.upsert({
        where: { userId },
        update: {},
        create: { userId },
    });
    const price = copyType === "Hardcopy" ? book.hardPrice : book.softPrice;
    await prisma_1.prisma.bookCartItem.upsert({
        where: {
            cartId_bookId_copyType: {
                cartId: cart.id,
                bookId,
                copyType,
            },
        },
        update: {
            quantity: { increment: quantity },
        },
        create: {
            cartId: cart.id,
            bookId,
            title: book.title,
            price,
            copyType,
            quantity,
            image: book.image,
        },
    });
    return recalculateCart(cart.id);
};
const getUserCart = async (userId) => {
    const cart = await prisma_1.prisma.bookCart.findUnique({
        where: { userId },
        include: includeCartItems,
    });
    return cart;
};
const removeFromCart = async (userId, bookId) => {
    const cart = await prisma_1.prisma.bookCart.findUnique({ where: { userId } });
    if (!cart)
        return null;
    await prisma_1.prisma.bookCartItem.deleteMany({
        where: {
            cartId: cart.id,
            bookId,
        },
    });
    return recalculateCart(cart.id);
};
const updateCart = async (userId, bookId, quantity) => {
    if (quantity < 1) {
        throw new Error("Quantity must be at least 1");
    }
    const cart = await prisma_1.prisma.bookCart.findUnique({ where: { userId } });
    if (!cart)
        return null;
    await prisma_1.prisma.bookCartItem.updateMany({
        where: {
            cartId: cart.id,
            bookId,
        },
        data: { quantity },
    });
    return recalculateCart(cart.id);
};
exports.CartService = {
    addToCart,
    getUserCart,
    removeFromCart,
    updateCart,
};
//# sourceMappingURL=cart.service.js.map