import express from 'express'
import {
    getAllProducts,
    getProductById,
    getAllCategories
} from '../controller/products.controller.js'

const productRouter = express.Router()

productRouter.get('/products', getAllProducts)
productRouter.get('/products/:id', getProductById)
productRouter.get('/categories', getAllCategories)

export default productRouter