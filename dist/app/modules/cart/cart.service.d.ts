interface AddToCartPayload {
    userId: string;
    bookId: string;
    quantity: number;
    copyType: "Hardcopy" | "Softcopy";
}
export declare const CartService: {
    addToCart: (payload: AddToCartPayload) => Promise<{
        items: ({
            book: {
                title: string;
                category: import("@prisma/client").$Enums.BookCategory;
                language: import("@prisma/client").$Enums.CourseLanguage;
                image: string;
                softPrice: number;
                hardPrice: number;
                copyType: import("@prisma/client").$Enums.CopyType;
            };
        } & {
            id: string;
            bookId: string;
            title: string;
            price: number;
            image: string;
            copyType: import("@prisma/client").$Enums.CopyType;
            cartId: string;
            quantity: number;
        })[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        totalPrice: number;
    }>;
    getUserCart: (userId: string) => Promise<({
        items: ({
            book: {
                title: string;
                category: import("@prisma/client").$Enums.BookCategory;
                language: import("@prisma/client").$Enums.CourseLanguage;
                image: string;
                softPrice: number;
                hardPrice: number;
                copyType: import("@prisma/client").$Enums.CopyType;
            };
        } & {
            id: string;
            bookId: string;
            title: string;
            price: number;
            image: string;
            copyType: import("@prisma/client").$Enums.CopyType;
            cartId: string;
            quantity: number;
        })[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        totalPrice: number;
    }) | null>;
    removeFromCart: (userId: string, bookId: string) => Promise<({
        items: ({
            book: {
                title: string;
                category: import("@prisma/client").$Enums.BookCategory;
                language: import("@prisma/client").$Enums.CourseLanguage;
                image: string;
                softPrice: number;
                hardPrice: number;
                copyType: import("@prisma/client").$Enums.CopyType;
            };
        } & {
            id: string;
            bookId: string;
            title: string;
            price: number;
            image: string;
            copyType: import("@prisma/client").$Enums.CopyType;
            cartId: string;
            quantity: number;
        })[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        totalPrice: number;
    }) | null>;
    updateCart: (userId: string, bookId: string, quantity: number) => Promise<({
        items: ({
            book: {
                title: string;
                category: import("@prisma/client").$Enums.BookCategory;
                language: import("@prisma/client").$Enums.CourseLanguage;
                image: string;
                softPrice: number;
                hardPrice: number;
                copyType: import("@prisma/client").$Enums.CopyType;
            };
        } & {
            id: string;
            bookId: string;
            title: string;
            price: number;
            image: string;
            copyType: import("@prisma/client").$Enums.CopyType;
            cartId: string;
            quantity: number;
        })[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        totalPrice: number;
    }) | null>;
};
export {};
//# sourceMappingURL=cart.service.d.ts.map