import { Router } from "express";
import { checkAuth } from "../../../middlewares/checkAuth";
import { Role } from "../../user/user.interface";
import { BookCartController } from "./cart.book.controller";

const router = Router();

// Routes for Book Cart
router.post("/book/add", checkAuth(...Object.values(Role)), BookCartController.addToCart);
router.get("/book/me", checkAuth(...Object.values(Role)), BookCartController.getUserCart);
router.delete("/book/remove/:bookId", checkAuth(...Object.values(Role)), BookCartController.removeFromCart);
router.patch("/book/update", checkAuth(...Object.values(Role)), BookCartController.updateCart);

export const CartBookRoutes = router;

// Alias export for backward compatibility
export const CartRoutes = CartBookRoutes;

