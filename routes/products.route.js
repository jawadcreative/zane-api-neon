import express from 'express'
import {
    getAllProducts, getProductById, getAllCategories,
    createProduct, updateProduct, deleteProduct
} from '../controller/products.controller.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { requireAdmin } from '../middleware/requireAdmin.js'
import { validate } from '../middleware/validate.js'
import { idParamSchema } from '../schemas/common.schema.js'
import { productBodySchema, productQuerySchema } from '../schemas/products.schema.js'

const productRouter = express.Router()

productRouter.get('/products', validate(productQuerySchema, 'query'), getAllProducts)
productRouter.get('/products/:id', validate(idParamSchema, 'params'), getProductById)
productRouter.get('/categories', getAllCategories)

productRouter.post('/products', requireAuth, requireAdmin, validate(productBodySchema), createProduct)
productRouter.put('/products/:id', requireAuth, requireAdmin, validate(idParamSchema, 'params'), validate(productBodySchema), updateProduct)
productRouter.delete('/products/:id', requireAuth, requireAdmin, validate(idParamSchema, 'params'), deleteProduct)

export default productRouter