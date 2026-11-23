import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { Role } from "../user/user.interface";
import { CurriculumController } from "./curriculum.controller";

const router = Router();

// Catalog reads are public so the generator can build dependent selectors.
router.get("/classes", CurriculumController.getClasses);
router.get("/classes/:classLevel/subjects", CurriculumController.getSubjects);
router.get(
  "/classes/:classLevel/subjects/:subject/chapters",
  CurriculumController.getChapters
);

// Topic validation calls the embedding provider and therefore requires a user.
router.post(
  "/validate-topic",
  checkAuth(Role.USER, Role.ADMIN),
  CurriculumController.validateTopic
);

export const CurriculumRoutes = router;
