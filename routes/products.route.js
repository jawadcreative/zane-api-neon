import express from 'express'
import { prisma } from '../db.js'

const router = express.Router()

router.get('/products', async (req, res) => {
    try {
        const products = await prisma.product.findMany({
            include: { category: true }
        })

        res.json(products)
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
})

router.post('/products', async (req, res) => {
    try {
        const body = req.body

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
        res.status(500).json({ error: err.message })
    }
})

router.delete('/products/:id', async (req, res) => {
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
})

router.patch('/products/:id', async (req, res) => {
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
})

export default router