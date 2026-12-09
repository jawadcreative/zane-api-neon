import express from 'express'
import { register, login, getMe, logout } from "../controller/auth.controller.js";
import { requireAuth } from '../middleware/requireAuth.js';

const authRouter = express.Router()

authRouter.post('/register', register)
authRouter.post('/login', login)
authRouter.get('/me', requireAuth, getMe)
authRouter.post('/logout', logout)

export default authRouter