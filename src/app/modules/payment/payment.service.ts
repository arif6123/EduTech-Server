/* eslint-disable @typescript-eslint/no-explicit-any */
import Stripe from "stripe";
import { prisma } from "../../config/prisma";
import { stripe } from "../../config/stripe";
import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import httpStatus from "http-status-codes";
import { ICreatePaymentIntentPayload } from "./payment.interface";

// Create Stripe PaymentIntent for either course or book checkout
const createPaymentIntent = async (
  userId: string,
  payload?: ICreatePaymentIntentPayload
) => {
  let targetType = payload?.type;

  // Auto-detect target cart if type is not explicitly provided
  if (!targetType) {
    const courseCart = await prisma.courseCart.findUnique({
      where: { userId },
      include: { items: true },
    });
    if (courseCart && courseCart.items.length > 0) {
      targetType = "course";
    } else {
      targetType = "book";
    }
  }

  // Handle Book Cart checkout
  if (targetType === "book") {
    const cart = await prisma.bookCart.findUnique({
      where: { userId },
      include: { items: true },
    });

    if (!cart || cart.items.length === 0) {
      throw new AppError(httpStatus.BAD_REQUEST, "Book cart is empty");
    }

    // If payment method is HYBRID, only charge softcopy amount online
    let totalDollarAmount = 0;
    if (payload?.paymentMethod === "HYBRID") {
      totalDollarAmount = cart.items
        .filter((item) => item.copyType === "Softcopy")
        .reduce((sum, item) => sum + item.price * item.quantity, 0);

      if (totalDollarAmount <= 0) {
        throw new AppError(
          httpStatus.BAD_REQUEST,
          "No softcopy books in cart to pay online for hybrid payment"
        );
      }
    } else {
      // Full online payment
      totalDollarAmount = cart.items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );
    }

    const amountInCents = Math.round(totalDollarAmount * 100);

    // Create Stripe payment intent for books
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: "usd",
      metadata: {
        userId,
        type: "book",
        paymentMethod: payload?.paymentMethod || "ONLINE",
      },
    });

    // Record pending payment in database
    await prisma.payment.create({
      data: {
        userId,
        amount: totalDollarAmount,
        paymentIntentId: paymentIntent.id,
        status: "pending",
      },
    });

    return paymentIntent.client_secret;
  }

  // Handle Course Cart checkout
  const cart = await prisma.courseCart.findUnique({
    where: { userId },
    include: { items: true },
  });

  if (!cart || cart.items.length === 0) {
    throw new AppError(httpStatus.BAD_REQUEST, "Course cart is empty");
  }

  // Calculate total course cart price in USD dollars
  const totalDollarAmount = cart.items.reduce(
    (sum, item) => sum + Number(item.price),
    0
  );

  const amountInCents = Math.round(totalDollarAmount * 100);

  // Initialize Stripe Payment Intent for course checkout
  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountInCents,
    currency: "usd",
    metadata: { userId, type: "course" },
  });

  // Save payment in database with status pending
  await prisma.payment.create({
    data: {
      userId,
      amount: totalDollarAmount,
      paymentIntentId: paymentIntent.id,
      status: "pending",
      courses: {
        create: cart.items.map((item) => ({
          courseId: item.courseId,
        })),
      },
    },
  });

  return paymentIntent.client_secret;
};

const verifyPayment = async (intentId: string, userId: string) => {
  const paymentIntent = await stripe.paymentIntents.retrieve(intentId);

  if (paymentIntent.status !== "succeeded") {
    throw new Error("Payment not completed");
  }

  const existingPayment = await prisma.payment.findUnique({
    where: { paymentIntentId: intentId },
  });

  if (!existingPayment || existingPayment.userId !== userId) {
    throw new Error("Payment record not found");
  }

  const payment = await prisma.payment.update({
    where: { paymentIntentId: intentId },
    data: { status: "completed" },
    include: { courses: { include: { course: true } } },
  });

  // Only clear course cart if this was a course purchase
  if (paymentIntent.metadata?.type !== "book") {
    await prisma.courseCartItem.deleteMany({
      where: {
        cart: { userId },
      },
    });

    await prisma.courseCart.update({
      where: { userId },
      data: { totalPrice: 0 },
    });
  }

  return payment;
};

// Process Stripe webhook events securely with cryptographic signature check
const handleStripeWebhook = async (signature: string, rawBody: Buffer) => {
  let event: Stripe.Event;

  // Step 1: Verify the webhook signature against the secret to validate authenticity
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      envVars.STRIPE_WEBHOOK_SECRET
    );
  } catch (err: any) {
    throw new AppError(httpStatus.BAD_REQUEST, `Webhook Error: ${err.message}`);
  }

  // Step 2: Handle successfully completed payment intent
  if (event.type === "payment_intent.succeeded") {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    const intentId = paymentIntent.id;
    const userId = paymentIntent.metadata?.userId;
    const type = paymentIntent.metadata?.type;

    if (intentId) {
      // Update payment record to completed status
      await prisma.payment.updateMany({
        where: { paymentIntentId: intentId },
        data: { status: "completed" },
      });

      // Clear course cart only if this was a course purchase
      if (userId && type !== "book") {
        await prisma.courseCartItem.deleteMany({
          where: {
            cart: { userId },
          },
        });

        await prisma.courseCart.updateMany({
          where: { userId },
          data: { totalPrice: 0 },
        });
      }
    }
  }

  // Step 3: Handle failed payment event
  if (event.type === "payment_intent.payment_failed") {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    if (paymentIntent.id) {
      await prisma.payment.updateMany({
        where: { paymentIntentId: paymentIntent.id },
        data: { status: "failed" },
      });
    }
  }

  return { received: true };
};

export const PaymentService = {
  createPaymentIntent,
  verifyPayment,
  handleStripeWebhook,
};
