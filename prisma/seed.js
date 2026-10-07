const bcrypt = require("bcryptjs");
const { PrismaClient, Role } = require("@prisma/client");

const prisma = new PrismaClient();

const users = [
  {
    name: "Admin User",
    email: "admin@edutech.com",
    password: "admin12345",
    role: Role.ADMIN,
    phone: "01700000001",
    address: "Dhaka, Bangladesh",
    isVerified: true,
  },
  {
    name: "Student User",
    email: "student@edutech.com",
    password: "student12345",
    role: Role.USER,
    phone: "01700000002",
    address: "Dhaka, Bangladesh",
    isVerified: true,
  },
];

async function main() {
  const saltRounds = Number(process.env.BCRYPT_SALT_ROUND || 10);

  for (const user of users) {
    const hashedPassword = await bcrypt.hash(user.password, saltRounds);

    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        password: hashedPassword,
        role: user.role,
        phone: user.phone,
        address: user.address,
        isVerified: user.isVerified,
      },
      create: {
        name: user.name,
        email: user.email,
        password: hashedPassword,
        role: user.role,
        phone: user.phone,
        address: user.address,
        isVerified: user.isVerified,
        auths: {
          create: {
            provider: "credentials",
            providerId: user.email,
          },
        },
      },
    });
  }

  console.log("Seeded 1 admin and 1 student.");
  console.table(
    users.map(({ name, email, password, role }) => ({
      name,
      email,
      password,
      role,
    }))
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
