const bcrypt = require("bcryptjs");
const { Prisma, PrismaClient, Role } = require("@prisma/client");

const requiredVariables = [
  "ADMIN_EMAIL",
  "ADMIN_PASSWORD",
  "PHONE",
  "STUDENT_EMAIL",
  "STUDENT_PASSWORD",
  "STUDENT_PHONE",
];

// Validate both accounts before writing either one.
function readSeedAccounts() {
  for (const key of requiredVariables) {
    if (!process.env[key]?.trim()) {
      throw new Error(`Missing required startup seed environment variable: ${key}`);
    }
  }

  const admin = {
    name: "Admin User",
    email: process.env.ADMIN_EMAIL.trim(),
    password: process.env.ADMIN_PASSWORD,
    phone: process.env.PHONE.trim(),
    role: Role.ADMIN,
  };
  const student = {
    name: "Student User",
    email: process.env.STUDENT_EMAIL.trim(),
    password: process.env.STUDENT_PASSWORD,
    phone: process.env.STUDENT_PHONE.trim(),
    role: Role.USER,
  };

  if (admin.email.toLowerCase() === student.email.toLowerCase()) {
    throw new Error("Startup seed requires distinct admin and student emails.");
  }

  return { admin, student };
}

// Preserve existing users and their credentials, including during concurrent starts.
async function createUserIfMissing(prisma, { name, email, password, phone, role }) {
  const findUser = () =>
    prisma.user.findUnique({ where: { email }, select: { id: true, role: true } });
  let user = await findUser();

  if (!user) {
    const hashedPassword = await bcrypt.hash(
      password,
      Number(process.env.BCRYPT_SALT_ROUND || 10)
    );

    try {
      user = await prisma.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          phone,
          role,
          isVerified: true,
          auths: {
            create: { provider: "credentials", providerId: email },
          },
        },
        select: { id: true, role: true },
      });
      console.log(`Startup seed: created account with role ${role}.`);
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") {
        throw error;
      }
      user = await findUser();
      if (!user) throw error;
    }
  }

  if (user.role !== role) {
    throw new Error(`Startup seed: the configured account for role ${role} has a different role.`);
  }

  return user;
}

async function seedUsers(prisma) {
  const { admin, student } = readSeedAccounts();
  await createUserIfMissing(prisma, admin);
  return { student: await createUserIfMissing(prisma, student) };
}

module.exports = { seedUsers };

// Run automatically only when invoked as the startup script.
if (require.main === module) {
  const prisma = new PrismaClient();
  seedUsers(prisma)
    .catch((error) => {
      console.error("Backend startup user seed failed:", error.code || error.message);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
