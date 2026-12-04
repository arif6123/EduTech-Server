const { seedUsers } = require("./seedUsers");
const {
  BookCategory,
  CopyType,
  CourseCategory,
  CourseClassLevel,
  CourseLanguage,
  CourseLevel,
  PaymentStatus,
  PrismaClient,
} = require("@prisma/client");

const prisma = new PrismaClient();

async function clearDatabase() {
  await prisma.paymentCourse.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.courseCartItem.deleteMany();
  await prisma.courseCart.deleteMany();
  await prisma.bookCartItem.deleteMany();
  await prisma.bookCart.deleteMany();
  await prisma.review.deleteMany();
  await prisma.bookReview.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.section.deleteMany();
  await prisma.book.deleteMany();
  await prisma.course.deleteMany();
}

async function main() {
  // Use the configured student for demo records and preserve all accounts.
  const { student } = await seedUsers(prisma);

  await clearDatabase();

  const webCourse = await prisma.course.create({
    data: {
      title: "Full Stack Web Development",
      category: CourseCategory.Technology,
      subject: "Web Development",
      language: CourseLanguage.English,
      classLevel: CourseClassLevel.Versity,
      studentsEnrolled: 42,
      level: CourseLevel.Beginner,
      duration: 60,
      price: 49,
      thumbnail: "https://images.unsplash.com/photo-1498050108023-c5249f4df085",
      tags: ["html", "css", "javascript", "node"],
      instructor: {
        name: "Nusrat Jahan",
        photo: "https://images.unsplash.com/photo-1494790108377-be9c29b29330",
        status: "Senior Web Instructor",
      },
      instructors: [
        { name: "Nusrat Jahan", status: "Senior Web Instructor" },
        { name: "Tanvir Ahmed", status: "Backend Mentor" },
      ],
      overview: {
        description: "Build production-ready web applications with frontend and backend fundamentals.",
        whatYouWillLearn: ["Responsive layouts", "REST APIs", "Authentication", "Deployment basics"],
        requirements: ["Basic computer knowledge", "A laptop with internet"],
        thisCourseIncludes: ["60 hours video", "Downloadable resources", "Certificate"],
      },
      curriculum: [
        {
          title: "Frontend Foundations",
          contents: ["HTML essentials", "CSS layout", "JavaScript basics"],
        },
        {
          title: "Backend Foundations",
          contents: ["Express routing", "Database modeling", "JWT auth"],
        },
      ],
      averageRating: 4.8,
    },
  });

  const physicsCourse = await prisma.course.create({
    data: {
      title: "HSC Physics Masterclass",
      category: CourseCategory.Academic,
      subject: "Physics",
      language: CourseLanguage.Bangla,
      classLevel: CourseClassLevel.Class_11_12,
      studentsEnrolled: 120,
      level: CourseLevel.Intermediate,
      duration: 40,
      price: 29,
      thumbnail: "https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa",
      tags: ["physics", "hsc", "exam"],
      instructor: {
        name: "Dr. Mahmud Hasan",
        status: "Physics Teacher",
      },
      instructors: [{ name: "Dr. Mahmud Hasan", status: "Physics Teacher" }],
      overview: {
        description: "Understand HSC Physics with concept-based lectures and practice lessons.",
        whatYouWillLearn: ["Mechanics", "Waves", "Electricity", "Problem solving"],
        requirements: ["Class 11-12 physics book"],
        thisCourseIncludes: ["40 hours video", "Practice sheets", "Model tests"],
      },
      curriculum: [
        {
          title: "Mechanics",
          contents: ["Vector", "Motion", "Newton laws"],
        },
        {
          title: "Electricity",
          contents: ["Current", "Resistance", "Circuit analysis"],
        },
      ],
      averageRating: 4.6,
    },
  });

  const webIntro = await prisma.section.create({
    data: {
      courseId: webCourse.id,
      title: "Getting Started",
      order: 1,
      lessons: {
        create: [
          {
            title: "Course Roadmap",
            videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
            order: 1,
            isPreview: true,
          },
          {
            title: "Setting Up Your Tools",
            videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
            order: 2,
          },
        ],
      },
    },
  });

  const webBackend = await prisma.section.create({
    data: {
      courseId: webCourse.id,
      title: "Backend API",
      order: 2,
      lessons: {
        create: [
          {
            title: "Express Server Basics",
            videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
            order: 1,
          },
        ],
      },
    },
  });

  const physicsIntro = await prisma.section.create({
    data: {
      courseId: physicsCourse.id,
      title: "Mechanics Basics",
      order: 1,
      lessons: {
        create: [
          {
            title: "Vector and Scalar",
            videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
            order: 1,
            isPreview: true,
          },
        ],
      },
    },
  });

  const jsBook = await prisma.book.create({
    data: {
      title: "JavaScript for Beginners",
      author: "Rafi Chowdhury",
      image: "https://images.unsplash.com/photo-1532012197267-da84d127e765",
      softPrice: 9,
      hardPrice: 18,
      details: "A beginner-friendly JavaScript guide with practical examples.",
      copyType: CopyType.Softcopy,
      category: BookCategory.Technology,
      language: CourseLanguage.English,
      publishedDate: new Date("2025-01-15"),
      stock: 50,
      rating: 4.7,
    },
  });

  const physicsBook = await prisma.book.create({
    data: {
      title: "HSC Physics Practice Book",
      author: "Mahmud Hasan",
      image: "https://images.unsplash.com/photo-1512820790803-83ca734da794",
      softPrice: 7,
      hardPrice: 15,
      details: "Practice problems for HSC Physics preparation.",
      copyType: CopyType.Hardcopy,
      category: BookCategory.Academic,
      language: CourseLanguage.Bangla,
      publishedDate: new Date("2024-09-01"),
      stock: 100,
      rating: 4.5,
    },
  });

  await prisma.review.create({
    data: {
      userId: student.id,
      courseId: webCourse.id,
      rating: 5,
      message: "Clear lessons and a useful roadmap for beginners.",
    },
  });

  await prisma.bookReview.create({
    data: {
      userId: student.id,
      bookId: jsBook.id,
      rating: 5,
      comment: "Simple language and practical examples.",
    },
  });

  await prisma.bookCart.create({
    data: {
      userId: student.id,
      totalPrice: jsBook.softPrice * 2 + physicsBook.hardPrice,
      items: {
        create: [
          {
            bookId: jsBook.id,
            title: jsBook.title,
            price: jsBook.softPrice,
            copyType: CopyType.Softcopy,
            quantity: 2,
            image: jsBook.image,
          },
          {
            bookId: physicsBook.id,
            title: physicsBook.title,
            price: physicsBook.hardPrice,
            copyType: CopyType.Hardcopy,
            quantity: 1,
            image: physicsBook.image,
          },
        ],
      },
    },
  });

  await prisma.courseCart.create({
    data: {
      userId: student.id,
      totalPrice: physicsCourse.price || 0,
      items: {
        create: [
          {
            courseId: physicsCourse.id,
            title: physicsCourse.title,
            price: physicsCourse.price || 0,
            thumbnail: physicsCourse.thumbnail,
          },
        ],
      },
    },
  });

  await prisma.payment.create({
    data: {
      userId: student.id,
      amount: webCourse.price || 0,
      currency: "usd",
      paymentIntentId: "pi_seed_web_course_001",
      status: PaymentStatus.completed,
      courses: {
        create: [{ courseId: webCourse.id }],
      },
    },
  });

  console.log("Seed completed.");
  console.table([
    { model: "User", count: await prisma.user.count() },
    { model: "AuthProvider", count: await prisma.authProvider.count() },
    { model: "Course", count: await prisma.course.count() },
    { model: "Section", count: await prisma.section.count() },
    { model: "Lesson", count: await prisma.lesson.count() },
    { model: "Book", count: await prisma.book.count() },
    { model: "Review", count: await prisma.review.count() },
    { model: "BookReview", count: await prisma.bookReview.count() },
    { model: "BookCart", count: await prisma.bookCart.count() },
    { model: "BookCartItem", count: await prisma.bookCartItem.count() },
    { model: "CourseCart", count: await prisma.courseCart.count() },
    { model: "CourseCartItem", count: await prisma.courseCartItem.count() },
    { model: "Payment", count: await prisma.payment.count() },
    { model: "PaymentCourse", count: await prisma.paymentCourse.count() },
  ]);

  console.log("Created sections:", webIntro.title, webBackend.title, physicsIntro.title);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
