import { z } from 'zod'

const positiveInt = (label) =>
    z.number({ error: `${label} is required` }).int(`${label} must be a whole number`).positive(`${label} must be greater than 0`)

export const createOrderSchema = z.object({
    items: z.array(
        z.object({
            productId: positiveInt('productId'),
            quantity: positiveInt('quantity').max(100, 'quantity is too large'),
        }),
        { error: 'items must be an array' }
    ).min(1, 'Cart is empty').max(50, 'Too many items'),
})

export const updateStatusSchema = z.object({
    status: z.enum(['PENDING', 'PAID', 'SHIPPED'], {
        error: 'Status must be PENDING, PAID or SHIPPED',
    }),
})