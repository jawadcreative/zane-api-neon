import { z } from 'zod'

const email = z.string({ error: 'Email is required' }).trim().toLowerCase().email('Invalid email format')

export const loginSchema = z.object({
    email,
    password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
})

export const registerSchema = z.object({
    name: z.string({ error: 'Name is required' }).trim().min(1, 'Name is required').max(100, 'Name is too long'),
    email,
    password: z.string({ error: 'Password is required' })
        .min(8, 'Password must be at least 8 characters')
        .max(72, 'Password must be at most 72 characters'),
})