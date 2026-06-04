'use strict';

const crypto = require('crypto');
const Order = require('../models/order.model');
const { companyB } = require('../../config');

/**
 * Constant-time comparison of two hex signature strings.
 */
function signaturesMatch(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}


async function receiveStatusUpdate(req, res) {
  // --- 1. Verify the signature over the EXACT raw bytes we received. --------
  const signature = req.header('x-signature');
  const expected = crypto
    .createHmac('sha256', companyB.webhookSecret)
    .update(req.rawBody || Buffer.from(''))
    .digest('hex');

  if (!signaturesMatch(signature, expected)) {
    console.warn('[company-b] rejected webhook: bad signature');
    return res.status(401).json({ error: 'Invalid signature' });
  }

  const { companyAOrderId, status } = req.body || {};
  if (!companyAOrderId || !Order.STATUSES.includes(status)) {
    return res.status(400).json({ error: 'companyAOrderId and a valid status are required' });
  }

  // --- 2. Only accept updates for orders we actually dispatched to A. -------
  const order = await Order.findOne({ companyAOrderId, sentToCompanyA: true });
  if (!order) {
    console.warn(`[company-b] rejected webhook: no dispatched order for companyAOrderId=${companyAOrderId}`);
    return res.status(404).json({ error: 'No order previously sent to Company A matches this id' });
  }

  order.status = status;
  await order.save();
  console.log(`[company-b] order ${order.order_id} status updated by Company A -> ${status}`);

  return res.json({ ok: true, order_id: order.order_id, status: order.status });
}

module.exports = { receiveStatusUpdate };
