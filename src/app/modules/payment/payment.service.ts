import { prisma } from "../../config/prisma";
import { stripe } from "../../config/stripe";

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

export const PaymentService = {
  createPaymentIntent,
  verifyPayment,
};
