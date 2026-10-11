const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const CATEGORIES = ["Academic", "Technology", "Business"];
const COPY_TYPES = ["Hardcopy", "Softcopy"];
const LANGUAGES = ["English", "Bangla"];

const AUTHORS = [
  "Dr. Mahmud Hasan",
  "Nusrat Jahan",
  "Tanvir Ahmed",
  "Robert C. Martin",
  "Alex Xu",
  "Marijn Haverbeke",
  "Martin Fowler",
  "Prof. A. K. Azad",
  "Dr. Shamim Reza",
  "Ayesha Siddiqua",
];

const TOPICS = [
  "Full Stack Development",
  "Physics Fundamentals",
  "Organic Chemistry",
  "Calculus & Linear Algebra",
  "Modern System Design",
  "Data Structures & Algorithms",
  "Financial Accounting",
  "Business Management",
  "Digital Marketing Mastery",
  "Machine Learning Basics",
];

const BOOK_IMAGES = [
  "https://images.unsplash.com/photo-1532012197267-da84d127e765?w=800&auto=format&fit=crop&q=60",
  "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800&auto=format&fit=crop&q=60",
  "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&auto=format&fit=crop&q=60",
  "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800&auto=format&fit=crop&q=60",
  "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=800&auto=format&fit=crop&q=60",
];

function getRandomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function seed10kBooks() {
  console.log("🚀 Generating 10,000 book data in memory...");
  const totalBooks = 10000;
  const books = [];

  for (let i = 1; i <= totalBooks; i++) {
    const topic = getRandomItem(TOPICS);
    const category = getRandomItem(CATEGORIES);
    const author = getRandomItem(AUTHORS);
    const softPrice = Math.floor(Math.random() * 20) + 8; // $8 - $28
    const hardPrice = softPrice + Math.floor(Math.random() * 15) + 8; // higher than soft price

    books.push({
      title: `${topic} Handbook Vol. ${i}`,
      author,
      image: getRandomItem(BOOK_IMAGES),
      softPrice,
      hardPrice,
      details: `A comprehensive reference manual and exercise guide for mastering ${topic}. Written by renowned educator ${author}.`,
      copyType: getRandomItem(COPY_TYPES),
      category,
      language: getRandomItem(LANGUAGES),
      publishedDate: new Date(2023, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
      stock: Math.floor(Math.random() * 200) + 10,
      rating: parseFloat((Math.random() * 1.5 + 3.5).toFixed(1)), // 3.5 - 5.0
    });
  }

  console.log("⚡ Inserting into database in batches of 2,000...");
  const batchSize = 2000;
  for (let i = 0; i < books.length; i += batchSize) {
    const chunk = books.slice(i, i + batchSize);
    await prisma.book.createMany({
      data: chunk,
    });
    console.log(`✅ Inserted ${i + chunk.length} / ${totalBooks} books...`);
  }

  console.log("🎉 Successfully created 10,000 books in PostgreSQL!");
}

seed10kBooks()
  .catch((e) => {
    console.error("Error seeding books:", e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
