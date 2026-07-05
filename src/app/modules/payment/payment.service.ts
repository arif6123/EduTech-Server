/* eslint-disable @typescript-eslint/no-explicit-any */
import Stripe from "stripe";
import { prisma } from "../../config/prisma";
import { stripe } from "../../config/stripe";
import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import httpStatus from "http-status-codes";

const createPaymentIntent = async (userId: string) => {
  const cart = await prisma.courseCart.findUnique({
    where: { userId },
    include: { items: true },
  });

  if (!cart || cart.items.length === 0) {
    throw new Error("Cart is empty");
  }

  const amount = cart.items.reduce((sum, item) => sum + Number(item.price), 0);

  const paymentIntent = await stripe.paymentIntents.create({
    amount,
    currency: "usd",
    metadata: { userId },
  });

  await prisma.payment.create({
    data: {
      userId,
      amount,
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

  await prisma.courseCartItem.deleteMany({
    where: {
      cart: { userId },
    },
  });

  await prisma.courseCart.update({
    where: { userId },
    data: { totalPrice: 0 },
  });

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

    if (intentId) {
      // Update payment record to completed status
      await prisma.payment.updateMany({
        where: { paymentIntentId: intentId },
        data: { status: "completed" },
      });

      // Clear the student's cart after verified purchase
      if (userId) {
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
