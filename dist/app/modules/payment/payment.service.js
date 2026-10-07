"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentService = void 0;
const prisma_1 = require("../../config/prisma");
const stripe_1 = require("../../config/stripe");
const createPaymentIntent = async (userId) => {
    const cart = await prisma_1.prisma.courseCart.findUnique({
        where: { userId },
        include: { items: true },
    });
    if (!cart || cart.items.length === 0) {
        throw new Error("Cart is empty");
    }
    const amount = cart.items.reduce((sum, item) => sum + Number(item.price), 0);
    const paymentIntent = await stripe_1.stripe.paymentIntents.create({
        amount,
        currency: "usd",
        metadata: { userId },
    });
    await prisma_1.prisma.payment.create({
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
const verifyPayment = async (intentId, userId) => {
    const paymentIntent = await stripe_1.stripe.paymentIntents.retrieve(intentId);
    if (paymentIntent.status !== "succeeded") {
        throw new Error("Payment not completed");
    }
    const existingPayment = await prisma_1.prisma.payment.findUnique({
        where: { paymentIntentId: intentId },
    });
    if (!existingPayment || existingPayment.userId !== userId) {
        throw new Error("Payment record not found");
    }
    const payment = await prisma_1.prisma.payment.update({
        where: { paymentIntentId: intentId },
        data: { status: "completed" },
        include: { courses: { include: { course: true } } },
    });
    await prisma_1.prisma.courseCartItem.deleteMany({
        where: {
            cart: { userId },
        },
    });
    await prisma_1.prisma.courseCart.update({
        where: { userId },
        data: { totalPrice: 0 },
    });
    return payment;
};
exports.PaymentService = {
    createPaymentIntent,
    verifyPayment,
};
//# sourceMappingURL=payment.service.js.map