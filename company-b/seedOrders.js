'use strict';

const crypto = require('crypto');
const Order = require('./models/order.model');

const PRODUCTS = ['Wireless Headphones', 'Coffee Beans 1kg', 'Yoga Mat', 'Mechanical Keyboard', 'Desk Lamp', 'Running Shoes'];
const NAMES = ['Ayesha Khan', 'John Carter', 'Maria Gomez', 'Liang Wei', 'Omar Farooq', 'Sara Ahmed'];
const STREETS = ['12 Maple St', '88 Ocean Ave', '5 Garden Rd', '300 Hilltop Blvd', '47 River Lane', '9 Sunset Way'];
const CITIES = ['Karachi', 'London', 'Madrid', 'Singapore', 'Dubai', 'Toronto'];

function pick(arr) {
  return arr[crypto.randomBytes(1)[0] % arr.length];
}

/**
 * Generate `count` random orders inside Company B if the store is empty.
 * Simulates orders that already exist on the e-commerce platform.
 */
async function seedOrders(count = 5) {
  const existing = await Order.countDocuments();
  if (existing > 0) {
    console.log(`[company-b] ${existing} orders already present, skipping seed`);
    return;
  }
  const docs = [];
  for (let i = 0; i < count; i++) {
    docs.push({
      order_id: 'B-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
      status: 'pending',
      product_name: pick(PRODUCTS),
      customer_name: pick(NAMES),
      customer_phone: '+1-555-' + String(crypto.randomBytes(2).readUInt16BE(0)).padStart(4, '0'),
      customer_address: `${pick(STREETS)}, ${pick(CITIES)}`,
    });
  }
  await Order.insertMany(docs);
  console.log(`[company-b] seeded ${docs.length} orders: ${docs.map((d) => d.order_id).join(', ')}`);
}

module.exports = { seedOrders };
