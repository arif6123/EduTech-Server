export interface ICartItem {
  book: string;           // Reference to Book
  title: string;          // Book title (for quick display)
  price: number;          // Price at the time of adding
  copyType: "Hardcopy" | "Softcopy";
  quantity: number;       // Number of copies
  image: string;          // Thumbnail for cart UI
}

export interface ICart {
  user: string;           // Reference to User
  items: ICartItem[];
  totalPrice: number;     // Calculated field
  createdAt?: Date;
  updatedAt?: Date;
}

