import { z } from 'zod'

export const idParamSchema = z.object({
    id: z.coerce.number({ error: 'ID must be a number' }).int('ID must be a whole number').positive('ID must be positive'),
})