import 'dotenv/config'
import bcrypt from 'bcrypt'
import { prisma } from '../db.js'

async function main() {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
    const password = process.env.ADMIN_PASSWORD

    if (!email || !password) {
        throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env')
    }

    if (password.length < 8) {
        throw new Error('ADMIN_PASSWORD must be at least 8 characters')
    }

    const passwordHash = await bcrypt.hash(password, 12)

    const admin = await prisma.user.upsert({
        where: { email },
        update: {
            passwordHash,
            role: 'ADMIN'
        },
        create: {
            name: 'Admin',
            email,
            passwordHash,
            role: 'ADMIN'
        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true
        }
    })

    console.log('Seeded admin user:', admin)
}

main()
    .catch((err) => {
        console.error(err)
        process.exitCode = 1
    })
    .finally(() => prisma.$disconnect())