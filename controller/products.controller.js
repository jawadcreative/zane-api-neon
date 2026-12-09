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

export const createProduct = async (req, res) => {
    try {
        const body = req.body ?? {}

        const product = await prisma.product.create({
            data: {
                title: body.title,
                description: body.description,
                price: body.price,
                discountPercentage: body.discountPercentage,
                rating: body.rating,
                stock: body.stock,
                thumbnail: body.thumbnail,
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
        console.error(err)
        res.status(500).json({ error: err.message })
    }
}

export const deleteProduct = async (req, res) => {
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
        console.error(err)
        res.status(500).json({ error: 'Database error' })
    }
}

export const updateProduct = async (req, res) => {
    const { title, description, price, discountPercentage, rating, stock, thumbnail, images } = req.body ?? {}

    try {
        const product = await prisma.product.update({
            where: { id: Number(req.params.id) },
            data: { title, description, price, discountPercentage, rating, stock, thumbnail, images },
        })
        res.json(product)
    } catch (err) {
        if (err.code === 'P2025') {
            return res.status(404).json({ error: 'Product not found' })
        }
        if (err.name === 'PrismaClientValidationError') {
            return res.status(400).json({ error: 'Invalid id or field values' })
        }
        console.error(err)
        res.status(500).json({ error: 'Database error' })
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