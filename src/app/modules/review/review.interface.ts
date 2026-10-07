// review.interface.ts
export interface IReview {
  _id?: string;
  course: string;
  user: string;
  rating: number; // 1-5
  comment: string;
  createdAt?: Date;
  updatedAt?: Date;
}
