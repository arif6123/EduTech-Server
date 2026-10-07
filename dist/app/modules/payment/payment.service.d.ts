export declare const PaymentService: {
    createPaymentIntent: (userId: string) => Promise<string | null>;
    verifyPayment: (intentId: string, userId: string) => Promise<{
        courses: ({
            course: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                title: string;
                category: import("@prisma/client").$Enums.CourseCategory;
                subject: string;
                language: import("@prisma/client").$Enums.CourseLanguage;
                classLevel: import("@prisma/client").$Enums.CourseClassLevel;
                studentsEnrolled: number;
                lastUpdate: Date;
                level: import("@prisma/client").$Enums.CourseLevel;
                duration: number;
                price: number | null;
                thumbnail: string | null;
                tags: string[];
                instructor: import("@prisma/client/runtime/library").JsonValue | null;
                instructors: import("@prisma/client/runtime/library").JsonValue | null;
                overview: import("@prisma/client/runtime/library").JsonValue | null;
                curriculum: import("@prisma/client/runtime/library").JsonValue | null;
                averageRating: number | null;
            };
        } & {
            id: string;
            courseId: string;
            paymentId: string;
        })[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        amount: number;
        currency: string;
        paymentIntentId: string;
        status: import("@prisma/client").$Enums.PaymentStatus;
    }>;
};
//# sourceMappingURL=payment.service.d.ts.map