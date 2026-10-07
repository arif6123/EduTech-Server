import { CourseFilterQuery, ICourse } from "./course.interface";
export declare const CourseService: {
    createCourse: (payload: ICourse) => Promise<{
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
    }>;
    getAllCourses: (query: CourseFilterQuery) => Promise<ICourse[]>;
    getSingleCourse: (id: string) => Promise<{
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
    } | null>;
    getFullCourse: (courseId: string) => Promise<{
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
        sections: ({
            lessons: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                title: string;
                order: number;
                sectionId: string;
                videoUrl: string;
                isPreview: boolean;
            }[];
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            courseId: string;
            title: string;
            order: number;
        })[];
    } | null>;
    deleteCourse: (courseId: string) => Promise<true | null>;
};
//# sourceMappingURL=course.service.d.ts.map