import { prisma } from '../db.js'

export const getAllProducts = async (req, res, next) => {
    try {
        const { q, category, minPrice, maxPrice, sort, page = 1, limit = 12 } = req.query

        const currentPage = Math.max(1, parseInt(page) || 1)
        const currentLimit = Math.min(50, Math.max(1, parseInt(limit) || 12))
        const search = typeof q === 'string' ? q.trim() : ''
        const parsedMinPrice = Number(minPrice)
        const parsedMaxPrice = Number(maxPrice)
        const hasMinPrice = minPrice !== undefined && Number.isFinite(parsedMinPrice) && parsedMinPrice >= 0
        const hasMaxPrice = maxPrice !== undefined && Number.isFinite(parsedMaxPrice) && parsedMaxPrice >= 0
        const validSorts = new Set(['price_asc', 'price_desc', 'name_asc', 'name_desc', 'rating'])
        const selectedSort = validSorts.has(sort) ? sort : ''

        const where = {
            AND: [
                search ? {
                    OR: [
                        { title: { contains: search, mode: 'insensitive' } },
                        { description: { contains: search, mode: 'insensitive' } }
                    ]
                } : {},
                category ? { category: { slug: category } } : {},
                hasMinPrice ? { price: { gte: parsedMinPrice } } : {},
                hasMaxPrice ? { price: { lte: parsedMaxPrice } } : {}
            ]
        }

        const orderBy =
            selectedSort === 'price_asc' ? { price: 'asc' } :
                selectedSort === 'price_desc' ? { price: 'desc' } :
                    selectedSort === 'name_asc' ? { title: 'asc' } :
                        selectedSort === 'name_desc' ? { title: 'desc' } :
                            selectedSort === 'rating' ? { rating: 'desc' } :
                                { id: 'asc' }

        const total = await prisma.product.count({ where })

        const data = await prisma.product.findMany({
            where,
            orderBy,
            skip: (currentPage - 1) * currentLimit,
            take: currentLimit,
            include: { category: true }
        })

        res.json({
            data,
            page: currentPage,
            limit: currentLimit,
            total,
            totalPages: Math.ceil(total / currentLimit)
        })
    } catch (err) {
        next(err)
    }
}

export const getProductById = async (req, res, next) => {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) {
        return res.status(404).json({ error: 'Product not found' })
    }

    try {
        const product = await prisma.product.findUnique({
            where: { id },
            include: { category: true }
        })

        if (!product) {
            return res.status(404).json({ error: 'Product not found' })
        }

        res.json(product)
    } catch (err) {
        next(err)
    }
}

export const getAllCategories = async (req, res, next) => {
    try {
        const categories = await prisma.category.findMany({
            include: {
                _count: {
                    select: {
                        products: true
                    }
                }
            }
        })

        res.json(categories)
    } catch (err) {
        next(err)
    }
}

const validateProductPayload = async (body = {}) => {
    const errors = {}

    const title = typeof body.title === 'string' ? body.title.trim() : ''
    const description = typeof body.description === 'string' ? body.description.trim() : ''
    const thumbnail = typeof body.thumbnail === 'string' ? body.thumbnail.trim() : ''

    const price = Number(body.price)
    const discountPercentage = body.discountPercentage === undefined || body.discountPercentage === ''
        ? 0
        : Number(body.discountPercentage)
    const rating = body.rating === undefined || body.rating === ''
        ? 0
        : Number(body.rating)
    const stock = body.stock === undefined || body.stock === ''
        ? 0
        : Number(body.stock)

    if (!title) errors.title = 'Title is required'
    if (!description) errors.description = 'Description is required'
    if (!thumbnail) errors.thumbnail = 'Thumbnail URL is required'
    if (!Number.isFinite(price) || price <= 0) errors.price = 'Price must be greater than 0'
    if (!Number.isFinite(discountPercentage) || discountPercentage < 0 || discountPercentage > 100) {
        errors.discountPercentage = 'Discount must be between 0 and 100'
    }
    if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
        errors.rating = 'Rating must be between 0 and 5'
    }
    if (!Number.isInteger(stock) || stock < 0) {
        errors.stock = 'Stock must be a non-negative whole number'
    }

    const images = Array.isArray(body.images)
        ? body.images.map((img) => (typeof img === 'string' ? img.trim() : '')).filter(Boolean)
        : (thumbnail ? [thumbnail] : [])

    // Support either categoryId (from dropdown) or category: { name, slug }
    let categoryConnect = null
    if (body.categoryId !== undefined && body.categoryId !== '') {
        const categoryId = Number(body.categoryId)
        if (!Number.isInteger(categoryId) || categoryId < 1) {
            errors.categoryId = 'Invalid category'
        } else {
            const existingCategory = await prisma.category.findUnique({ where: { id: categoryId } })
            if (!existingCategory) {
                errors.categoryId = 'Selected category does not exist'
            } else {
                categoryConnect = { connect: { id: categoryId } }
            }
        }
    } else if (body.category?.slug && body.category?.name) {
        const slug = String(body.category.slug).trim().toLowerCase()
        const name = String(body.category.name).trim()
        categoryConnect = {
            connectOrCreate: {
                where: { slug },
                create: { name, slug }
            }
        }
    } else {
        errors.categoryId = 'Category is required'
    }

    if (Object.keys(errors).length > 0) {
        return { errors }
    }

    return {
        data: {
            title,
            description,
            price,
            discountPercentage,
            rating,
            stock,
            thumbnail,
            images: images.length ? images : [thumbnail],
            category: categoryConnect
        }
    }
}

export const createProduct = async (req, res, next) => {
    try {
        const { errors, data } = await validateProductPayload(req.body)
        if (errors) {
            return res.status(400).json({ error: 'Validation failed', errors })
        }

        const product = await prisma.product.create({
            data,
            include: { category: true }
        })

        return res.status(201).json({ product })
    } catch (err) {
        next(err)
    }
}

export const updateProduct = async (req, res, next) => {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) {
        return res.status(404).json({ error: 'Product not found' })
    }

    try {
        const existing = await prisma.product.findUnique({ where: { id } })
        if (!existing) {
            return res.status(404).json({ error: 'Product not found' })
        }

        const { errors, data } = await validateProductPayload(req.body)
        if (errors) {
            return res.status(400).json({ error: 'Validation failed', errors })
        }

        const product = await prisma.product.update({
            where: { id },
            data,
            include: { category: true }
        })

        return res.json({ product })
    } catch (err) {
        next(err)
    }
}

export const deleteProduct = async (req, res, next) => {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) {
        return res.status(404).json({ error: 'Product not found' })
    }

    try {
        const existing = await prisma.product.findUnique({ where: { id } })
        if (!existing) {
            return res.status(404).json({ error: 'Product not found' })
        }

        await prisma.product.delete({ where: { id } })

        return res.json({ message: 'Product deleted', id })
    } catch (err) {
        next(err)
    }
}