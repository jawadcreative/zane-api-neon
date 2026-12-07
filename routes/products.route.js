import express from 'express'
import {
    createProduct,
    deleteProduct,
    getAllProducts,
    updateProduct,
    getAllCategories
} from '../controller/products.js'

const router = express.Router()

router.get('/products', getAllProducts)
router.get('/categories', getAllCategories)
router.post('/products', createProduct)
router.delete('/products/:id', deleteProduct)
router.patch('/products/:id', updateProduct)

export default router