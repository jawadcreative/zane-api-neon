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

export const createProduct = async (req, res, next) => {
    try {
        const body = req.body ?? {}
        const category = body.category

        if (
            typeof body.title !== 'string' || !body.title.trim() ||
            typeof body.description !== 'string' ||
            !Number.isFinite(Number(body.price)) || Number(body.price) < 0 ||
            typeof body.thumbnail !== 'string' || !body.thumbnail.trim() ||
            !category?.name || !category?.slug ||
            !Array.isArray(body.images)
        ) {
            return res.status(400).json({ error: 'Invalid product fields' })
        }

        const product = await prisma.product.create({
            data: {
                title: body.title.trim(),
                description: body.description.trim(),
                price: Number(body.price),
                discountPercentage: Number(body.discountPercentage) || 0,
                rating: Number(body.rating) || 0,
                stock: Number.isInteger(Number(body.stock)) ? Number(body.stock) : 0,
                thumbnail: body.thumbnail.trim(),
                images: body.images,
                category: {
                    connectOrCreate: {
                        where: { slug: body.category.slug },
                        create: {
                            name: body.category.name,
                            slug: body.category.slug
                        }
                    }
                }
            },
            include: { category: true }
        })

        res.status(201).json(product)
    } catch (err) {
        next(err)
    }
}

export const deleteProduct = async (req, res, next) => {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({ error: 'Product ID must be a positive whole number' })
    }

    try {
        await prisma.product.delete({ where: { id } })
        res.status(204).end()
    } catch (err) {
        if (err.code === 'P2025') {
            return res.status(404).json({ error: 'Product not found' })
        }
        next(err)
    }
}

export const updateProduct = async (req, res, next) => {
    const { title, description, price, discountPercentage, rating, stock, thumbnail, images } = req.body ?? {}
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({ error: 'Product ID must be a positive whole number' })
    }

    if (price !== undefined && (!Number.isFinite(Number(price)) || Number(price) < 0)) {
        return res.status(400).json({ error: 'Price must be zero or greater' })
    }
    if (stock !== undefined && (!Number.isInteger(Number(stock)) || Number(stock) < 0)) {
        return res.status(400).json({ error: 'Stock must be a non-negative whole number' })
    }
    if (rating !== undefined && (!Number.isFinite(Number(rating)) || Number(rating) < 0)) {
        return res.status(400).json({ error: 'Rating must be zero or greater' })
    }
    if (thumbnail !== undefined && (typeof thumbnail !== 'string' || !thumbnail.trim())) {
        return res.status(400).json({ error: 'Thumbnail cannot be empty' })
    }
    if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
        return res.status(400).json({ error: 'Title cannot be empty' })
    }
    if (images !== undefined && !Array.isArray(images)) {
        return res.status(400).json({ error: 'Images must be an array' })
    }

    try {
        const product = await prisma.product.update({
            where: { id },
            data: {
                ...(title !== undefined && { title: title.trim() }),
                ...(description !== undefined && { description }),
                ...(price !== undefined && { price: Number(price) }),
                ...(discountPercentage !== undefined && { discountPercentage: Number(discountPercentage) }),
                ...(rating !== undefined && { rating: Number(rating) }),
                ...(stock !== undefined && { stock: Number(stock) }),
                ...(thumbnail !== undefined && { thumbnail: thumbnail.trim() }),
                ...(images !== undefined && { images }),
            },
        })
        res.json(product)
    } catch (err) {
        if (err.code === 'P2025') {
            return res.status(404).json({ error: 'Product not found' })
        }
        if (err.name === 'PrismaClientValidationError') {
            return res.status(400).json({ error: 'Invalid id or field values' })
        }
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