import { Router } from "express";
import { checkAuth } from "../../../middlewares/checkAuth";
import { Role } from "../../user/user.interface";
import { CourseCartController } from "./cart.course.controller";

const router = Router();

// Routes for Course Cart
router.post("/course/add", checkAuth(...Object.values(Role)), CourseCartController.addToCart);
router.get("/course/me", checkAuth(...Object.values(Role)), CourseCartController.getUserCart);
router.delete("/course/remove/:courseId", checkAuth(...Object.values(Role)), CourseCartController.removeFromCart);

export const CartCourseRoutes = router;

