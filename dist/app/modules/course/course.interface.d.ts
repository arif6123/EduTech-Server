export declare enum CourseLevel {
    BEGINNER = "Beginner",
    INTERMEDIATE = "Intermediate",
    ADVANCED = "Advanced"
}
export declare enum CourseCategory {
    ACADEMIC = "Academic",
    TECHNOLOGY = "Technology",
    BUSINESS = "Business",
    ARTS = "Arts",
    LANGUAGE = "Language"
}
export declare enum CourseLanguage {
    ENGLISH = "English",
    BANGLA = "Bangla"
}
export declare enum CourseClassLevel {
    CLASS_11_12 = "Class 11-12",
    VERSITY = "Versity"
}
export interface IInstructor {
    _id?: string;
    name: string;
    photo?: string;
    status?: string;
}
export interface IReview {
    user: string;
    rating: number;
    comment?: string;
    createdAt?: Date;
}
export interface IOverview {
    description: string;
    whatYouWillLearn: string[];
    requirements: string[];
    thisCourseIncludes: string[];
}
export interface ICurriculumSection {
    title: string;
    contents: string[];
}
export interface ICourse {
    _id?: string;
    title: string;
    category: CourseCategory;
    subject: string;
    language: CourseLanguage;
    classLevel: CourseClassLevel;
    studentsEnrolled: number;
    lastUpdate: Date;
    level: CourseLevel;
    duration: number;
    price?: number;
    thumbnail?: string;
    tags?: string[];
    instructor: IInstructor;
    instructors: IInstructor[];
    overview: IOverview;
    curriculum: ICurriculumSection[];
    reviews: IReview[];
    averageRating?: number;
}
export interface CourseFilterQuery {
    minRating?: string;
    language?: string;
    level?: string;
    category?: string;
    minPrice?: string;
    maxPrice?: string;
}
//# sourceMappingURL=course.interface.d.ts.map