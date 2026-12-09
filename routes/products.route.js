import express from 'express'
import {
    createProduct,
    deleteProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    getAllCategories
} from '../controller/products.controller.js'
import { requireAdmin, requireAuth } from '../middleware/requireAuth.js'

const productRouter = express.Router()

productRouter.get('/products', getAllProducts)
productRouter.get('/products/:id', getProductById)
productRouter.get('/categories', getAllCategories)
productRouter.post('/products', requireAuth, requireAdmin, createProduct)
productRouter.delete('/products/:id', requireAuth, requireAdmin, deleteProduct)
productRouter.patch('/products/:id', requireAuth, requireAdmin, updateProduct)

export default productRouter