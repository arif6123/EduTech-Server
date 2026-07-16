import httpStatus from "http-status-codes";
import { prisma } from "../../config/prisma";
import AppError from "../../errorHelpers/AppError";

interface AddToCartPayload {
  userId: string;
  bookId: string;
  quantity: number;
  copyType: "Hardcopy" | "Softcopy";
}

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

const recalculateCart = async (cartId: string) => {
  const items = await prisma.bookCartItem.findMany({ where: { cartId } });
  const totalPrice = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return prisma.bookCart.update({
    where: { id: cartId },
    data: { totalPrice },
    include: includeCartItems,
  });
};

const addToCart = async (payload: AddToCartPayload) => {
  const { userId, bookId, quantity, copyType } = payload;

  const book = await prisma.book.findUnique({ where: { id: bookId } });
  if (!book) {
    throw new AppError(httpStatus.NOT_FOUND, "Book not found");
  }

  const cart = await prisma.bookCart.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });

  const price = copyType === "Hardcopy" ? book.hardPrice : book.softPrice;

  await prisma.bookCartItem.upsert({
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

const getUserCart = async (userId: string) => {
  const cart = await prisma.bookCart.findUnique({
    where: { userId },
    include: includeCartItems,
  });

  return cart;
};

const removeFromCart = async (userId: string, bookId: string) => {
  if (!bookId || bookId === "undefined") return null;

  const cart = await prisma.bookCart.findUnique({ where: { userId } });
  if (!cart) return null;

  await prisma.bookCartItem.deleteMany({
    where: {
      cartId: cart.id,
      OR: [
        { bookId },
        { id: bookId },
      ],
    },
  });

  return recalculateCart(cart.id);
};

const updateCart = async (userId: string, bookId: string, quantity: number) => {
  if (quantity < 1) {
    throw new Error("Quantity must be at least 1");
  }

  const cart = await prisma.bookCart.findUnique({ where: { userId } });
  if (!cart) return null;

  await prisma.bookCartItem.updateMany({
    where: {
      cartId: cart.id,
      bookId,
    },
    data: { quantity },
  });

  return recalculateCart(cart.id);
};

export const CartService = {
  addToCart,
  getUserCart,
  removeFromCart,
  updateCart,
};
