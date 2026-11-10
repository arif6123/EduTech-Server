import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { optionalAuth } from "../../middlewares/optionalAuth";
import { Role } from "../user/user.interface";
import { ScheduledExamController } from "./scheduledExam.controller";

const router = Router();

// এডমিন কর্তৃক নতুন এক্সাম তৈরি
router.post(
  "/",
  checkAuth(Role.ADMIN),
  ScheduledExamController.createScheduledExam
);

// এক্সাম লিস্ট দেখা (স্টুডেন্ট বা গেস্ট কেবল লাইভ/আপকামিং পাবলিশড দেখবে, এডমিন সব দেখতে পাবে)
router.get(
  "/",
  optionalAuth(),
  ScheduledExamController.getAllScheduledExams
);

// সার্বিক গ্লোবাল লিডারবোর্ড (Discover Exams -> Leaderboard ট্যাব)
router.get(
  "/leaderboard/global",
  optionalAuth(),
  ScheduledExamController.getGlobalLeaderboard
);

// এক্সামের বিস্তারিত ও প্রশ্ন দেখা (উত্তর মাস্কিং সুবিধা সহ)
router.get(
  "/:id",
  optionalAuth(),
  ScheduledExamController.getSingleScheduledExam
);

// স্টুডেন্ট কর্তৃক এক্সামে রেজিস্ট্রেশন করা
router.post(
  "/:id/register",
  checkAuth(Role.USER, Role.ADMIN),
  ScheduledExamController.registerForScheduledExam
);

// এক্সামের লিডারবোর্ড দেখা (Public / Optional Auth)
router.get(
  "/:id/leaderboard",
  optionalAuth(),
  ScheduledExamController.getScheduledExamLeaderboard
);

// এডমিন কর্তৃক এক্সাম আপডেট
router.patch(
  "/:id",
  checkAuth(Role.ADMIN),
  ScheduledExamController.updateScheduledExam
);

// এডমিন কর্তৃক এক্সাম ডিলিট
router.delete(
  "/:id",
  checkAuth(Role.ADMIN),
  ScheduledExamController.deleteScheduledExam
);

export const ScheduledExamRoutes = router;
