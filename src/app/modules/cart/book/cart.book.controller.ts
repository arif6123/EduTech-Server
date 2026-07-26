import { Request, Response } from "express";
import { catchAsync } from "../../../utils/catchAsync";
import { sendResponse } from "../../../utils/sendResponse";
import httpStatus from "http-status-codes";
import { BookCartService } from "./cart.book.service";
import AppError from "../../../errorHelpers/AppError";

// Add book to cart
const addToCart = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const { bookId, quantity, copyType } = req.body;

  const cart = await BookCartService.addToCart({ userId, bookId, quantity, copyType });

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Book added to cart successfully",
    data: cart,
  });
});

// Get user's book cart
const getUserCart = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;

  if (!userId) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }

  const cart = await BookCartService.getUserCart(userId);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Cart retrieved successfully",
    data: cart,
  });
});

// Remove book or item from cart
const removeFromCart = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const itemIdOrBookId = req.params.bookId;
  const copyType = (req.query.copyType as "Hardcopy" | "Softcopy" | undefined) || req.body?.copyType;

  if (!userId || !itemIdOrBookId) {
    throw new AppError(httpStatus.NOT_FOUND, "User or book not found");
  }

  const cart = await BookCartService.removeFromCart(userId, itemIdOrBookId, copyType);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Book removed from cart successfully",
    data: cart,
  });
});

// Update quantity for a book in cart
const updateCart = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const { bookId, cartItemId, quantity, copyType } = req.body;

  if (!userId) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }

  const cart = await BookCartService.updateCart({
    userId,
    cartItemId,
    bookId,
    copyType,
    quantity,
  });

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Cart updated successfully",
    data: cart,
  });
});

export const BookCartController = {
  addToCart,
  getUserCart,
  removeFromCart,
  updateCart,
};

// Alias export for backward compatibility
export const CartController = BookCartController;

