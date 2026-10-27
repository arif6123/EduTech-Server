import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { BlogService } from "./blog.service";
import { getAuthUser } from "../../utils/getAuthUser";

const createBlog = catchAsync(async (req: Request, res: Response) => {
  const user = getAuthUser(req);
  const result = await BlogService.createBlog(user.userId, user.role, req.body);

  res.status(httpStatus.CREATED).json({
    success: true,
    message: "Blog created successfully",
    data: result,
  });
});

const getAllBlogs = catchAsync(async (req: Request, res: Response) => {
  const currentUserId = req.user?.userId;
  const result = await BlogService.getAllBlogs(req.query, currentUserId);

  res.status(httpStatus.OK).json({
    success: true,
    message: "Blogs retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getSingleBlog = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const currentUserId = req.user?.userId;
  const result = await BlogService.getSingleBlog(id, currentUserId);

  res.status(httpStatus.OK).json({
    success: true,
    message: "Blog retrieved successfully",
    data: result,
  });
});

const updateBlog = catchAsync(async (req: Request, res: Response) => {
  const user = getAuthUser(req);
  const id = req.params.id as string;
  const result = await BlogService.updateBlog(id, user.userId, user.role, req.body);

  res.status(httpStatus.OK).json({
    success: true,
    message: "Blog updated successfully",
    data: result,
  });
});

const deleteBlog = catchAsync(async (req: Request, res: Response) => {
  const user = getAuthUser(req);
  const id = req.params.id as string;
  await BlogService.deleteBlog(id, user.userId, user.role);

  res.status(httpStatus.OK).json({
    success: true,
    message: "Blog deleted successfully",
  });
});

const toggleLike = catchAsync(async (req: Request, res: Response) => {
  const user = getAuthUser(req);
  const id = req.params.id as string;
  const result = await BlogService.toggleLike(id, user.userId);

  res.status(httpStatus.OK).json({
    success: true,
    message: result.isLiked ? "Blog liked" : "Blog unliked",
    data: result,
  });
});

const createComment = catchAsync(async (req: Request, res: Response) => {
  const user = getAuthUser(req);
  const id = req.params.id as string;
  const result = await BlogService.createComment(id, user.userId, req.body.content);

  res.status(httpStatus.CREATED).json({
    success: true,
    message: "Comment added successfully",
    data: result,
  });
});

const deleteComment = catchAsync(async (req: Request, res: Response) => {
  const user = getAuthUser(req);
  const commentId = req.params.commentId as string;
  await BlogService.deleteComment(commentId, user.userId, user.role);

  res.status(httpStatus.OK).json({
    success: true,
    message: "Comment deleted successfully",
  });
});

const pinBlog = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const result = await BlogService.pinBlog(id, req.body);

  res.status(httpStatus.OK).json({
    success: true,
    message: "Blog pin status updated successfully",
    data: result,
  });
});

export const BlogController = {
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
