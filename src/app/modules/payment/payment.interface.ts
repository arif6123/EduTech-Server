// payment.interface.ts
export interface IPayment {
  user: string;
  courses: string[];
  amount: number;
  currency: string;
  paymentIntentId: string;
  status: "pending" | "completed" | "failed";
  createdAt?: Date;
}

// Payload interface for initiating Stripe checkout intent
export interface ICreatePaymentIntentPayload {
  type?: "course" | "book";
  paymentMethod?: "ONLINE" | "HYBRID";
}
