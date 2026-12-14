import express from 'express'
import { register, login, getMe, logout } from "../controller/auth.controller.js";
import { requireAuth } from '../middleware/requireAuth.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const authRouter = express.Router()

authRouter.post('/register', authLimiter, register)
authRouter.post('/login', authLimiter, login)
authRouter.get('/me', requireAuth, getMe)
authRouter.post('/logout', logout)

export default authRouter