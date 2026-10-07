import { ILesson } from "./lesson.interface";
export declare const LessonService: {
    createLesson: (payload: ILesson) => Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        order: number;
        sectionId: string;
        videoUrl: string;
        isPreview: boolean;
    }>;
    getLessonsBySection: (sectionId: string) => Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        order: number;
        sectionId: string;
        videoUrl: string;
        isPreview: boolean;
    }[]>;
};
//# sourceMappingURL=lesson.service.d.ts.map