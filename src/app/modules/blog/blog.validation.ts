import { z } from "zod";

const createBlogSchema = z.object({
  body: z.object({
    title: z.string({ message: "Title is required" }).min(3, "Title must be at least 3 characters"),
    content: z.string({ message: "Content is required" }).min(10, "Content must be at least 10 characters"),
    category: z.string({ message: "Category is required" }),
    coverImage: z.string().optional(),
    tags: z.array(z.string()).optional(),
    isEveryoneTagged: z.boolean().optional(),
    visibility: z.enum(["PUBLIC", "PRIVATE"]).optional(),
  }),
});

const updateBlogSchema = z.object({
  body: z.object({
    title: z.string().min(3).optional(),
    content: z.string().min(10).optional(),
    category: z.string().optional(),
    coverImage: z.string().optional(),
    tags: z.array(z.string()).optional(),
    visibility: z.enum(["PUBLIC", "PRIVATE"]).optional(),
  }),
});

const pinBlogSchema = z.object({
  body: z.object({
    isPinned: z.boolean({ message: "isPinned status is required" }),
    pinnedUntil: z.string().optional(),
  }),
});

const createCommentSchema = z.object({
  body: z.object({
    content: z.string({ message: "Comment content is required" }).min(1, "Comment cannot be empty"),
  }),
});

export const BlogValidation = {
  createBlogSchema,
  updateBlogSchema,
  pinBlogSchema,
  createCommentSchema,
};
