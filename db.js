import 'dotenv/config'
import { PrismaNeon } from '@prisma/adapter-neon'
import pkg from '@prisma/client'

const { PrismaClient } = pkg

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
    throw new Error('DATABASE_URL must be set')
}

const adapter = new PrismaNeon({ connectionString })
export const prisma = new PrismaClient({ adapter })