import { prisma } from '../db.js'
const ORDER_STATUSES = ['PENDING', 'PAID', 'SHIPPED']


const httpError = (status, message) => Object.assign(new Error(message), { status })

export const createOrder = async (req, res, next) => {
    try {
        const items = req.body?.items

        const isValid = Array.isArray(items) && items.length > 0 && items.every((item) =>
            Number.isInteger(item?.productId) && item.productId > 0 &&
            Number.isInteger(item?.quantity) && item.quantity > 0
        )

        if (!isValid) {
            return res.status(400).json({ error: 'Send items with a valid productId and quantity' })
        }

        // merge repeated products: productId -> total quantity
        const quantities = new Map()
        for (const { productId, quantity } of items) {
            quantities.set(productId, (quantities.get(productId) || 0) + quantity)
        }

        const order = await prisma.$transaction(async (tx) => {
            const products = await tx.product.findMany({
                where: { id: { in: [...quantities.keys()] } }
            })

            if (products.length !== quantities.size) {
                throw httpError(404, 'One or more products were not found')
            }

            let totalPaisa = 0
            const orderItems = []

            for (const product of products) {
                const quantity = quantities.get(product.id)

                // reduce stock only if enough is left
                const updated = await tx.product.updateMany({
                    where: { id: product.id, stock: { gte: quantity } },
                    data: { stock: { decrement: quantity } }
                })

                if (updated.count === 0) {
                    throw httpError(409, `Not enough stock for ${product.title}`)
                }

                // whole numbers avoid decimal rounding errors
                const unitPaisa = Math.round(Number(product.price) * (100 - product.discountPercentage))
                totalPaisa += unitPaisa * quantity

                orderItems.push({
                    productId: product.id,
                    quantity,
                    unitPrice: (unitPaisa / 100).toFixed(2)
                })
            }

            return tx.order.create({
                data: {
                    userId: req.user.id,
                    status: 'PAID',
                    total: (totalPaisa / 100).toFixed(2),
                    items: { create: orderItems }
                },
                include: { items: true }
            })
        }, { timeout: 10000 })

        return res.status(201).json({ order })
    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({ error: error.message })
        }
        next(error)
    }
}

export const getMyOrders = async (req, res, next) => {
    try {
        const orders = await prisma.order.findMany({
            where: { userId: req.user.id },
            include: { items: { include: { product: true } } },
            orderBy: { createdAt: 'desc' }
        })

        res.json({ orders })
    } catch (error) {
        next(error)
    }
}

export const getOrderById = async (req, res, next) => {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) {
        return res.status(404).json({ error: 'Order not found' })
    }

    try {
        const order = await prisma.order.findFirst({
            where: { id, userId: req.user.id },
            include: {
                items: {
                    include: {
                        product: { select: { id: true, title: true, thumbnail: true } }
                    }
                }
            }
        })

        if (!order) {
            return res.status(404).json({ error: 'Order not found' })
        }

        return res.json({ order })
    } catch (error) {
        next(error)
    }
}

export const getAllOrders = async (req, res, next) => {
    try {
        const orders = await prisma.order.findMany({
            include: {
                user: { select: { id: true, name: true, email: true } },
                items: {
                    include: {
                        product: { select: { id: true, title: true, thumbnail: true } }
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        })

        return res.json({ orders })
    } catch (error) {
        next(error)
    }
}

export const updateOrderStatus = async (req, res, next) => {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) {
        return res.status(404).json({ error: 'Order not found' })
    }

    const status = req.body?.status
    if (!ORDER_STATUSES.includes(status)) {
        return res.status(400).json({ error: 'Status must be PENDING, PAID or SHIPPED' })
    }

    try {
        const order = await prisma.order.update({
            where: { id },
            data: { status }
        })

        return res.json({ order })
    } catch (error) {
        if (error.code === 'P2025') {
            return res.status(404).json({ error: 'Order not found' })
        }
        next(error)
    }
}