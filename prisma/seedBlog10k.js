/* eslint-disable @typescript-eslint/no-var-requires */
const { PrismaClient } = require("@prisma/client");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

const CATEGORIES = [
  "Web Development",
  "Data Science",
  "Academic Physics",
  "Chemistry Tips",
  "Higher Mathematics",
  "Career Guidance",
  "Exam Preparation",
  "AI & Machine Learning",
];

const TOPICS = [
  "Mastering React & Next.js Performance Optimization",
  "HSC Physics Vector & Mechanics Complete Guide",
  "Understanding Organic Chemistry Reactions Easily",
  "Calculus Tricks for Board & Admission Exams",
  "How to Build a Scalable Backend with Node.js & Prisma",
  "Top 10 Study Habits of High-Scoring Students",
  "Docker & Containerization Explained for Beginners",
  "TypeScript Best Practices for Large-Scale Applications",
  "Time Management Strategies During Final Exams",
  "Introduction to Data Structures and Algorithms",
];

const COVER_IMAGES = [
  "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60",
  "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&auto=format&fit=crop&q=60",
  "https://images.unsplash.com/photo-1532012197267-da84d127e765?w=800&auto=format&fit=crop&q=60",
  "https://images.unsplash.com/photo-1509228468518-180dd4864904?w=800&auto=format&fit=crop&q=60",
  "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&auto=format&fit=crop&q=60",
];

const SAMPLE_COMMENTS = [
  "অনেক সুন্দর ও গোছানো একটি লেখা! ধন্যবাদ শেয়ার করার জন্য।",
  "This article cleared all my confusion on this topic. Great job!",
  "খুবই কাজের টিপস, পরীক্ষার প্রস্তুতির জন্য অনেক উপকার হলো।",
  "Can you please write a part 2 on this subject with more examples?",
  "Well explained! Bookmarked this post for future revision.",
  "চমৎকার বিশ্লেষণ! বিশেষ করে উদাহরণগুলো দারুণ ছিল।",
];

function getRandomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// লেখক ও লাইক/কমেন্টের জন্য ডামি ইউজার নিশ্চিত করা
async function ensureUsers() {
  const existingUsers = await prisma.user.findMany({ select: { id: true } });
  if (existingUsers.length >= 5) {
    return existingUsers.map((u) => u.id);
  }

  console.log("👤 Creating sample users for blog authors, likes & comments...");
  const hashedPassword = await bcrypt.hash("student12345", 10);
  const sampleUsers = [
    { name: "Tanvir Ahmed", email: "tanvir.blog@edutech.com" },
    { name: "Nusrat Jahan", email: "nusrat.blog@edutech.com" },
    { name: "Dr. Mahmud Hasan", email: "mahmud.blog@edutech.com" },
    { name: "Rafi Chowdhury", email: "rafi.blog@edutech.com" },
    { name: "Sarah Khan", email: "sarah.blog@edutech.com" },
  ];

  for (const u of sampleUsers) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        name: u.name,
        email: u.email,
        password: hashedPassword,
        role: "USER",
        isVerified: true,
      },
    });
  }

  const allUsers = await prisma.user.findMany({ select: { id: true } });
  return allUsers.map((u) => u.id);
}

// ১০,০০০ ব্লগ, লাইক এবং কমেন্ট ব্যাচ আকারে তৈরি করা
async function seed10kBlogs() {
  const userIds = await ensureUsers();
  const totalBlogs = 10000;
  const batchSize = 2000;

  console.log("🚀 Generating 10,000 blogs with likes and comments in memory...");

  const blogs = [];
  const likes = [];
  const comments = [];

  for (let i = 1; i <= totalBlogs; i++) {
    const blogId = crypto.randomUUID();
    const category = getRandomItem(CATEGORIES);
    const topic = getRandomItem(TOPICS);
    const authorId = getRandomItem(userIds);
    const isPinned = i <= 3; // প্রথম ৩টি ব্লগ পিন করা থাকবে

    blogs.push({
      id: blogId,
      title: `${topic} — Part #${i}`,
      content: `This is an in-depth educational guide on ${topic} under the ${category} category. It covers key theoretical foundations, practical examples, step-by-step problem solving, and exam revision strategies tailored for students and learners.`,
      coverImage: getRandomItem(COVER_IMAGES),
      category,
      tags: [
        category.toLowerCase().replace(/\s+/g, "-"),
        "edutech",
        "learning",
      ],
      isEveryoneTagged: i % 50 === 0,
      visibility: "PUBLIC",
      isPinned,
      pinnedUntil: isPinned
        ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        : null,
      viewsCount: Math.floor(Math.random() * 5000) + 20,
      authorId,
    });

    // প্রতিটি ব্লগে ২টি করে ইউনিক লাইক যুক্ত করা
    const liker1 = userIds[i % userIds.length];
    const liker2 = userIds[(i + 1) % userIds.length];

    likes.push({
      id: crypto.randomUUID(),
      blogId,
      userId: liker1,
    });

    if (liker1 !== liker2) {
      likes.push({
        id: crypto.randomUUID(),
        blogId,
        userId: liker2,
      });
    }

    // প্রতিটি ব্লগে ২টি করে কমেন্ট যুক্ত করা
    comments.push(
      {
        id: crypto.randomUUID(),
        blogId,
        userId: liker1,
        content: getRandomItem(SAMPLE_COMMENTS),
      },
      {
        id: crypto.randomUUID(),
        blogId,
        userId: liker2,
        content: getRandomItem(SAMPLE_COMMENTS),
      }
    );
  }

  // ১. ব্লগ ইনসার্ট করা
  console.log("⚡ Inserting 10,000 blogs in batches of 2,000...");
  for (let i = 0; i < blogs.length; i += batchSize) {
    const chunk = blogs.slice(i, i + batchSize);
    await prisma.blog.createMany({ data: chunk });
    console.log(`✅ Inserted ${i + chunk.length} / ${totalBlogs} blogs...`);
  }

  // ২. লাইক ইনসার্ট করা
  console.log(`⚡ Inserting ${likes.length} blog likes in batches...`);
  for (let i = 0; i < likes.length; i += batchSize * 2) {
    const chunk = likes.slice(i, i + batchSize * 2);
    await prisma.blogLike.createMany({ data: chunk, skipDuplicates: true });
  }
  console.log("✅ All blog likes inserted!");

  // ৩. কমেন্ট ইনসার্ট করা
  console.log(`⚡ Inserting ${comments.length} blog comments in batches...`);
  for (let i = 0; i < comments.length; i += batchSize * 2) {
    const chunk = comments.slice(i, i + batchSize * 2);
    await prisma.blogComment.createMany({ data: chunk });
  }
  console.log("✅ All blog comments inserted!");

  console.log(
    "🎉 Successfully created 10,000 Blogs with Likes and Comments in PostgreSQL!"
  );
}

seed10kBlogs()
  .catch((e) => {
    console.error("Error seeding blogs:", e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
  });
