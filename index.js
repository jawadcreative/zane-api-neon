import express from 'express';
import { configDotenv } from 'dotenv';
import router from './routes/products.route.js';
import { notFound, errorHandler } from './middleware/errorHandler.js'

const app = express()
app.use(express.json())

app.use('/api', router)

app.use(notFound)
app.use(errorHandler)

app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Request body must contain valid JSON' })
    }

    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
})

const port = Number(process.env.PORT) || 3000
app.listen(port, () => {
    console.log(`Server is running on port ${port}`)
})