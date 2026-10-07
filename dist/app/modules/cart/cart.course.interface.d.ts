export interface ICourseCartItem {
    course: string;
    title: string;
    price: number;
    thumbnail?: string | undefined;
}
export interface ICourseCart {
    user: string;
    items: ICourseCartItem[];
    totalPrice: number;
    createdAt?: Date;
    updatedAt?: Date;
}
//# sourceMappingURL=cart.course.interface.d.ts.map