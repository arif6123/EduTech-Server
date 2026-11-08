import { CreditPurchaseStatus, CreditTransactionType } from "@prisma/client";

// ক্রেডিট প্যাকেজ তৈরির জন্য পেলোড ইন্টারফেস
export interface ICreateCreditPackagePayload {
  name: string;
  credits: number;
  price: number;
  isActive?: boolean | undefined;
}

export type IUpdateCreditPackagePayload = Partial<ICreateCreditPackagePayload>;

export interface ITogglePackageStatusPayload {
  isActive?: boolean | undefined;
}

// অ্যাডমিন পারচেজ হিস্ট্রি ফিল্টারিং কোয়েরি
export interface ICreditPurchaseFilterQuery {
  status?: CreditPurchaseStatus | undefined;
  searchTerm?: string | undefined;
  page?: string | number | undefined;
  limit?: string | number | undefined;
}

// ট্রানজ্যাকশন লেজার ফিল্টারিং কোয়েরি
export interface ICreditTransactionFilterQuery {
  type?: CreditTransactionType | "ALL" | undefined;
  page?: string | number | undefined;
  limit?: string | number | undefined;
}

// ক্রেডিট প্যাকেজ কেনার জন্য পেমেন্ট ইন্টেন্ট পেলোড
export interface ICreateCreditPaymentIntentPayload {
  packageId: string;
}

// পেমেন্ট কনফার্মেশন পেলোড
export interface IConfirmCreditPurchasePayload {
  paymentIntentId: string;
}

// ডেইলি রিওয়ার্ড রেসপন্স অবজেক্ট
export interface IDailyRewardInfo {
  awarded: boolean;
  credits: number;
  title?: string | undefined;
  message: string;
}
