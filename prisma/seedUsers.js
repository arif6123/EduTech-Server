const bcrypt = require("bcryptjs");
const { PrismaClient, Role } = require("@prisma/client");

const prisma = new PrismaClient();

const requiredVariables = [
  "ADMIN_EMAIL",
  "ADMIN_PASSWORD",
  "PHONE",
  "STUDENT_EMAIL",
  "STUDENT_PASSWORD",
  "STUDENT_PHONE",
];

for (const key of requiredVariables) {
  if (!process.env[key]) {
    throw new Error(`Missing required startup seed environment variable: ${key}`);
  }
}

async function createUserIfMissing({ name, email, password, phone, role }) {
  const existingUser = await prisma.user.findUnique({ where: { email } });

  if (existingUser) {
    console.log(`Startup seed: ${email} already exists.`);
    return;
  }

  const hashedPassword = await bcrypt.hash(
    password,
    Number(process.env.BCRYPT_SALT_ROUND || 10)
  );

  await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      phone,
      role,
      isVerified: true,
      auths: {
        create: {
          provider: "credentials",
          providerId: email,
        },
      },
    },
  });

  console.log(`Startup seed: created ${role.toLowerCase()} ${email}.`);
}

async function main() {
  await createUserIfMissing({
    name: "Admin User",
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
    phone: process.env.PHONE,
    role: Role.ADMIN,
  });

  await createUserIfMissing({
    name: "Student User",
    email: process.env.STUDENT_EMAIL,
    password: process.env.STUDENT_PASSWORD,
    phone: process.env.STUDENT_PHONE,
    role: Role.USER,
  });
}

main()
  .catch((error) => {
    console.error("Startup user seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
