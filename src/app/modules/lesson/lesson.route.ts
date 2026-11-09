import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { Role } from "../user/user.interface";
import { LessonController } from "./lesson.controller";

const router = Router();

router.post(
  "/create",
  // checkAuth(Role.ADMIN),
  LessonController.createLesson
);

router.get(
  "/section/:sectionId",
  LessonController.getLessonsBySection
);

router.get(
  "/:id/transcript",
  LessonController.getLessonTranscript
);

router.post(
  "/:id/chat",
  LessonController.chatWithLessonAI
);

router.patch(
  "/:id/transcript",
  LessonController.updateLessonTranscript
);

router.patch(
  "/:id",
  LessonController.updateLesson
);

router.delete(
  "/:id",
  LessonController.deleteLesson
);

export const LessonRoutes = router;
