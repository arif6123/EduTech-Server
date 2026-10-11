export interface IReview {
  user: string; // reference to User
  comment: string;
  rating: number; // 1 to 5
  createdAt?: Date;
}

export interface IBook {
  _id?: string;
  title: string;
  author: string; // could also reference User or a string
  image: string;
  softPrice: number;
  hardPrice: number;
  details: string; // description of the book
  copyType: "Hardcopy" | "Softcopy"; // ✅ new field
  category: "Academic" | "Technology" | "Business"; // ✅ new field
  language: "English" | "Bangla"; // ✅ new field
  publishedDate?: Date;
  reviews?: IReview[];
  rating?: number; // average rating
  createdAt?: Date;
  updatedAt?: Date;
}

export interface BookFilterQuery {
  searchTerm?: string;
  category?: string;
  copyType?: string;
  language?: string;
  author?: string;
  minPrice?: string;
  maxPrice?: string;
  minRating?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  page?: string;
  limit?: string;
}

export interface IBookPaginationResult {
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPage: number;
  };
  data: IBook[];
}
