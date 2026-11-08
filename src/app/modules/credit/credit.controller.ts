import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { CreditService } from "./credit.service";

const createCreditPackage = catchAsync(async (req: Request, res: Response) => {
  const result = await CreditService.createCreditPackage(req.body);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Credit package created successfully",
    data: result,
  });
});

// স্টুডেন্টদের জন্য শুধু লাইভ প্যাকেজ
const getAllCreditPackages = catchAsync(async (req: Request, res: Response) => {
  const result = await CreditService.getAllCreditPackages();

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Credit packages retrieved successfully",
    data: result,
  });
});

// অ্যাডমিনের জন্য সব প্যাকেজ (Live + Draft)
const getAllCreditPackagesAdmin = catchAsync(async (req: Request, res: Response) => {
  const result = await CreditService.getAllCreditPackagesAdmin();

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "All credit packages retrieved successfully for admin",
    data: result,
  });
});

// প্যাকেজ লাইভ/ড্রাফট স্ট্যাটাস টগল
const togglePackageStatus = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const result = await CreditService.togglePackageStatus(id, req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: result.isActive
      ? "Credit package is now LIVE on store"
      : "Credit package moved to DRAFT / OFF",
    data: result,
  });
});

const updateCreditPackage = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const result = await CreditService.updateCreditPackage(id, req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Credit package updated successfully",
    data: result,
  });
});

// ক্রেডিট প্যাকেজ ডিলিট কন্ট্রোলার
const deleteCreditPackage = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const result = await CreditService.deleteCreditPackage(id);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Credit package deleted successfully",
    data: result,
  });
});

// অ্যাডমিনের জন্য সব ক্রেডিট পারচেজ অর্ডার দেখার কন্ট্রোলার
const getAllCreditPurchasesAdmin = catchAsync(async (req: Request, res: Response) => {
  const result = await CreditService.getAllCreditPurchasesAdmin(req.query);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Credit purchase orders retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

// স্টুডেন্টের নিজস্ব পারচেজ হিস্ট্রি দেখার কন্ট্রোলার
const getMyCreditPurchases = catchAsync(async (req: Request, res: Response) => {
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  const userId = req.user!.userId;
  const result = await CreditService.getMyCreditPurchases(userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "My credit purchases retrieved successfully",
    data: result,
  });
});

// আমার ওয়ালেট ব্যালেন্স ও অটো-ডেইলি রিওয়ার্ড ফেচ
const getMyWallet = catchAsync(async (req: Request, res: Response) => {
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  const userId = req.user!.userId;
  const result = await CreditService.getMyWallet(userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Credit wallet retrieved successfully",
    data: result,
  });
});

// ট্রানজ্যাকশন লেজার হিস্ট্রি
const getMyTransactions = catchAsync(async (req: Request, res: Response) => {
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  const userId = req.user!.userId;
  const result = await CreditService.getMyTransactions(userId, req.query);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Credit transactions retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

// ক্রেডিট প্যাকেজ কেনার পেমেন্ট ইন্টেন্ট তৈরি
const createCreditPaymentIntent = catchAsync(async (req: Request, res: Response) => {
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  const userId = req.user!.userId;
  const { packageId } = req.body;
  const result = await CreditService.createCreditPaymentIntent(userId, packageId);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Credit payment intent created successfully",
    data: result,
  });
});

// ক্রেডিট পেমেন্ট কনফার্মেশন
const confirmCreditPurchase = catchAsync(async (req: Request, res: Response) => {
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  const userId = req.user!.userId;
  const { paymentIntentId } = req.body;
  const result = await CreditService.confirmCreditPurchase(userId, paymentIntentId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Credit purchase confirmed and added to wallet",
    data: result,
  });
});

export const CreditController = {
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
};
