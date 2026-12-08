import { configDotenv } from 'dotenv';
import express from 'express';
import router from './routes/products.route.js';
import cors from 'cors'
import { notFound, errorHandler } from './middleware/errorHandler.js'

configDotenv()
const app = express()
app.use(express.json())

const allowedOrigins = [
    'http://localhost:3000',
    'https://zane-shop.vercel.app'
]

app.use(cors({
    origin: allowedOrigins
}))

app.use('/api', router)

app.use(notFound)
app.use(errorHandler)

const port = Number(process.env.PORT) || 3000

if (!process.env.VERCEL) {
    app.listen(port, () => {
        console.log(`Server is running on port ${port}`)
    })
}

export default app