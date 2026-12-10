import express from 'express'
import {
    getAllProducts,
    getProductById,
    getAllCategories,
    createProduct,
    updateProduct,
    deleteProduct
} from '../controller/products.controller.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { requireAdmin } from '../middleware/requireAdmin.js'

const productRouter = express.Router()

productRouter.get('/products', getAllProducts)
productRouter.get('/products/:id', getProductById)
productRouter.get('/categories', getAllCategories)

productRouter.post('/products', requireAuth, requireAdmin, createProduct)
productRouter.put('/products/:id', requireAuth, requireAdmin, updateProduct)
productRouter.delete('/products/:id', requireAuth, requireAdmin, deleteProduct)

export default productRouter