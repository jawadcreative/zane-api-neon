import jwt from 'jsonwebtoken'

export const requireAuth = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization
        const bearerToken = typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
            ? authHeader.slice(7).trim()
            : ''
        const token = req.cookies?.token || bearerToken

        if (!token) {
            return res.status(401).json({
                error: 'Authentication required'
            })
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        if (!decoded || !decoded.id) {
            return res.status(401).json({
                error: 'Invalid or expired token'
            })
        }

        req.user = decoded

        next()
    } catch (error) {
        return res.status(401).json({
            error: 'Invalid or expired token'
        })
    }
}