export declare const AdminService: {
    getDashboardData: () => Promise<{
        stats: {
            activeCourses: number;
            totalRevenue: number;
            enrolledStudents: number;
            totalBooks: number;
            avgCourseRating: number;
            totalStudents: number;
        };
        charts: {
            enrollmentTrend: {
                year: number;
                month: number;
                enrolled: number;
            }[];
            coursePopularity: {
                name: string;
                value: number;
            }[];
        };
    }>;
};
//# sourceMappingURL=admin.service.d.ts.map