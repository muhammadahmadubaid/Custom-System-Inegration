'use strict';

const mongoose = require('mongoose');

const STATUSES = ['pending', 'in_progress', 'delivered'];

const orderSchema = new mongoose.Schema(
  {
    platformId: { type: String, required: true, index: true },
    externalOrderId: { type: String, required: true },

    status: { type: String, enum: STATUSES, default: 'pending' },
    product_name: { type: String, required: true },
    customer_name: { type: String, required: true },
    customer_phone: { type: String, required: true },
    customer_address: { type: String, required: true },
  },
  { timestamps: true }
);

orderSchema.index({ platformId: 1, externalOrderId: 1 }, { unique: true });

const Order = mongoose.model('Order', orderSchema);
Order.STATUSES = STATUSES;

module.exports = Order;
