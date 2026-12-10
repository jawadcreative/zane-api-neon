import { prisma } from '../db.js'

export const requireAdmin = async (req, res, next) => {
    try {
        if (!req.user?.id) {
            return res.status(401).json({
                error: 'Authentication required'
            })
        }

        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                name: true,
                email: true,
                role: true
            }
        })

        if (!user) {
            return res.status(401).json({
                error: 'Authentication required'
            })
        }

        if (user.role !== 'ADMIN') {
            return res.status(403).json({
                error: 'Admin access required'
            })
        }

        req.user = user
        next()
    } catch (error) {
        next(error)
    }
}