import { configDotenv } from 'dotenv';
import express from 'express';
import productRouter from './routes/products.route.js';
import cors from 'cors'
import helmet from 'helmet'
import { notFound, errorHandler } from './middleware/errorHandler.js'
import authRouter from './routes/auth.routes.js'
import cookieParser from 'cookie-parser';
import orderRouter from './routes/orders.routes.js';

configDotenv()

if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set')
}

const app = express()
app.set('trust proxy', 1)
app.use(helmet())
app.use(express.json())
app.use(cookieParser())

const allowedOrigins = [
    'http://localhost:3000',
    'https://zane-shop.vercel.app',
    process.env.FRONTEND_URL,
]
    .filter(Boolean)
    .map((origin) => origin.trim().replace(/\/+$/, ''))

app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true)
            return
        }
        const error = new Error('Origin is not allowed by CORS')
        error.statusCode = 403
        callback(error)
    },
    credentials: true
}))

app.use('/api', productRouter)
app.use('/api/auth', authRouter)
app.use('/api', orderRouter)

app.use(notFound)
app.use(errorHandler)

const port = Number(process.env.PORT) || 4000

if (!process.env.VERCEL) {
    app.listen(port, () => {
        console.log(`Server is running on port ${port}`)
    })
}

export default app