import httpStatus from "http-status-codes";
import { prisma } from "../../../config/prisma";
import AppError from "../../../errorHelpers/AppError";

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

// Remove specific book copy or cart item from cart
const removeFromCart = async (
  userId: string,
  itemIdOrBookId: string,
  copyType?: "Hardcopy" | "Softcopy"
) => {
  if (!itemIdOrBookId || itemIdOrBookId === "undefined") return null;

  const cart = await prisma.bookCart.findUnique({ where: { userId } });
  if (!cart) return null;

  // Step 1: If frontend passes the unique cartItemId, delete only that specific row
  const itemById = await prisma.bookCartItem.findFirst({
    where: {
      id: itemIdOrBookId,
      cartId: cart.id,
    },
  });

  if (itemById) {
    await prisma.bookCartItem.delete({
      where: { id: itemById.id },
    });
    return recalculateCart(cart.id);
  }

  // Step 2: If frontend passes bookId with copyType, delete only matching copyType
  if (copyType) {
    await prisma.bookCartItem.deleteMany({
      where: {
        cartId: cart.id,
        bookId: itemIdOrBookId,
        copyType,
      },
    });
  } else {
    // Step 3: Fallback delete by bookId
    await prisma.bookCartItem.deleteMany({
      where: {
        cartId: cart.id,
        bookId: itemIdOrBookId,
      },
    });
  }

  return recalculateCart(cart.id);
};

// Update quantity for a specific book copy
const updateCart = async ({
  userId,
  cartItemId,
  bookId,
  copyType,
  quantity,
}: {
  userId: string;
  cartItemId?: string;
  bookId?: string;
  copyType?: "Hardcopy" | "Softcopy";
  quantity: number;
}) => {
  if (quantity < 1) {
    throw new AppError(httpStatus.BAD_REQUEST, "Quantity must be at least 1");
  }

  const cart = await prisma.bookCart.findUnique({ where: { userId } });
  if (!cart) return null;

  // Step 1: Update by unique cartItemId if provided
  if (cartItemId) {
    await prisma.bookCartItem.updateMany({
      where: {
        id: cartItemId,
        cartId: cart.id,
      },
      data: { quantity },
    });
  } else if (bookId && copyType) {
    // Step 2: Update specific copyType for this book
    await prisma.bookCartItem.updateMany({
      where: {
        cartId: cart.id,
        bookId,
        copyType,
      },
      data: { quantity },
    });
  } else if (bookId) {
    // Step 3: Fallback check if ID was passed in bookId field
    const itemById = await prisma.bookCartItem.findFirst({
      where: { id: bookId, cartId: cart.id },
    });

    if (itemById) {
      await prisma.bookCartItem.update({
        where: { id: itemById.id },
        data: { quantity },
      });
    } else {
      await prisma.bookCartItem.updateMany({
        where: {
          cartId: cart.id,
          bookId,
        },
        data: { quantity },
      });
    }
  }

  return recalculateCart(cart.id);
};

export const BookCartService = {
  addToCart,
  getUserCart,
  removeFromCart,
  updateCart,
};

// Alias export for backward compatibility
export const CartService = BookCartService;

