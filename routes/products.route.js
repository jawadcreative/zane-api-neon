import express from 'express'
import {
    createProduct,
    deleteProduct,
    getAllProducts,
    updateProduct
} from '../controller/products.js'

const router = express.Router()

router.get('/products', getAllProducts)
router.post('/products', createProduct)
router.delete('/products/:id', deleteProduct)
router.patch('/products/:id', updateProduct)

export default router