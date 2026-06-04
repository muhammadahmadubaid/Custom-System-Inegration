'use strict';

const mongoose = require('mongoose');
const STATUSES = ['pending', 'in_progress', 'delivered'];


const orderSchema = new mongoose.Schema(
  {
    order_id: { type: String, required: true, unique: true },
    status: { type: String, enum: STATUSES, default: 'pending' },
    product_name: { type: String, required: true },
    customer_name: { type: String, required: true },
    customer_phone: { type: String, required: true },
    customer_address: { type: String, required: true },

    sentToCompanyA: { type: Boolean, default: false },
    companyAOrderId: { type: String, default: null, index: true },
  },
  { timestamps: true }
);

const Order = mongoose.model('Order', orderSchema);
Order.STATUSES = STATUSES;

module.exports = Order;
