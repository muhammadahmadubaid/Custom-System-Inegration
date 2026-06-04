'use strict';

const Order = require('../models/order.model');
const { notifyOwningPlatform } = require('../services/notifier');

module.exports = {

  async createOrder(req, res) {
    try {
      const { externalOrderId, product_name, customer_name, customer_phone, customer_address } = req.body;

      if (!externalOrderId || !product_name || !customer_name || !customer_phone || !customer_address) {
        return res.status(400).json({
          error: 'externalOrderId, product_name, customer_name, customer_phone and customer_address are required',
        });
      }

      const existing = await Order.findOne({ platformId: req.platform.platformId, externalOrderId });
      if (existing) {
        return res.status(409).json({ error: 'Order already received', companyAOrderId: existing._id });
      }

      const order = await Order.create({
        platformId: req.platform.platformId, // <- from authenticated key
        externalOrderId,
        status: 'pending',
        product_name,
        customer_name,
        customer_phone,
        customer_address,
      });

      console.log(`[company-a] accepted order ${externalOrderId} from ${req.platform.platformId} -> ${order._id}`);
      return res.status(201).json({
        companyAOrderId: order._id,
        externalOrderId: order.externalOrderId,
        status: order.status,
      });
    } catch (err) {
      console.error('[company-a] createOrder error:', err.message);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },


  async updateStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!Order.STATUSES.includes(status)) {
        return res.status(400).json({ error: `status must be one of: ${Order.STATUSES.join(', ')}` });
      }

      const order = await Order.findById(id).catch(() => null);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }

      order.status = status;
      await order.save();
      console.log(`[company-a] order ${order._id} -> ${status} (owner: ${order.platformId})`);

      // Reflect the change on the owning platform's system (A -> B).
      const notification = await notifyOwningPlatform(order);

      return res.json({
        companyAOrderId: order._id,
        platformId: order.platformId,
        status: order.status,
        notification,
      });
    } catch (err) {
      console.error('[company-a] updateStatus error:', err.message);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  /** List orders (Company A internal view). */
  async listOrders(req, res) {
    const filter = req.query.platformId ? { platformId: req.query.platformId } : {};
    const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();
    return res.json(orders);
  },
};
