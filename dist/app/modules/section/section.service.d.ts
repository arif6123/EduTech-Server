import { ISection } from "./section.interface";
export declare const SectionService: {
    createSection: (payload: ISection) => Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        courseId: string;
        title: string;
        order: number;
    }>;
    getSectionsByCourse: (courseId: string) => Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        courseId: string;
        title: string;
        order: number;
    }[]>;
};
//# sourceMappingURL=section.service.d.ts.map