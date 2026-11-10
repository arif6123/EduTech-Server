  import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { Role } from "../user/user.interface";
import { AiMcqController } from "./aiMcq.controller";

const router = Router();

router.post(
  "/generate",
  checkAuth(Role.USER, Role.ADMIN),
  AiMcqController.generateMCQ
);

export const AiMcqRoutes = router;
