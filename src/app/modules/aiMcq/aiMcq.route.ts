  import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { Role } from "../user/user.interface";
import { AiMcqController } from "./aiMcq.controller";

const router = Router();

router.get("/providers", AiMcqController.getProviderCatalog);

router.post(
  "/generate",
  checkAuth(Role.USER, Role.ADMIN),
  AiMcqController.generateMCQ
);

// Let a set owner or administrator audit the curriculum evidence used by RAG.
router.get(
  "/:setId/sources",
  checkAuth(Role.USER, Role.ADMIN),
  AiMcqController.getMCQCurriculumSources
);

export const AiMcqRoutes = router;
