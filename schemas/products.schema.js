import { z } from 'zod'

// "" or null -> treated as "not provided"
const emptyToUndefined = (value) => (value === '' || value === null ? undefined : value)

export const productBodySchema = z.object({
    title: z.string({ error: 'Title is required' }).trim().min(1, 'Title is required').max(200, 'Title is too long'),
    description: z.string({ error: 'Description is required' }).trim().min(1, 'Description is required').max(5000, 'Description is too long'),
    thumbnail: z.string({ error: 'Thumbnail URL is required' }).trim().min(1, 'Thumbnail URL is required').max(2000, 'Thumbnail URL is too long'),
    price: z.coerce.number({ error: 'Price must be a number' }).positive('Price must be greater than 0').max(1000000, 'Price is too large'),

    discountPercentage: z.preprocess(emptyToUndefined,
        z.coerce.number({ error: 'Discount must be a number' }).min(0, 'Discount must be between 0 and 100').max(100, 'Discount must be between 0 and 100').optional()),
    rating: z.preprocess(emptyToUndefined,
        z.coerce.number({ error: 'Rating must be a number' }).min(0, 'Rating must be between 0 and 5').max(5, 'Rating must be between 0 and 5').optional()),
    stock: z.preprocess(emptyToUndefined,
        z.coerce.number({ error: 'Stock must be a number' }).int('Stock must be a whole number').min(0, 'Stock cannot be negative').max(1000000, 'Stock is too large').optional()),

    images: z.array(z.string().trim().min(1).max(2000)).max(10, 'Too many images').optional(),

    categoryId: z.preprocess(emptyToUndefined,
        z.coerce.number({ error: 'Invalid category' }).int('Invalid category').positive('Invalid category').optional()),
    category: z.object({
        name: z.string().trim().min(1).max(100),
        slug: z.string().trim().min(1).max(100),
    }).optional(),
})

export const productQuerySchema = z.object({
    q: z.preprocess(emptyToUndefined,
        z.string().trim().max(100, 'Search is too long').optional()),

    category: z.preprocess(emptyToUndefined,
        z.string().trim().max(100, 'Category is too long').optional()),

    minPrice: z.preprocess(emptyToUndefined,
        z.coerce.number({ error: 'minPrice must be a number' }).min(0, 'minPrice cannot be negative').optional()),

    maxPrice: z.preprocess(emptyToUndefined,
        z.coerce.number({ error: 'maxPrice must be a number' }).min(0, 'maxPrice cannot be negative').optional()),

    sort: z.preprocess(emptyToUndefined,
        z.enum(['price_asc', 'price_desc', 'name_asc', 'name_desc', 'rating'], {
            error: 'Invalid sort option',
        }).optional()),

    page: z.preprocess(emptyToUndefined,
        z.coerce.number({ error: 'page must be a number' }).int('page must be a whole number').min(1, 'page must be at least 1').optional()),

    limit: z.preprocess(emptyToUndefined,
        z.coerce.number({ error: 'limit must be a number' }).int('limit must be a whole number').min(1, 'limit must be at least 1').max(50, 'limit cannot be more than 50').optional()),
})