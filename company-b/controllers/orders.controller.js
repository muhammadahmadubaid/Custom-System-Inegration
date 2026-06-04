'use strict';

const Order = require('../models/order.model');
const { dispatchOrder } = require('../services/companyAClient');

module.exports = {
  /** List Company B's local orders. */
  async listOrders(req, res) {
    const orders = await Order.find().sort({ createdAt: -1 }).lean();
    return res.json(orders);
  },

  /** View a single order. */
  async getOrder(req, res) {
    const order = await Order.findOne({ order_id: req.params.orderId }).lean();
    if (!order) return res.status(404).json({ error: 'Order not found' });
    return res.json(order);
  },

  /** (Re)generate random demo orders. */
  async seed(req, res) {
    const { seedOrders } = require('../seedOrders');
    await seedOrders(Number(req.body?.count) || 5);
    const orders = await Order.find().sort({ createdAt: -1 }).lean();
    return res.json(orders);
  },

  /**
   * Send a local order to Company A for delivery (B -> A). Records the id that
   * Company A assigns and marks the order as sent, which is what later
   * authorises Company A to push status updates for it.
   */
  async dispatch(req, res) {
    try {
      const order = await Order.findOne({ order_id: req.params.orderId });
      if (!order) return res.status(404).json({ error: 'Order not found' });
      if (order.sentToCompanyA) {
        return res.status(409).json({ error: 'Order already sent to Company A', companyAOrderId: order.companyAOrderId });
      }

      const result = await dispatchOrder(order);

      order.sentToCompanyA = true;
      order.companyAOrderId = result.companyAOrderId;
      await order.save();

      console.log(`[company-b] dispatched ${order.order_id} -> Company A id ${result.companyAOrderId}`);
      return res.status(200).json({
        order_id: order.order_id,
        companyAOrderId: order.companyAOrderId,
        sentToCompanyA: true,
      });
    } catch (err) {
      console.error('[company-b] dispatch error:', err.message);
      return res.status(err.status || 500).json({ error: err.message });
    }
  },
};
