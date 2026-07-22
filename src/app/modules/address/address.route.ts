import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { Role } from "../user/user.interface";
import { AddressController } from "./address.controller";

const router = Router();

// Routes for authenticated user address management
router.post(
  "/create",
  checkAuth(...Object.values(Role)),
  AddressController.createAddress
);

router.get(
  "/my-addresses",
  checkAuth(...Object.values(Role)),
  AddressController.getMyAddresses
);

router.patch(
  "/:id",
  checkAuth(...Object.values(Role)),
  AddressController.updateAddress
);

router.patch(
  "/:id/default",
  checkAuth(...Object.values(Role)),
  AddressController.setDefaultAddress
);

router.delete(
  "/:id",
  checkAuth(...Object.values(Role)),
  AddressController.deleteAddress
);

export const AddressRoutes = router;

