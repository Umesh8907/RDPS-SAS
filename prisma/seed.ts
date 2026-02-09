import "dotenv/config"
import { prisma } from "../src/lib/prisma"
import bcrypt from "bcryptjs"

async function main() {
    // Create first admin user
    const hashedPassword = await bcrypt.hash("password123", 10)

    const admin = await prisma.user.upsert({
        where: { email: "admin@example.com" },
        update: {},
        create: {
            email: "admin@example.com",
            name: "Admin User",
            password: hashedPassword,
            role: "ADMIN",
        },
    })

    console.log("Seeding complete.")
    console.log({ admin })
}

main()
    .then(async () => {
        // await prisma.$disconnect() - handled by app lifecycle mostly, but for script it's fine to just exit
    })
    .catch(async (e) => {
        console.error(e)
        process.exit(1)
    })
