import { configDotenv } from 'dotenv';
import express from 'express';
import productRouter from './routes/products.route.js';
import cors from 'cors'
import { notFound, errorHandler } from './middleware/errorHandler.js'
import authRouter from './routes/auth.routes.js'
import cookieParser from 'cookie-parser';

configDotenv()
const app = express()
app.use(express.json())
app.use(cookieParser())

const allowedOrigins = [
    'http://localhost:3000',
    'https://zane-shop.vercel.app'
]

app.use(cors({
    origin: "https://zane-shop.vercel.app",
    credentials: true
}))

app.use('/api', productRouter)
app.use('/api/auth', authRouter)

app.use(notFound)
app.use(errorHandler)

const port = Number(process.env.PORT) || 3000

if (!process.env.VERCEL) {
    app.listen(port, () => {
        console.log(`Server is running on port ${port}`)
    })
}

export default app