'use strict';

const express = require('express');
const { apiKeyAuth, adminAuth } = require('./middleware/auth');
const orders = require('./controllers/orders.controller');

const router = express.Router();

router.post('/api/orders', apiKeyAuth, orders.createOrder);

router.get('/api/orders', adminAuth, orders.listOrders);
router.patch('/api/orders/:id/status', adminAuth, orders.updateStatus);

module.exports = router;
