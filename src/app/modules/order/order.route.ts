import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { Role } from "../user/user.interface";
import { OrderController } from "./order.controller";

const router = Router();

// Customer endpoints
router.post(
  "/checkout",
  checkAuth(...Object.values(Role)),
  OrderController.checkout
);

router.get(
  "/my-orders",
  checkAuth(...Object.values(Role)),
  OrderController.getMyOrders
);

router.get(
  "/:id",
  checkAuth(...Object.values(Role)),
  OrderController.getSingleOrder
);

// Admin endpoints
router.get(
  "/admin/all",
  checkAuth(Role.ADMIN),
  OrderController.getAllOrdersAdmin
);

router.patch(
  "/admin/:id/status",
  checkAuth(Role.ADMIN),
  OrderController.updateDeliveryStatus
);

export const OrderRoutes = router;

