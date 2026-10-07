export interface IPayment {
    user: string;
    courses: string[];
    amount: number;
    currency: string;
    paymentIntentId: string;
    status: "pending" | "completed" | "failed";
    createdAt?: Date;
}
//# sourceMappingURL=payment.interface.d.ts.map