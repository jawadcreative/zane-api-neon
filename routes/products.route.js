import express from 'express'
import {
    createProduct,
    deleteProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    getAllCategories
} from '../controller/products.controller.js'

const productRouter = express.Router()

productRouter.get('/products', getAllProducts)
productRouter.get('/products/:id', getProductById)
productRouter.get('/categories', getAllCategories)
productRouter.post('/products', createProduct)
productRouter.delete('/products/:id', deleteProduct)
productRouter.patch('/products/:id', updateProduct)

export default productRouter