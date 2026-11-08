import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { Role } from "../user/user.interface";
import { CreditController } from "./credit.controller";

const router = Router();

// ১. স্টুডেন্টদের জন্য শুধুমাত্র সক্রিয় (LIVE ON STORE) প্যাকেজ
router.get("/packages", CreditController.getAllCreditPackages);

// ২. অ্যাডমিনের জন্য সব প্যাকেজের লিস্ট (LIVE + DRAFT)
router.get(
  "/admin/packages",
  checkAuth(Role.ADMIN),
  CreditController.getAllCreditPackagesAdmin
);

// ৩. অ্যাডমিন কর্তৃক নতুন প্যাকেজ তৈরি
router.post(
  "/packages/create",
  checkAuth(Role.ADMIN),
  CreditController.createCreditPackage
);

// ৪. লাইভ/ড্রাফট স্ট্যাটাস টগল সুইচ API (সর্বোচ্চ ৪টি লাইভ রাখার চেক সহ)
router.patch(
  "/packages/:id/status",
  checkAuth(Role.ADMIN),
  CreditController.togglePackageStatus
);

// ৫. প্যাকেজ এডিট/আপডেট
router.patch(
  "/packages/:id",
  checkAuth(Role.ADMIN),
  CreditController.updateCreditPackage
);

// ৬. প্যাকেজ ডিলিট (পারচেজ রেকর্ড না থাকলে ডিলিট হবে)
router.delete(
  "/packages/:id",
  checkAuth(Role.ADMIN),
  CreditController.deleteCreditPackage
);

// ৭. অ্যাডমিনের জন্য সব ক্রেডিট পারচেজ অর্ডার (Purchase Orders ট্যাব)
router.get(
  "/admin/purchases",
  checkAuth(Role.ADMIN),
  CreditController.getAllCreditPurchasesAdmin
);

// ৮. স্টুডেন্টের নিজের ক্রেডিট পারচেজ হিস্ট্রি
router.get(
  "/my-purchases",
  checkAuth(Role.USER, Role.ADMIN),
  CreditController.getMyCreditPurchases
);

// ৯. স্টুডেন্টের ওয়ালেট ব্যালেন্স ও অটো-ডেইলি ২ ক্রেডিট বোনাস ফেচ
router.get(
  "/my-wallet",
  checkAuth(Role.USER, Role.ADMIN),
  CreditController.getMyWallet
);

// ১০. ট্রানজ্যাকশন লেজার হিস্ট্রি (ফিল্টার ও পেজিনেশন সহ)
router.get(
  "/transactions",
  checkAuth(Role.USER, Role.ADMIN),
  CreditController.getMyTransactions
);

// ১১. ক্রেডিট প্যাকেজ কেনার স্ট্রাইপ পেমেন্ট ইন্টেন্ট তৈরি
router.post(
  "/purchase/create-intent",
  checkAuth(Role.USER, Role.ADMIN),
  CreditController.createCreditPaymentIntent
);

// ১২. ক্রেডিট পেমেন্ট কনফার্মেশন ও ওয়ালেটে ক্রেডিট যোগ
router.post(
  "/purchase/confirm",
  checkAuth(Role.USER, Role.ADMIN),
  CreditController.confirmCreditPurchase
);

export const CreditRoutes = router;
