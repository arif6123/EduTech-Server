import { Router } from "express";
import { BlogController } from "./blog.controller";
import { checkAuth } from "../../middlewares/checkAuth";
import { optionalAuth } from "../../middlewares/optionalAuth";
import { Role } from "../user/user.interface";

const router = Router();

// Public / Guest accessible routes
router.get("/", optionalAuth(), BlogController.getAllBlogs);
router.get("/:id", optionalAuth(), BlogController.getSingleBlog);

// Authenticated user routes (Students & Admins)
router.post("/", checkAuth(Role.USER, Role.ADMIN), BlogController.createBlog);
router.patch("/:id", checkAuth(Role.USER, Role.ADMIN), BlogController.updateBlog);
router.delete("/:id", checkAuth(Role.USER, Role.ADMIN), BlogController.deleteBlog);

// Like & Comment
router.post("/:id/like", checkAuth(Role.USER, Role.ADMIN), BlogController.toggleLike);
router.post("/:id/comment", checkAuth(Role.USER, Role.ADMIN), BlogController.createComment);
router.post("/comment/:id", checkAuth(Role.USER, Role.ADMIN), BlogController.createComment);
router.delete("/comment/:commentId", checkAuth(Role.USER, Role.ADMIN), BlogController.deleteComment);

// Admin-only Pin route
router.patch("/:id/pin", checkAuth(Role.ADMIN), BlogController.pinBlog);

export const BlogRoutes = router;
