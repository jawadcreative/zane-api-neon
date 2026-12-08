import express from 'express'
import {
    createProduct,
    deleteProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    getAllCategories
} from '../controller/products.js'

const router = express.Router()

router.get('/products', getAllProducts)
router.get('/products/:id', getProductById)
router.get('/categories', getAllCategories)
router.post('/products', createProduct)
router.delete('/products/:id', deleteProduct)
router.patch('/products/:id', updateProduct)

export default router