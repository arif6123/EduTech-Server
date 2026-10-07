import { IBook } from "./book.interface";
export declare const BookService: {
    createBook: (payload: IBook) => Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        rating: number;
        title: string;
        category: import("@prisma/client").$Enums.BookCategory;
        language: import("@prisma/client").$Enums.CourseLanguage;
        author: string;
        image: string;
        softPrice: number;
        hardPrice: number;
        details: string;
        copyType: import("@prisma/client").$Enums.CopyType;
        publishedDate: Date | null;
        stock: number;
    }>;
    getAllBooks: () => Promise<IBook[]>;
    getSingleBook: (id: string) => Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        rating: number;
        title: string;
        category: import("@prisma/client").$Enums.BookCategory;
        language: import("@prisma/client").$Enums.CourseLanguage;
        author: string;
        image: string;
        softPrice: number;
        hardPrice: number;
        details: string;
        copyType: import("@prisma/client").$Enums.CopyType;
        publishedDate: Date | null;
        stock: number;
    } | null>;
};
//# sourceMappingURL=book.service.d.ts.map