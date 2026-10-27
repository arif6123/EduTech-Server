export type BlogVisibility = "PUBLIC" | "PRIVATE";

export interface IBlogFilterQuery {
  searchTerm?: string;
  category?: string;
  visibility?: BlogVisibility;
  isEveryoneTagged?: boolean;
  page?: string | number;
  limit?: string | number;
}

export interface ICreateBlogPayload {
  title: string;
  content: string;
  category: string;
  coverImage?: string;
  tags?: string[];
  isEveryoneTagged?: boolean;
  visibility?: BlogVisibility;
}

export interface IUpdateBlogPayload {
  title?: string;
  content?: string;
  category?: string;
  coverImage?: string;
  tags?: string[];
  visibility?: BlogVisibility;
}

export interface IPinBlogPayload {
  isPinned: boolean;
  pinnedUntil?: string | Date;
}

export interface ICreateCommentPayload {
  content: string;
}
