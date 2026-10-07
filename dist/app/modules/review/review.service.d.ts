export declare const ReviewService: {
    createReview: (userId: string, courseId: string, rating: number, message: string) => Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        rating: number;
        message: string;
        courseId: string;
    }>;
    deleteReview: (reviewId: string, userId: string, role: string) => Promise<void>;
    updateReview: (reviewId: string, userId: string, rating: number, message: string) => Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        rating: number;
        message: string;
        courseId: string;
    }>;
    getCourseReviews: (courseId: string) => Promise<({
        user: {
            name: string;
            email: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        rating: number;
        message: string;
        courseId: string;
    })[]>;
    getMyReview: (userId: string, courseId: string) => Promise<({
        user: {
            name: string;
            email: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        rating: number;
        message: string;
        courseId: string;
    }) | null>;
};
//# sourceMappingURL=review.service.d.ts.map