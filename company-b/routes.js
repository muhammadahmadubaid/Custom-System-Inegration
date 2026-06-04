'use strict';

const express = require('express');
const orders = require('./controllers/orders.controller');
const { receiveStatusUpdate } = require('./controllers/webhook.controller');
const { companyB } = require('../config');

const router = express.Router();

// Local order management.
router.get('/orders', orders.listOrders);
router.get('/orders/:orderId', orders.getOrder);
router.post('/seed', orders.seed);
router.post('/orders/:orderId/dispatch', orders.dispatch);

// Inbound webhook from Company A (authenticated by HMAC signature).
router.post(companyB.callbackPath, receiveStatusUpdate);

module.exports = router;
