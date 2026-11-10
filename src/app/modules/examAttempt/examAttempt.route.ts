import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { Role } from "../user/user.interface";
import { ExamAttemptController } from "./examAttempt.controller";

const router = Router();

router.get("/history", checkAuth(Role.USER, Role.ADMIN), ExamAttemptController.getCompletedSets);
router.get("/:setId/result", checkAuth(Role.USER, Role.ADMIN), ExamAttemptController.getSavedResult);
router.post("/:setId/submit", checkAuth(Role.USER, Role.ADMIN), ExamAttemptController.submitExam);

export const ExamAttemptRoutes = router;
