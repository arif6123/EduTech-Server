const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const CATEGORIES = ["Technology", "Academic", "Business", "Arts", "Language"];
const SUBJECTS = [
  "Web Development",
  "Physics",
  "Chemistry",
  "Mathematics",
  "English Grammar",
  "Data Science",
  "UI/UX Design",
  "Machine Learning",
  "Digital Marketing",
  "Economics",
];
const LANGUAGES = ["English", "Bangla"];
const CLASS_LEVELS = ["Class_11_12", "Versity"];
const LEVELS = ["Beginner", "Intermediate", "Advanced"];

function getRandomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function seed10kCourses() {
  console.log("🚀 Generating 10,000 course data in memory...");
  const totalCourses = 10000;
  const courses = [];

  for (let i = 1; i <= totalCourses; i++) {
    const category = getRandomItem(CATEGORIES);
    const subject = getRandomItem(SUBJECTS);
    const level = getRandomItem(LEVELS);
    const price = Math.floor(Math.random() * 90) + 10; // $10 - $100

    courses.push({
      title: `${level} ${subject} Course #${i}`,
      category,
      subject,
      language: getRandomItem(LANGUAGES),
      classLevel: getRandomItem(CLASS_LEVELS),
      studentsEnrolled: Math.floor(Math.random() * 500),
      level,
      duration: Math.floor(Math.random() * 50) + 10, // 10 - 60 hrs
      price,
      thumbnail: `https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60`,
      tags: [subject.toLowerCase(), category.toLowerCase()],
      averageRating: parseFloat((Math.random() * 2 + 3).toFixed(1)), // 3.0 - 5.0
      overview: {
        description: `This is a comprehensive ${subject} course covering all fundamentals to advanced concepts.`,
        whatYouWillLearn: ["Core concepts", "Practical projects", "Best practices"],
        requirements: ["Basic computer literacy"],
        thisCourseIncludes: ["Lifetime access", "Certificate of completion"],
      },
    });
  }

  console.log("⚡ Inserting into database in batches of 2,000...");
  const batchSize = 2000;
  for (let i = 0; i < courses.length; i += batchSize) {
    const chunk = courses.slice(i, i + batchSize);
    await prisma.course.createMany({
      data: chunk,
    });
    console.log(`✅ Inserted ${i + chunk.length} / ${totalCourses} courses...`);
  }

  console.log("🎉 Successfully created 10,000 courses in PostgreSQL!");
}

seed10kCourses()
  .catch((e) => {
    console.error("Error seeding courses:", e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
