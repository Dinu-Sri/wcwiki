// Give an existing account the SUPER_ADMIN role. Run on the server, inside the
// app container:  node scripts/grant-admin.js <email of an existing account>
const { PrismaClient } = require("@prisma/client");

async function main() {
  const email = process.argv[2];
  if (!email) {
    console.error("Usage: node scripts/grant-admin.js <email of an existing account>");
    process.exitCode = 1;
    return;
  }

  const prisma = new PrismaClient();
  try {
    const { count } = await prisma.user.updateMany({
      where: { email },
      data: { role: "SUPER_ADMIN" },
    });
    if (count === 0) {
      console.error("No account uses that email. Sign up first, then run this again.");
      process.exitCode = 1;
    } else {
      console.log("Done: the account is now SUPER_ADMIN.");
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
