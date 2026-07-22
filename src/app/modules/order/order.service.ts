/* eslint-disable @typescript-eslint/no-explicit-any */
import httpStatus from "http-status-codes";
import { prisma } from "../../config/prisma";
import AppError from "../../errorHelpers/AppError";
import { ICheckoutPayload, IOrderFilterQuery } from "./order.interface";
import { DeliveryStatus, PaymentStatus } from "@prisma/client";

// Process cart checkout and create BookOrder
const checkoutBookOrder = async (userId: string, payload: ICheckoutPayload) => {
  const { paymentMethod, addressId, newAddress, phone, shippingAddress } = payload;

  // Step 1: Fetch user's cart with items
  const cart = await prisma.bookCart.findUnique({
    where: { userId },
    include: { items: true },
  });

  if (!cart || cart.items.length === 0) {
    throw new AppError(httpStatus.BAD_REQUEST, "Your book cart is empty");
  }

  // Step 2: Analyze cart composition (Hardcopy vs Softcopy)
  const hasHardcopy = cart.items.some((i) => i.copyType === "Hardcopy");
  const hasSoftcopy = cart.items.some((i) => i.copyType === "Softcopy");

  // Step 3: Resolve delivery address and phone
  let finalPhone = phone;
  let finalAddress = shippingAddress;

  if (addressId) {
    // Look up saved address from UserAddress book
    const savedAddress = await prisma.userAddress.findFirst({
      where: { id: addressId, userId },
    });

    if (!savedAddress) {
      throw new AppError(httpStatus.NOT_FOUND, "Selected address not found in address book");
    }

    finalPhone = savedAddress.phone;
    finalAddress = [
      savedAddress.recipientName ? `Recipient: ${savedAddress.recipientName}` : "",
      savedAddress.address,
      savedAddress.city,
    ]
      .filter(Boolean)
      .join(", ");
  } else if (newAddress) {
    // Use newly submitted address
    finalPhone = newAddress.phone;
    finalAddress = [
      newAddress.recipientName ? `Recipient: ${newAddress.recipientName}` : "",
      newAddress.address,
      newAddress.city,
    ]
      .filter(Boolean)
      .join(", ");

    // If user checked "save to address book", persist it
    if (newAddress.saveToAddressBook) {
      await prisma.userAddress.create({
        data: {
          userId,
          title: newAddress.title || "Home",
          recipientName: newAddress.recipientName ?? null,
          phone: newAddress.phone,
          address: newAddress.address,
          city: newAddress.city ?? null,
        },
      });
    }
  }

  // Hardcopy validation (Address and phone are strictly required for physical shipping)
  if (hasHardcopy && (!finalPhone || !finalAddress)) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Phone number and shipping address are required for hardcopy delivery"
    );
  }

  // Step 4: Calculate total price breakdown
  const softTotal = cart.items
    .filter((i) => i.copyType === "Softcopy")
    .reduce((sum, i) => sum + i.price * i.quantity, 0);

  const hardTotal = cart.items
    .filter((i) => i.copyType === "Hardcopy")
    .reduce((sum, i) => sum + i.price * i.quantity, 0);

  const totalAmount = softTotal + hardTotal;

  // Step 5: Determine payment and delivery status based on method
  let paidAmount = 0;
  let dueAmount = totalAmount;
  let paymentStatus: PaymentStatus = PaymentStatus.pending;
  let deliveryStatus: DeliveryStatus = hasHardcopy
    ? DeliveryStatus.PENDING
    : DeliveryStatus.DELIVERED;

  if (paymentMethod === "ONLINE") {
    // 100% paid upfront online
    paidAmount = totalAmount;
    dueAmount = 0;
    paymentStatus = PaymentStatus.completed;
  } else if (paymentMethod === "HYBRID") {
    // Softcopy paid online now, hardcopy to be collected via COD
    paidAmount = softTotal;
    dueAmount = hardTotal;
    paymentStatus = PaymentStatus.partially_paid;
  } else if (paymentMethod === "COD") {
    // Entire amount to be collected on delivery
    paidAmount = 0;
    dueAmount = totalAmount;
    paymentStatus = PaymentStatus.pending;
  }

  // Step 6: Atomic database write transaction
  return prisma.$transaction(async (tx) => {
    // Create the primary order record
    const order = await tx.bookOrder.create({
      data: {
        userId,
        totalAmount,
        paidAmount,
        dueAmount,
        paymentMethod,
        paymentStatus,
        deliveryStatus,
        phone: finalPhone ?? null,
        shippingAddress: finalAddress ?? null,
        items: {
          create: cart.items.map((item) => ({
            bookId: item.bookId,
            copyType: item.copyType,
            price: item.price,
            quantity: item.quantity,
          })),
        },
      },
      include: { items: true },
    });

    // Instantly unlock digital library for paid softcopies
    if (hasSoftcopy && (paymentMethod === "ONLINE" || paymentMethod === "HYBRID")) {
      const softItems = cart.items.filter((i) => i.copyType === "Softcopy");
      for (const item of softItems) {
        await tx.userBookLibrary.upsert({
          where: {
            userId_bookId: { userId, bookId: item.bookId },
          },
          update: {},
          create: { userId, bookId: item.bookId },
        });
      }
    }

    // Decrement physical inventory stock for hardcopy books
    if (hasHardcopy) {
      const hardItems = cart.items.filter((i) => i.copyType === "Hardcopy");
      for (const item of hardItems) {
        await tx.book.update({
          where: { id: item.bookId },
          data: { stock: { decrement: item.quantity } },
        });
      }
    }

    // Clear cart upon successful order
    await tx.bookCartItem.deleteMany({ where: { cartId: cart.id } });
    await tx.bookCart.update({
      where: { id: cart.id },
      data: { totalPrice: 0 },
    });

    return order;
  });
};

// Retrieve user's order history
const getMyOrders = async (userId: string) => {
  return prisma.bookOrder.findMany({
    where: { userId },
    include: {
      items: {
        include: {
          book: {
            select: { title: true, image: true, author: true, pdfUrl: true },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
};

// Retrieve single order details
const getSingleOrder = async (userId: string, orderId: string, role?: string) => {
  const whereClause: any = { id: orderId };
  if (role !== "ADMIN") {
    whereClause.userId = userId;
  }

  const order = await prisma.bookOrder.findFirst({
    where: whereClause,
    include: {
      items: {
        include: {
          book: { select: { title: true, image: true, author: true, pdfUrl: true } },
        },
      },
      user: {
        select: { id: true, name: true, email: true, phone: true },
      },
    },
  });

  if (!order) {
    throw new AppError(httpStatus.NOT_FOUND, "Order not found");
  }

  return order;
};

// Admin order listing with filters (type, deliveryStatus, paymentStatus)
const getAllOrdersAdmin = async (query: IOrderFilterQuery) => {
  const filter: any = {};

  if (query.type === "hardcopy") {
    filter.items = { some: { copyType: "Hardcopy" } };
  } else if (query.type === "softcopy") {
    filter.items = { every: { copyType: "Softcopy" } };
  }

  if (query.deliveryStatus) {
    filter.deliveryStatus = query.deliveryStatus;
  }
  if (query.paymentStatus) {
    filter.paymentStatus = query.paymentStatus;
  }

  return prisma.bookOrder.findMany({
    where: filter,
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      items: { include: { book: { select: { title: true, image: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });
};

// Admin update delivery status (SHIPPED, DELIVERED, RETURNED, etc.)
const updateDeliveryStatus = async (
  orderId: string,
  deliveryStatus: DeliveryStatus
) => {
  const order = await prisma.bookOrder.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order) {
    throw new AppError(httpStatus.NOT_FOUND, "Order not found");
  }

  return prisma.$transaction(async (tx) => {
    const updateData: any = { deliveryStatus };

    // When DELIVERED, mark balance paid and unlock full-COD softcopy if any
    if (deliveryStatus === DeliveryStatus.DELIVERED) {
      updateData.paymentStatus = PaymentStatus.completed;
      updateData.paidAmount = order.totalAmount;
      updateData.dueAmount = 0;

      const softItems = order.items.filter((i) => i.copyType === "Softcopy");
      for (const item of softItems) {
        await tx.userBookLibrary.upsert({
          where: {
            userId_bookId: { userId: order.userId, bookId: item.bookId },
          },
          update: {},
          create: { userId: order.userId, bookId: item.bookId },
        });
      }
    }

    // If RETURNED, restore physical inventory stock
    if (deliveryStatus === DeliveryStatus.RETURNED) {
      const hardItems = order.items.filter((i) => i.copyType === "Hardcopy");
      for (const item of hardItems) {
        await tx.book.update({
          where: { id: item.bookId },
          data: { stock: { increment: item.quantity } },
        });
      }
    }

    return tx.bookOrder.update({
      where: { id: orderId },
      data: updateData,
    });
  });
};

export const OrderService = {
  checkoutBookOrder,
  getMyOrders,
  getSingleOrder,
  getAllOrdersAdmin,
  updateDeliveryStatus,
};
