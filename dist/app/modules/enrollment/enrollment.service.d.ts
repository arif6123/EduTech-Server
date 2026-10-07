export declare const EnrollmentService: {
    getMyEnrollments: (userId: string) => Promise<({
        courses: ({
            course: {
                title: string;
                price: number | null;
                thumbnail: string | null;
                instructor: import("@prisma/client/runtime/library").JsonValue;
                overview: import("@prisma/client/runtime/library").JsonValue;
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
    })[]>;
};
//# sourceMappingURL=enrollment.service.d.ts.map