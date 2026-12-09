import jwt from 'jsonwebtoken'
import { prisma } from '../db.js'

export const requireAuth = (req, res, next) => {
    try {
        const token = req.cookies.token

        if (!token) {
            return res.status(401).json({
                error: 'Authentication required'
            })
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        req.user = decoded

        next()
    } catch (error) {
        return res.status(401).json({
            error: 'Invalid or expired token'
        })
    }
}

export const requireAdmin = async (req, res, next) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: { role: true }
        })

        if (!user || user.role !== 'ADMIN') {
            return res.status(403).json({
                error: 'Administrator access required'
            })
        }

        next()
    } catch (error) {
        next(error)
    }
}