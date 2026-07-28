/* eslint-disable @typescript-eslint/no-non-null-assertion */
// payment.controller.ts
import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { PaymentService } from "./payment.service";

// Create Stripe PaymentIntent for courses or book cart checkout
const createPaymentIntent = catchAsync(
  async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { type, paymentMethod } = req.body;

    const clientSecret = await PaymentService.createPaymentIntent(userId, {
      type,
      paymentMethod,
    });

    res.status(httpStatus.OK).json({
      success: true,
      clientSecret,
    });
  }
);

const verifyPayment = catchAsync(async (req: Request, res: Response) => {
  const { intentId } = req.params;
  const userId = req.user!.userId;

  if (!intentId) {
    throw new Error("Payment intent ID is required");
  }
  
  const result = await PaymentService.verifyPayment(intentId, userId);
  
  res.status(httpStatus.OK).json({
    success: true,
    data: result,
  });
});
// Process Stripe webhook events (such as successful payments)
const handleStripeWebhook = catchAsync(async (req: Request, res: Response) => {
  const signature = req.headers["stripe-signature"] as string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawBody = (req as any).rawBody;

  // Validate presence of signature and raw payload
  if (!signature || !rawBody) {
    res.status(httpStatus.BAD_REQUEST).json({
      success: false,
      message: "Missing Stripe signature or payload",
    });
    return;
  }

  // Delegate event processing to payment service
  const result = await PaymentService.handleStripeWebhook(signature, rawBody);

  res.status(httpStatus.OK).json(result);
});

export const PaymentController = {
  createPaymentIntent,
  verifyPayment,
  handleStripeWebhook,
};
