export interface ICartItem {
    book: string;
    title: string;
    price: number;
    copyType: "Hardcopy" | "Softcopy";
    quantity: number;
    image: string;
}
export interface ICart {
    user: string;
    items: ICartItem[];
    totalPrice: number;
    createdAt?: Date;
    updatedAt?: Date;
}
//# sourceMappingURL=cart.interface.d.ts.map