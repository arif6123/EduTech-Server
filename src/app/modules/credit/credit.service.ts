/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  CreditPurchaseStatus,
  CreditReservationStatus,
  CreditTransactionType,
  Prisma,
} from "@prisma/client";
import httpStatus from "http-status-codes";
import { prisma } from "../../config/prisma";
import { stripe } from "../../config/stripe";
import AppError from "../../errorHelpers/AppError";
import {
  ICreateCreditPackagePayload,
  IUpdateCreditPackagePayload,
  ITogglePackageStatusPayload,
  ICreditPurchaseFilterQuery,
  ICreditTransactionFilterQuery,
  IDailyRewardInfo,
} from "./credit.interface";

const MAX_LIVE_PACKAGES = 4;
const DAILY_FREE_CREDITS = 2;
const SERIALIZABLE_RETRY_LIMIT = 3;

/**
 * Retry PostgreSQL serialization conflicts so concurrent wallet mutations
 * either commit safely or fail without leaving partial data.
 */
const runSerializableTransaction = async <T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> => {
  for (let attempt = 1; attempt <= SERIALIZABLE_RETRY_LIMIT; attempt++) {
    try {
      return await prisma.$transaction(operation, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (error) {
      const canRetry =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034" &&
        attempt < SERIALIZABLE_RETRY_LIMIT;

      if (!canRetry) {
        throw error;
      }
    }
  }

  throw new AppError(
    httpStatus.CONFLICT,
    "Backend Error: Wallet update could not be completed safely"
  );
};

// অ্যাডমিন কর্তৃক নতুন ক্রেডিট প্যাকেজ তৈরি
const createCreditPackage = async (payload: ICreateCreditPackagePayload) => {
  const { name, credits, price, isActive = false } = payload;

  if (!name || !credits || price === undefined) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Package name, credits and price are required"
    );
  }

  if (Number(credits) <= 0) {
    throw new AppError(httpStatus.BAD_REQUEST, "Credits must be greater than 0");
  }

  if (Number(price) < 0) {
    throw new AppError(httpStatus.BAD_REQUEST, "Price cannot be negative");
  }

  // লাইভ হিসেবে তৈরি করতে চাইলে ৪টির লিমিট চেক করা
  if (isActive === true) {
    const liveCount = await prisma.creditPackage.count({
      where: { isActive: true },
    });
    if (liveCount >= MAX_LIVE_PACKAGES) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        `Maximum ${MAX_LIVE_PACKAGES} packages can be live on store. Please create as draft or turn off an existing live package.`
      );
    }
  }

  const newPackage = await prisma.creditPackage.create({
    data: {
      name: name.trim(),
      credits: Number(credits),
      price: Number(price),
      isActive,
    },
  });

  return newPackage;
};

// স্টুডেন্টদের জন্য শুধুমাত্র সক্রিয় (LIVE ON STORE) প্যাকেজ লিস্ট আনা
const getAllCreditPackages = async () => {
  return prisma.creditPackage.findMany({
    where: { isActive: true },
    orderBy: { credits: "asc" },
  });
};

// অ্যাডমিন প্যানেলের জন্য সব প্যাকেজ (LIVE + DRAFT) আনা
const getAllCreditPackagesAdmin = async () => {
  return prisma.creditPackage.findMany({
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
  });
};

// ক্রেডিট প্যাকেজ লাইভ/ড্রাফট স্ট্যাটাস টগল করা (সর্বোচ্চ ৪টি লাইভ রাখার সুরক্ষা সহ)
const togglePackageStatus = async (
  packageId: string,
  payload?: ITogglePackageStatusPayload
) => {
  const isPackageExist = await prisma.creditPackage.findUnique({
    where: { id: packageId },
  });

  if (!isPackageExist) {
    throw new AppError(httpStatus.NOT_FOUND, "Credit package not found");
  }

  const targetStatus =
    payload?.isActive !== undefined ? payload.isActive : !isPackageExist.isActive;

  if (targetStatus === true && !isPackageExist.isActive) {
    const liveCount = await prisma.creditPackage.count({
      where: { isActive: true },
    });

    if (liveCount >= MAX_LIVE_PACKAGES) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        `Maximum ${MAX_LIVE_PACKAGES} packages can be live on store simultaneously. Please turn off another package first.`
      );
    }
  }

  const updatedPackage = await prisma.creditPackage.update({
    where: { id: packageId },
    data: { isActive: targetStatus },
  });

  return updatedPackage;
};

// অ্যাডমিন কর্তৃক প্যাকেজের তথ্য আপডেট
const updateCreditPackage = async (
  packageId: string,
  payload: IUpdateCreditPackagePayload
) => {
  const isPackageExist = await prisma.creditPackage.findUnique({
    where: { id: packageId },
  });

  if (!isPackageExist) {
    throw new AppError(httpStatus.NOT_FOUND, "Credit package not found");
  }

  const updateData: Prisma.CreditPackageUpdateInput = {};

  if (payload.name !== undefined) {
    updateData.name = payload.name.trim();
  }
  if (payload.credits !== undefined) {
    updateData.credits = Number(payload.credits);
  }
  if (payload.price !== undefined) {
    updateData.price = Number(payload.price);
  }
  if (payload.isActive !== undefined) {
    if (payload.isActive === true && !isPackageExist.isActive) {
      const liveCount = await prisma.creditPackage.count({
        where: { isActive: true },
      });
      if (liveCount >= MAX_LIVE_PACKAGES) {
        throw new AppError(
          httpStatus.BAD_REQUEST,
          `Maximum ${MAX_LIVE_PACKAGES} packages can be live on store simultaneously. Please turn off another package first.`
        );
      }
    }
    updateData.isActive = Boolean(payload.isActive);
  }

  const updatedPackage = await prisma.creditPackage.update({
    where: { id: packageId },
    data: updateData,
  });

  return updatedPackage;
};

// ক্রেডিট প্যাকেজ ডিলিট করা
const deleteCreditPackage = async (packageId: string) => {
  const isPackageExist = await prisma.creditPackage.findUnique({
    where: { id: packageId },
  });

  if (!isPackageExist) {
    throw new AppError(httpStatus.NOT_FOUND, "Credit package not found");
  }

  const purchaseCount = await prisma.creditPurchase.count({
    where: { packageId },
  });

  if (purchaseCount > 0) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Cannot delete this package because it has existing purchase records. Please move it to DRAFT / OFF instead."
    );
  }

  const deletedPackage = await prisma.creditPackage.delete({
    where: { id: packageId },
  });

  return deletedPackage;
};

// অ্যাডমিন ড্যাশবোর্ডের জন্য সব ক্রেডিট পারচেজ অর্ডার ফেচ করা (সার্চ ও পেজিনেশন সহ)
const getAllCreditPurchasesAdmin = async (query: ICreditPurchaseFilterQuery) => {
  const where: any = {};

  if (query.status) {
    where.status = query.status;
  }

  if (query.searchTerm) {
    where.OR = [
      { paymentReference: { contains: query.searchTerm, mode: "insensitive" } },
      { student: { name: { contains: query.searchTerm, mode: "insensitive" } } },
      { student: { email: { contains: query.searchTerm, mode: "insensitive" } } },
    ];
  }

  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
  const skip = (page - 1) * limit;

  const [purchases, total] = await Promise.all([
    prisma.creditPurchase.findMany({
      where,
      skip,
      take: limit,
      include: {
        student: {
          select: { id: true, name: true, email: true, phone: true },
        },
        package: {
          select: { id: true, name: true, credits: true, price: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.creditPurchase.count({ where }),
  ]);

  return {
    meta: {
      page,
      limit,
      total,
      totalPage: Math.ceil(total / limit),
    },
    data: purchases,
  };
};

// স্টুডেন্টের নিজস্ব ক্রেডিট কেনার হিস্ট্রি দেখা
const getMyCreditPurchases = async (studentId: string) => {
  return prisma.creditPurchase.findMany({
    where: { studentId },
    include: {
      package: {
        select: { id: true, name: true, credits: true, price: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
};

/**
 * স্টুডেন্টের ওয়ালেট ব্যালেন্স ফেচ এবং স্বয়ংক্রিয় দৈনিক ২ ফ্রি ক্রেডিট চেক ও অ্যাওয়ার্ড
 */
const getMyWallet = async (studentId: string) => {
  const now = new Date();
  const todayDateStr = now.toISOString().split("T")[0]; // YYYY-MM-DD

  // ওয়ালেট খুঁজে বের করা অথবা নতুন স্টুডেন্ট হলে তৈরি করা
  let wallet = await prisma.creditWallet.upsert({
    where: { studentId },
    update: {},
    create: { studentId, balance: 0, reservedBalance: 0 },
  });

  // চেক: আজ কি ইতিমধ্যে দৈনিক ফ্রি ক্রেডিট ক্লেইম করা হয়েছে?
  const lastClaimDateStr = wallet.lastDailyClaimAt
    ? wallet.lastDailyClaimAt.toISOString().split("T")[0]
    : null;

  const isEligibleForDailyReward = lastClaimDateStr !== todayDateStr;
  const todayStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  let dailyReward: IDailyRewardInfo = {
    awarded: false,
    credits: 0,
    message: "Daily bonus already claimed for today.",
  };

  // যদি আজ না নিয়ে থাকে: অ্যাটমিক ট্রানজ্যাকশনে ২ ক্রেডিট ওয়ালেটে যোগ হবে
  if (isEligibleForDailyReward) {
    try {
      const walletId = wallet.id;

      const updatedWallet = await runSerializableTransaction(async (tx) => {
        // Claim the date and increment together; only one concurrent request wins.
        const claim = await tx.creditWallet.updateMany({
          where: {
            id: walletId,
            OR: [
              { lastDailyClaimAt: null },
              { lastDailyClaimAt: { lt: todayStart } },
            ],
          },
          data: {
            balance: { increment: DAILY_FREE_CREDITS },
            lastDailyClaimAt: now,
          },
        });

        if (claim.count !== 1) {
          return null;
        }

        const updated = await tx.creditWallet.findUniqueOrThrow({
          where: { id: walletId },
        });

        // লেজারে বোনাস ট্রানজ্যাকশন রেকর্ড
        await tx.creditTransaction.create({
          data: {
            walletId,
            type: CreditTransactionType.BONUS,
            amount: DAILY_FREE_CREDITS,
            balanceAfter: updated.balance,
            referenceId: "DAILY_VISIT_REWARD",
            idempotencyKey: `idem_daily_${studentId}_${todayDateStr}`,
          },
        });

        return updated;
      });

      if (updatedWallet) {
        wallet = updatedWallet;
        dailyReward = {
          awarded: true,
          credits: DAILY_FREE_CREDITS,
          title: "Daily Login Bonus!",
          message: `Welcome back! You received ${DAILY_FREE_CREDITS} free credits today.`,
        };
      } else {
        wallet = await prisma.creditWallet.findUniqueOrThrow({
          where: { id: walletId },
        });
      }
    } catch (error) {
      console.error("Backend Error: Failed to award daily wallet credits", error);
      // কনকারেন্ট মাল্টি-ট্যাব রিকোয়েস্টে ডুপ্লিকেট ক্লেইম হলে সেফলি ইগনোর করা
      dailyReward = {
        awarded: false,
        credits: 0,
        message: "Daily bonus already claimed for today.",
      };
      wallet = await prisma.creditWallet.findUniqueOrThrow({
        where: { id: wallet.id },
      });
    }
  }

  return {
    id: wallet.id,
    balance: wallet.balance,
    reservedBalance: wallet.reservedBalance,
    totalBalance: wallet.balance + wallet.reservedBalance,
    lastDailyClaimAt: wallet.lastDailyClaimAt,
    dailyReward,
  };
};

/**
 * ক্রেডিট ট্রানজ্যাকশন লেজার হিস্ট্রি (ফিল্টার ও পেজিনেশন সহ)
 */
const getMyTransactions = async (
  studentId: string,
  query: ICreditTransactionFilterQuery
) => {
  const wallet = await prisma.creditWallet.findUnique({
    where: { studentId },
    select: { id: true },
  });

  if (!wallet) {
    return {
      meta: { page: 1, limit: 10, total: 0, totalPage: 0 },
      data: [],
    };
  }

  const where: Prisma.CreditTransactionWhereInput = {
    walletId: wallet.id,
  };

  if (query.type && query.type !== "ALL") {
    where.type = query.type as CreditTransactionType;
  }

  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
  const skip = (page - 1) * limit;

  const [transactions, total] = await Promise.all([
    prisma.creditTransaction.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.creditTransaction.count({ where }),
  ]);

  return {
    meta: {
      page,
      limit,
      total,
      totalPage: Math.ceil(total / limit),
    },
    data: transactions.map((t) => ({
      id: t.id,
      type: t.type,
      amount: t.amount,
      balanceAfter: t.balanceAfter,
      referenceId: t.referenceId,
      status: "COMPLETED",
      createdAt: t.createdAt,
    })),
  };
};

/**
 * ক্রেডিট প্যাকেজ কেনার জন্য স্ট্রাইপ PaymentIntent তৈরি
 */
const createCreditPaymentIntent = async (
  studentId: string,
  packageId: string
) => {
  const creditPackage = await prisma.creditPackage.findUnique({
    where: { id: packageId, isActive: true },
  });

  if (!creditPackage) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      "Backend Error: Credit package not found or inactive"
    );
  }

  const priceInCents = Math.round(Number(creditPackage.price) * 100);

  const paymentIntent = await stripe.paymentIntents.create({
    amount: priceInCents,
    currency: "usd",
    metadata: {
      studentId,
      packageId,
      credits: String(creditPackage.credits),
      type: "CREDIT_PURCHASE",
    },
  });

  const purchase = await prisma.creditPurchase.create({
    data: {
      studentId,
      packageId,
      credits: creditPackage.credits,
      amount: creditPackage.price,
      currency: "USD",
      paymentProvider: "STRIPE",
      paymentReference: paymentIntent.id,
      status: CreditPurchaseStatus.PENDING,
    },
  });

  return {
    clientSecret: paymentIntent.client_secret,
    purchaseId: purchase.id,
    credits: creditPackage.credits,
    amount: creditPackage.price,
  };
};

/**
 * পেমেন্ট সফল হলে ক্রেডিট ওয়ালেটে যুক্ত করা
 */
const confirmCreditPurchase = async (
  studentId: string,
  paymentIntentId: string
) => {
  const intent = await stripe.paymentIntents.retrieve(paymentIntentId);

  if (intent.status !== "succeeded") {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Backend Error: Payment has not succeeded yet"
    );
  }

  return runSerializableTransaction(async (tx) => {
    const purchase = await tx.creditPurchase.findFirst({
      where: { paymentReference: paymentIntentId, studentId },
    });

    if (!purchase) {
      throw new AppError(
        httpStatus.NOT_FOUND,
        "Backend Error: Purchase record not found"
      );
    }

    if (purchase.status === CreditPurchaseStatus.PAID) {
      return { message: "Already credited to wallet" };
    }

    if (purchase.status !== CreditPurchaseStatus.PENDING) {
      throw new AppError(
        httpStatus.CONFLICT,
        "Backend Error: Credit purchase is not pending"
      );
    }

    // Claim the purchase so a concurrent confirmation cannot credit it twice.
    const purchaseClaim = await tx.creditPurchase.updateMany({
      where: {
        id: purchase.id,
        status: CreditPurchaseStatus.PENDING,
        transactionId: null,
      },
      data: {
        status: CreditPurchaseStatus.PAID,
        paidAt: new Date(),
      },
    });

    if (purchaseClaim.count !== 1) {
      throw new AppError(
        httpStatus.CONFLICT,
        "Backend Error: Credit purchase has already been processed"
      );
    }

    const wallet = await tx.creditWallet.upsert({
      where: { studentId },
      update: {},
      create: { studentId, balance: 0, reservedBalance: 0 },
    });

    // ১. ওয়ালেট আপডেট
    const updatedWallet = await tx.creditWallet.update({
      where: { id: wallet.id },
      data: { balance: { increment: purchase.credits } },
    });

    // ২. ট্রানজ্যাকশন লেজার তৈরি
    const transaction = await tx.creditTransaction.create({
      data: {
        walletId: wallet.id,
        type: CreditTransactionType.PURCHASE,
        amount: purchase.credits,
        balanceAfter: updatedWallet.balance,
        referenceId: purchase.id,
        idempotencyKey: `idem_pur_${paymentIntentId}`,
      },
    });

    // ৩. পারচেজ রেকর্ড কমপ্লিট করা
    await tx.creditPurchase.update({
      where: { id: purchase.id },
      data: {
        transactionId: transaction.id,
      },
    });

    return {
      success: true,
      credited: purchase.credits,
      newBalance: updatedWallet.balance,
    };
  });
};

/** Credit reservation lifecycle for operations that may still fail. */
// Reject invalid amounts before any wallet or ledger mutation occurs.
const validateCreditAmount = (amount: number) => {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Backend Error: Credit amount must be a positive integer"
    );
  }
};

// Ensure an idempotency reference cannot be reused by another student or amount.
const validateReservationOwner = (
  reservation: {
    amount: number;
    wallet: { studentId: string };
  },
  studentId: string,
  expectedAmount?: number
) => {
  if (reservation.wallet.studentId !== studentId) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "Backend Error: This credit reservation belongs to another student"
    );
  }

  if (
    expectedAmount !== undefined &&
    reservation.amount !== expectedAmount
  ) {
    throw new AppError(
      httpStatus.CONFLICT,
      "Backend Error: Reservation amount does not match"
    );
  }
};

/**
 * Move credits from the spendable balance into a durable reservation.
 * The conditional wallet update prevents concurrent requests from overspending.
 */
const reserveCredits = async (
  studentId: string,
  amount: number,
  referenceId: string
) => {
  validateCreditAmount(amount);

  const existingReservation = await prisma.creditReservation.findUnique({
    where: { referenceId },
    include: {
      wallet: {
        select: { studentId: true, balance: true, reservedBalance: true },
      },
    },
  });

  // A repeated request returns its existing hold without moving money again.
  if (existingReservation) {
    validateReservationOwner(existingReservation, studentId, amount);

    if (existingReservation.status === CreditReservationStatus.RELEASED) {
      throw new AppError(
        httpStatus.CONFLICT,
        "Backend Error: This credit reservation was already released"
      );
    }

    return {
      reservation: existingReservation,
      balance: existingReservation.wallet.balance,
      reservedBalance: existingReservation.wallet.reservedBalance,
      idempotent: true,
    };
  }

  try {
    return await runSerializableTransaction(async (tx) => {
        const wallet = await tx.creditWallet.findUnique({
          where: { studentId },
          select: { id: true },
        });

        if (!wallet) {
          throw new AppError(
            httpStatus.PAYMENT_REQUIRED,
            `Backend Error: Insufficient credits. You need ${amount} credits.`
          );
        }

        // Only a wallet with enough currently spendable credits can be reserved.
        const walletUpdate = await tx.creditWallet.updateMany({
          where: { id: wallet.id, balance: { gte: amount } },
          data: {
            balance: { decrement: amount },
            reservedBalance: { increment: amount },
          },
        });

        if (walletUpdate.count !== 1) {
          throw new AppError(
            httpStatus.PAYMENT_REQUIRED,
            `Backend Error: Insufficient credits. You need ${amount} credits.`
          );
        }

        const updatedWallet = await tx.creditWallet.findUniqueOrThrow({
          where: { id: wallet.id },
        });

        const reservation = await tx.creditReservation.create({
          data: {
            walletId: wallet.id,
            referenceId,
            amount,
            status: CreditReservationStatus.RESERVED,
          },
        });

        // Keep the existing wallet-history API useful for in-progress holds.
        await tx.creditTransaction.create({
          data: {
            walletId: wallet.id,
            type: CreditTransactionType.RESERVE,
            amount: -amount,
            balanceAfter: updatedWallet.balance,
            referenceId,
            idempotencyKey: `idem_reserve_${referenceId}`,
          },
        });

        return {
          reservation,
          balance: updatedWallet.balance,
          reservedBalance: updatedWallet.reservedBalance,
          idempotent: false,
        };
      });
  } catch (error) {
    // If identical requests race, the unique reference rolls one transaction back.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const reservation = await prisma.creditReservation.findUnique({
        where: { referenceId },
        include: {
          wallet: {
            select: { studentId: true, balance: true, reservedBalance: true },
          },
        },
      });

      if (reservation) {
        validateReservationOwner(reservation, studentId, amount);
        return {
          reservation,
          balance: reservation.wallet.balance,
          reservedBalance: reservation.wallet.reservedBalance,
          idempotent: true,
        };
      }
    }

    throw error;
  }
};

/**
 * Finalize a hold as usage inside the caller's persistence transaction.
 * This keeps MCQ creation, generation completion and charging atomic.
 */
const captureReservedCreditsInTransaction = async (
  tx: Prisma.TransactionClient,
  studentId: string,
  referenceId: string
) => {
  const reservation = await tx.creditReservation.findUnique({
    where: { referenceId },
    include: { wallet: { select: { studentId: true } } },
  });

  if (!reservation) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      "Backend Error: Credit reservation was not found"
    );
  }

  validateReservationOwner(reservation, studentId);

  // A repeated completion is safe and cannot charge the wallet twice.
  if (reservation.status === CreditReservationStatus.CAPTURED) {
    return { reservation, idempotent: true };
  }

  if (reservation.status === CreditReservationStatus.RELEASED) {
    throw new AppError(
      httpStatus.CONFLICT,
      "Backend Error: Released credits cannot be captured"
    );
  }

  const stateUpdate = await tx.creditReservation.updateMany({
    where: { id: reservation.id, status: CreditReservationStatus.RESERVED },
    data: {
      status: CreditReservationStatus.CAPTURED,
      capturedAt: new Date(),
    },
  });

  if (stateUpdate.count !== 1) {
    throw new AppError(
      httpStatus.CONFLICT,
      "Backend Error: Credit reservation has already been settled"
    );
  }

  // Capturing consumes the reserved amount without reducing spendable balance again.
  const walletUpdate = await tx.creditWallet.updateMany({
    where: {
      id: reservation.walletId,
      reservedBalance: { gte: reservation.amount },
    },
    data: { reservedBalance: { decrement: reservation.amount } },
  });

  if (walletUpdate.count !== 1) {
    throw new AppError(
      httpStatus.CONFLICT,
      "Backend Error: Reserved wallet balance is inconsistent"
    );
  }

  const updatedWallet = await tx.creditWallet.findUniqueOrThrow({
    where: { id: reservation.walletId },
  });

  await tx.creditTransaction.create({
    data: {
      walletId: reservation.walletId,
      type: CreditTransactionType.USAGE,
      amount: -reservation.amount,
      balanceAfter: updatedWallet.balance,
      referenceId,
      idempotencyKey: `idem_capture_${referenceId}`,
    },
  });

  return {
    reservationId: reservation.id,
    captured: reservation.amount,
    balance: updatedWallet.balance,
    reservedBalance: updatedWallet.reservedBalance,
    idempotent: false,
  };
};

/** Return a failed operation's hold to the spendable wallet balance. */
const releaseReservedCredits = async (
  studentId: string,
  referenceId: string
) => {
  return runSerializableTransaction(async (tx) => {
      const reservation = await tx.creditReservation.findUnique({
        where: { referenceId },
        include: { wallet: { select: { studentId: true } } },
      });

      // Missing or already-released reservations make failure recovery idempotent.
      if (!reservation) {
        return { released: 0, idempotent: true };
      }

      validateReservationOwner(reservation, studentId);

      if (reservation.status === CreditReservationStatus.RELEASED) {
        return { released: reservation.amount, idempotent: true };
      }

      // A committed capture must never be converted into a refund by a late handler.
      if (reservation.status === CreditReservationStatus.CAPTURED) {
        return {
          released: 0,
          captured: reservation.amount,
          idempotent: true,
        };
      }

      const stateUpdate = await tx.creditReservation.updateMany({
        where: { id: reservation.id, status: CreditReservationStatus.RESERVED },
        data: {
          status: CreditReservationStatus.RELEASED,
          releasedAt: new Date(),
        },
      });

      if (stateUpdate.count !== 1) {
        throw new AppError(
          httpStatus.CONFLICT,
          "Backend Error: Credit reservation has already been settled"
        );
      }

      const walletUpdate = await tx.creditWallet.updateMany({
        where: {
          id: reservation.walletId,
          reservedBalance: { gte: reservation.amount },
        },
        data: {
          balance: { increment: reservation.amount },
          reservedBalance: { decrement: reservation.amount },
        },
      });

      if (walletUpdate.count !== 1) {
        throw new AppError(
          httpStatus.CONFLICT,
          "Backend Error: Reserved wallet balance is inconsistent"
        );
      }

      const updatedWallet = await tx.creditWallet.findUniqueOrThrow({
        where: { id: reservation.walletId },
      });

      await tx.creditTransaction.create({
        data: {
          walletId: reservation.walletId,
          type: CreditTransactionType.RELEASE,
          amount: reservation.amount,
          balanceAfter: updatedWallet.balance,
          referenceId,
          idempotencyKey: `idem_release_${referenceId}`,
        },
      });

      return {
        released: reservation.amount,
        balance: updatedWallet.balance,
        reservedBalance: updatedWallet.reservedBalance,
        idempotent: false,
      };
    });
};

/** Legacy immediate credit deduction retained for non-reservation callers. */
const spendCredits = async (
  studentId: string,
  amount: number,
  referenceId: string
) => {
  validateCreditAmount(amount);
  const idempotencyKey = `idem_use_${referenceId}`;

  return runSerializableTransaction(async (tx) => {
    // A stable key makes client or worker retries safe.
    const existingTransaction = await tx.creditTransaction.findUnique({
      where: { idempotencyKey },
      include: { wallet: { select: { studentId: true } } },
    });

    if (existingTransaction) {
      if (
        existingTransaction.wallet.studentId !== studentId ||
        existingTransaction.amount !== -amount
      ) {
        throw new AppError(
          httpStatus.CONFLICT,
          "Backend Error: Credit usage idempotency key does not match"
        );
      }

      return {
        newBalance: existingTransaction.balanceAfter,
        idempotent: true,
      };
    }

    const wallet = await tx.creditWallet.findUnique({
      where: { studentId },
    });

    if (!wallet) {
      throw new AppError(
        httpStatus.PAYMENT_REQUIRED,
        `Backend Error: Insufficient credits. You need ${amount} credits to take this AI exam.`
      );
    }

    // Check and decrement in one statement so the same balance cannot be reused.
    const walletUpdate = await tx.creditWallet.updateMany({
      where: { id: wallet.id, balance: { gte: amount } },
      data: { balance: { decrement: amount } },
    });

    if (walletUpdate.count !== 1) {
      throw new AppError(
        httpStatus.PAYMENT_REQUIRED,
        `Backend Error: Insufficient credits. You need ${amount} credits to take this AI exam.`
      );
    }

    const updatedWallet = await tx.creditWallet.findUniqueOrThrow({
      where: { id: wallet.id },
    });

    await tx.creditTransaction.create({
      data: {
        walletId: wallet.id,
        type: CreditTransactionType.USAGE,
        amount: -amount,
        balanceAfter: updatedWallet.balance,
        referenceId,
        idempotencyKey,
      },
    });

    return { newBalance: updatedWallet.balance, idempotent: false };
  });
};

/**
 * ক্রেডিট অটো-রিফান্ড (AI এক্সাম তৈরি বা সিস্টেমে ফেইল হলে)
 */
const refundCredits = async (
  studentId: string,
  amount: number,
  referenceId: string
) => {
  validateCreditAmount(amount);
  const idempotencyKey = `idem_refund_${referenceId}`;

  return runSerializableTransaction(async (tx) => {
    // Replaying the same refund returns the original result without adding again.
    const existingTransaction = await tx.creditTransaction.findUnique({
      where: { idempotencyKey },
      include: { wallet: { select: { studentId: true } } },
    });

    if (existingTransaction) {
      if (
        existingTransaction.wallet.studentId !== studentId ||
        existingTransaction.amount !== amount
      ) {
        throw new AppError(
          httpStatus.CONFLICT,
          "Backend Error: Credit refund idempotency key does not match"
        );
      }

      return {
        newBalance: existingTransaction.balanceAfter,
        idempotent: true,
      };
    }

    const wallet = await tx.creditWallet.upsert({
      where: { studentId },
      update: {},
      create: { studentId, balance: 0, reservedBalance: 0 },
    });

    // Increment inside PostgreSQL so another addition cannot be overwritten.
    const updatedWallet = await tx.creditWallet.update({
      where: { id: wallet.id },
      data: { balance: { increment: amount } },
    });

    await tx.creditTransaction.create({
      data: {
        walletId: wallet.id,
        type: CreditTransactionType.REFUND,
        amount: amount,
        balanceAfter: updatedWallet.balance,
        referenceId,
        idempotencyKey,
      },
    });

    return { newBalance: updatedWallet.balance, idempotent: false };
  });
};

export const CreditService = {
  createCreditPackage,
  getAllCreditPackages,
  getAllCreditPackagesAdmin,
  togglePackageStatus,
  updateCreditPackage,
  deleteCreditPackage,
  getAllCreditPurchasesAdmin,
  getMyCreditPurchases,
  getMyWallet,
  getMyTransactions,
  createCreditPaymentIntent,
  confirmCreditPurchase,
  spendCredits,
  refundCredits,
  reserveCredits,
  captureReservedCreditsInTransaction,
  releaseReservedCredits,
};
