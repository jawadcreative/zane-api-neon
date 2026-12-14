import express from 'express'
import { createOrder, getAllOrders, getMyOrders, getOrderById, updateOrderStatus } from '../controller/orders.controller.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { requireAdmin } from '../middleware/requireAdmin.js'
import { validate } from '../middleware/validate.js'
import { createOrderSchema, updateStatusSchema } from '../schemas/orders.schema.js'
import { idParamSchema } from '../schemas/common.schema.js'

const orderRouter = express.Router()

orderRouter.post('/orders', requireAuth, validate(createOrderSchema), createOrder)
orderRouter.get('/orders/mine', requireAuth, getMyOrders)
orderRouter.get('/orders/:id', requireAuth, validate(idParamSchema, 'params'), getOrderById)
orderRouter.get('/admin/orders', requireAuth, requireAdmin, getAllOrders)
orderRouter.patch('/admin/orders/:id/status', requireAuth, requireAdmin, validate(idParamSchema, 'params'), validate(updateStatusSchema), updateOrderStatus)


export default orderRouter