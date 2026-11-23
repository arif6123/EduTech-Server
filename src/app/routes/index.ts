import { Router } from "express";
import { UserRoutes } from "../modules/user/user.route";
import { AuthRoutes } from "../modules/auth/auth.route";
import { CourseRoutes } from "../modules/course/course.route";
import { BookRoutes } from "../modules/book/book.route";
import { CartBookRoutes } from "../modules/cart/book/cart.book.route";
import { CartCourseRoutes } from "../modules/cart/course/cart.course.route";
import { SectionRoutes } from "../modules/section/section.route";
import { LessonRoutes } from "../modules/lesson/lesson.route";
import { PaymentRoutes } from "../modules/payment/payment.route";
import { EnrollmentRoutes } from "../modules/enrollment/enrollment.routes";
import { AdminRoutes } from "../modules/admin/admin.route";
import { ReviewRoutes } from "../modules/review/review.route";
import { BlogRoutes } from "../modules/blog/blog.route";
import { OrderRoutes } from "../modules/order/order.route";
import { AddressRoutes } from "../modules/address/address.route";
import { CreditRoutes } from "../modules/credit/credit.route";
import { AiMcqRoutes } from "../modules/aiMcq/aiMcq.route";
import { ExamAttemptRoutes } from "../modules/examAttempt/examAttempt.route";
import { ScheduledExamRoutes } from "../modules/scheduledExam/scheduledExam.route";
import { UploadRoutes } from "../modules/upload/upload.route";
import { CurriculumRoutes } from "../modules/curriculum/curriculum.route";

export const router = Router();

const moduleRoutes = [
  {
    path: "/curriculum",
    router: CurriculumRoutes,
  },
  {
    path: "/upload",
    router: UploadRoutes,
  },
  {
    path: "/user",
    router: UserRoutes,
  },
  {
    path: "/auth",
    router: AuthRoutes,
  },
  {
    path: "/courses",
    router: CourseRoutes,
  },
  {
    path: "/sections",
    router: SectionRoutes,
  },
  {
    path: "/lessons",
    router: LessonRoutes,
  },
  {
    path: "/book",
    router: BookRoutes,
  },
  {
    path: "/cart",
    router: CartCourseRoutes,
  },
  {
    path: "/cart",
    router: CartBookRoutes,
  },
  {
    path: "/payment",
    router: PaymentRoutes,
  },
  {
    path: "/enrollment",
    router: EnrollmentRoutes,
  },
  {
    path: "/admin",
    router: AdminRoutes,
  },
  {
    path: "/reviews",
    router: ReviewRoutes,
  },
  {
    path: "/blogs",
    router: BlogRoutes,
  },
  {
    path: "/orders",
    router: OrderRoutes,
  },
  {
    path: "/address",
    router: AddressRoutes,
  },
  {
    path: "/credit",
    router: CreditRoutes,
  },
  {
    path: "/ai-mcq",
    router: AiMcqRoutes,
  },
  {
    path: "/exam-attempts",
    router: ExamAttemptRoutes,
  },
  {
    path: "/scheduled-exams",
    router: ScheduledExamRoutes,
  },
];

moduleRoutes.forEach((route) => {
  router.use(route.path, route.router);
});
