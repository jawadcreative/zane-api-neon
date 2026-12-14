import express from 'express'
import { register, login, getMe, logout } from "../controller/auth.controller.js";
import { requireAuth } from '../middleware/requireAuth.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, registerSchema } from '../schemas/auth.schema.js';

const authRouter = express.Router()

authRouter.post('/register', authLimiter, validate(registerSchema), register)
authRouter.post('/login', authLimiter, validate(loginSchema), login)
authRouter.get('/me', requireAuth, getMe)
authRouter.post('/logout', logout)

export default authRouter