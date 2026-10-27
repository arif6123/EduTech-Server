/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "../../config/prisma";
import AppError from "../../errorHelpers/AppError";
import httpStatus from "http-status-codes";
import {
  IBlogFilterQuery,
  ICreateBlogPayload,
  IPinBlogPayload,
  IUpdateBlogPayload,
} from "./blog.interface";

const createBlog = async (
  userId: string,
  userRole: string,
  payload: ICreateBlogPayload
) => {
  if (payload.isEveryoneTagged && userRole !== "ADMIN") {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "Only ADMIN is allowed to tag #everyone"
    );
  }

  const blog = await prisma.blog.create({
    data: {
      ...payload,
      authorId: userId,
    },
    include: {
      author: {
        select: { id: true, name: true, picture: true, email: true },
      },
    },
  });

  return blog;
};

// পেজিনেশন ও পিনড ব্লগ অর্ডারিংসহ সব ব্লগ ফেচ করা
const getAllBlogs = async (query: IBlogFilterQuery, currentUserId?: string) => {
  const where: any = {};

  if (!currentUserId) {
    where.visibility = "PUBLIC";
  } else if (query.visibility) {
    where.visibility = query.visibility;
  }

  if (query.category) {
    where.category = query.category;
  }

  if (query.searchTerm) {
    where.OR = [
      { title: { contains: query.searchTerm, mode: "insensitive" } },
      { content: { contains: query.searchTerm, mode: "insensitive" } },
    ];
  }

  const now = new Date();

  // মেয়াদ শেষ হওয়া পিনড ব্লগগুলো আনপিন করে দেওয়া যাতে DB লেভেলে সঠিক সর্টিং হয়
  await prisma.blog.updateMany({
    where: {
      isPinned: true,
      pinnedUntil: { lt: now },
    },
    data: {
      isPinned: false,
      pinnedUntil: null,
    },
  });

  // ডিফল্ট পেজিনেশন: প্রতি পেজে ১২টি ব্লগ (সর্বোচ্চ ১০০)
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 12, 1), 100);
  const skip = (page - 1) * limit;

  const [blogs, total] = await Promise.all([
    prisma.blog.findMany({
      where,
      skip,
      take: limit,
      include: {
        author: {
          select: { id: true, name: true, picture: true },
        },
        _count: {
          select: { likes: true, comments: true },
        },
        likes: currentUserId
          ? {
              where: { userId: currentUserId },
              select: { id: true },
            }
          : false,
      },
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
    }),
    prisma.blog.count({ where }),
  ]);

  const formattedBlogs = blogs.map((blog) => ({
    ...blog,
    isLikedByMe: Array.isArray(blog.likes) ? blog.likes.length > 0 : false,
    likes: undefined,
  }));

  return {
    meta: {
      page,
      limit,
      total,
      totalPage: Math.ceil(total / limit),
    },
    data: formattedBlogs,
  };
};

const getSingleBlog = async (id: string, currentUserId?: string) => {
  const blog = await prisma.blog.findUnique({
    where: { id },
    include: {
      author: {
        select: { id: true, name: true, picture: true, email: true },
      },
      comments: {
        include: {
          user: { select: { id: true, name: true, picture: true } },
        },
        orderBy: { createdAt: "desc" },
      },
      _count: { select: { likes: true, comments: true } },
      likes: currentUserId
        ? { where: { userId: currentUserId }, select: { id: true } }
        : false,
    },
  });

  if (!blog) {
    throw new AppError(httpStatus.NOT_FOUND, "Blog not found");
  }

  if (blog.visibility === "PRIVATE" && !currentUserId) {
    throw new AppError(
      httpStatus.UNAUTHORIZED,
      "Please login to read this private blog"
    );
  }

  await prisma.blog.update({
    where: { id },
    data: { viewsCount: { increment: 1 } },
  });

  return {
    ...blog,
    viewsCount: blog.viewsCount + 1,
    isLikedByMe: Array.isArray(blog.likes) ? blog.likes.length > 0 : false,
    likes: undefined,
  };
};

const updateBlog = async (
  blogId: string,
  userId: string,
  userRole: string,
  payload: IUpdateBlogPayload
) => {
  const blog = await prisma.blog.findUnique({ where: { id: blogId } });
  if (!blog) throw new AppError(httpStatus.NOT_FOUND, "Blog not found");

  if (blog.authorId !== userId && userRole !== "ADMIN") {
    throw new AppError(httpStatus.FORBIDDEN, "You cannot edit this blog");
  }

  return prisma.blog.update({
    where: { id: blogId },
    data: payload,
  });
};

const deleteBlog = async (
  blogId: string,
  userId: string,
  userRole: string
) => {
  const blog = await prisma.blog.findUnique({ where: { id: blogId } });
  if (!blog) throw new AppError(httpStatus.NOT_FOUND, "Blog not found");

  if (blog.authorId !== userId && userRole !== "ADMIN") {
    throw new AppError(httpStatus.FORBIDDEN, "You cannot delete this blog");
  }

  return prisma.blog.delete({ where: { id: blogId } });
};

const toggleLike = async (blogId: string, userId: string) => {
  const blog = await prisma.blog.findUnique({ where: { id: blogId } });
  if (!blog) throw new AppError(httpStatus.NOT_FOUND, "Blog not found");

  const existingLike = await prisma.blogLike.findUnique({
    where: { userId_blogId: { userId, blogId } },
  });

  if (existingLike) {
    await prisma.blogLike.delete({ where: { id: existingLike.id } });
    const count = await prisma.blogLike.count({ where: { blogId } });
    return { isLiked: false, totalLikes: count };
  } else {
    await prisma.blogLike.create({ data: { blogId, userId } });
    const count = await prisma.blogLike.count({ where: { blogId } });
    return { isLiked: true, totalLikes: count };
  }
};

const createComment = async (
  blogId: string,
  userId: string,
  content: string
) => {
  const blog = await prisma.blog.findUnique({ where: { id: blogId } });
  if (!blog) throw new AppError(httpStatus.NOT_FOUND, "Blog not found");

  return prisma.blogComment.create({
    data: { blogId, userId, content },
    include: {
      user: { select: { id: true, name: true, picture: true } },
    },
  });
};

const deleteComment = async (
  commentId: string,
  userId: string,
  userRole: string
) => {
  const comment = await prisma.blogComment.findUnique({
    where: { id: commentId },
    include: { blog: true },
  });

  if (!comment) throw new AppError(httpStatus.NOT_FOUND, "Comment not found");

  if (
    comment.userId !== userId &&
    comment.blog.authorId !== userId &&
    userRole !== "ADMIN"
  ) {
    throw new AppError(httpStatus.FORBIDDEN, "You cannot delete this comment");
  }

  return prisma.blogComment.delete({ where: { id: commentId } });
};

const pinBlog = async (blogId: string, payload?: IPinBlogPayload) => {
  const blog = await prisma.blog.findUnique({ where: { id: blogId } });
  if (!blog) throw new AppError(httpStatus.NOT_FOUND, "Blog not found");

  // If isPinned is explicitly passed (true/false), use it; otherwise auto-toggle current status
  const nextPinned =
    payload && typeof payload.isPinned !== "undefined"
      ? payload.isPinned
      : !blog.isPinned;

  return prisma.blog.update({
    where: { id: blogId },
    data: {
      isPinned: nextPinned,
      pinnedUntil:
        nextPinned && payload?.pinnedUntil ? new Date(payload.pinnedUntil) : null,
    },
  });
};

export const BlogService = {
  createBlog,
  getAllBlogs,
  getSingleBlog,
  updateBlog,
  deleteBlog,
  toggleLike,
  createComment,
  deleteComment,
  pinBlog,
};
