import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { OrderService } from "./order.service";
import AppError from "../../errorHelpers/AppError";

// Customer checkout API
const checkout = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  if (!userId) {
    throw new AppError(httpStatus.UNAUTHORIZED, "User not authenticated");
  }

  const order = await OrderService.checkoutBookOrder(userId, req.body);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Order placed successfully",
    data: order,
  });
});

// Customer view their own orders
const getMyOrders = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  if (!userId) {
    throw new AppError(httpStatus.UNAUTHORIZED, "User not authenticated");
  }

  const orders = await OrderService.getMyOrders(userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Orders retrieved successfully",
    data: orders,
  });
});

// View single order details
const getSingleOrder = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const id = req.params.id as string;
  const role = req.user?.role;

  if (!userId) {
    throw new AppError(httpStatus.UNAUTHORIZED, "User not authenticated");
  }

  const order = await OrderService.getSingleOrder(userId, id, role);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Order retrieved successfully",
    data: order,
  });
});

// Admin view all orders with filtering
const getAllOrdersAdmin = catchAsync(async (req: Request, res: Response) => {
  const orders = await OrderService.getAllOrdersAdmin(req.query);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Admin orders retrieved successfully",
    data: orders,
  });
});

// Admin update delivery status
const updateDeliveryStatus = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const { deliveryStatus } = req.body;

  const updatedOrder = await OrderService.updateDeliveryStatus(id, deliveryStatus);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Delivery status updated successfully",
    data: updatedOrder,
  });
});

export const OrderController = {
  checkout,
  getMyOrders,
  getSingleOrder,
  getAllOrdersAdmin,
  updateDeliveryStatus,
};
