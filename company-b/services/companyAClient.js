'use strict';

const { companyA, companyB } = require('../../config');

async function dispatchOrder(order) {
  const resp = await fetch(`${companyA.baseUrl}/api/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': companyB.apiKey,
    },
    body: JSON.stringify({
      externalOrderId: order.order_id,
      product_name: order.product_name,
      customer_name: order.customer_name,
      customer_phone: order.customer_phone,
      customer_address: order.customer_address,
    }),
  });

  const body = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const err = new Error(body.error || `Company A responded ${resp.status}`);
    err.status = resp.status;
    err.body = body;
    throw err;
  }
  return body;
}

module.exports = { dispatchOrder };
