import { prisma } from '../db.js'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'

const isHttpsRequest = (req) => {
    if (!req) {
        return process.env.NODE_ENV === 'production'
    }

    const forwardedProto = req.headers?.['x-forwarded-proto']
    const proto = Array.isArray(forwardedProto)
        ? forwardedProto[0]
        : forwardedProto?.split(',')[0]?.trim()

    return Boolean(req.secure || proto === 'https')
}

const getAuthCookieOptions = (req) => {
    const isSecure = isHttpsRequest(req)

    return {
        httpOnly: true,
        secure: isSecure,
        sameSite: isSecure ? 'none' : 'lax',
        path: '/'
    }
}

export const register = async (req, res, next) => {
    try {
        const { name: rawName, email: rawEmail, password } = req.body || {}
        const name = typeof rawName === 'string' ? rawName.trim() : ''
        const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : ''

        if (!name || !email || !password) {
            return res.status(400).json({
                error: 'Name, email, and password are required'
            })
        }

        if (!/^\S+@\S+\.\S+$/.test(email)) {
            return res.status(400).json({
                error: 'Invalid email format'
            })
        }

        if (password.length < 8) {
            return res.status(400).json({
                error: 'Password must be at least 8 characters'
            })
        }

        const existingUser = await prisma.user.findUnique({
            where: { email }
        })

        if (existingUser) {
            return res.status(409).json({
                error: 'Email already registered'
            })
        }

        const passwordHash = await bcrypt.hash(password, 12)

        const user = await prisma.user.create({
            data: {
                name,
                email,
                passwordHash
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true
            }
        })

        return res.status(201).json({
            message: 'Registration successful',
            user
        })

    } catch (error) {
        next(error)
    }
}

export const login = async (req, res, next) => {
    try {
        const { email: rawEmail, password } = req.body || {}
        const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : ''

        if (!email || !password) {
            return res.status(400).json({
                error: 'Email and password are required'
            })
        }

        const user = await prisma.user.findUnique({
            where: { email }
        })

        if (!user) {
            return res.status(401).json({
                error: 'Invalid email or password'
            })
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.passwordHash
        )

        if (!isPasswordValid) {
            return res.status(401).json({
                error: 'Invalid email or password'
            })
        }

        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        )

        res.cookie('token', token, {
            ...getAuthCookieOptions(req),
            maxAge: 7 * 24 * 60 * 60 * 1000,
        })

        return res.json({
            message: 'Login successful',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        })

    } catch (error) {
        next(error)
    }
}

export const getMe = async (req, res, next) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true
            }
        })

        if (!user) {
            return res.status(401).json({
                error: 'User not found'
            })
        }

        res.json({ user })
    } catch (error) {
        next(error)
    }
}

export const logout = (req, res) => {
    res.clearCookie('token', {
        ...getAuthCookieOptions(req)
    })

    res.json({
        message: 'Logout successful'
    })
}