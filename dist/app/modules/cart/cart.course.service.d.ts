export declare const CourseCartService: {
    addToCart: ({ userId, courseId, }: {
        userId: string;
        courseId: string;
    }) => Promise<{
        items: ({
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
            title: string;
            price: number;
            thumbnail: string | null;
            cartId: string;
        })[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        totalPrice: number;
    }>;
    getUserCart: (userId: string) => Promise<{
        items: ({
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
            title: string;
            price: number;
            thumbnail: string | null;
            cartId: string;
        })[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        totalPrice: number;
    }>;
    removeFromCart: (userId: string, courseId: string) => Promise<{
        items: ({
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
            title: string;
            price: number;
            thumbnail: string | null;
            cartId: string;
        })[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        totalPrice: number;
    }>;
};
//# sourceMappingURL=cart.course.service.d.ts.map