import express from 'express'
import { createOrder, getAllOrders, getMyOrders, getOrderById, updateOrderStatus } from '../controller/orders.controller.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { requireAdmin } from '../middleware/requireAdmin.js'

const orderRouter = express.Router()

orderRouter.post('/orders', requireAuth, createOrder)
orderRouter.get('/orders/mine', requireAuth, getMyOrders)
orderRouter.get('/orders/:id', requireAuth, getOrderById)

orderRouter.get('/admin/orders', requireAuth, requireAdmin, getAllOrders)
orderRouter.patch('/admin/orders/:id/status', requireAuth, requireAdmin, updateOrderStatus)
export default orderRouter