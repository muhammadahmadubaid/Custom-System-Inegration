'use strict';


const { companyA } = require('../config');

async function main() {
  const [, , orderId, status] = process.argv;
  if (!orderId || !status) {
    console.error('Usage: node scripts/update-status.js <companyAOrderId> <pending|in_progress|delivered>');
    process.exit(1);
  }

  const resp = await fetch(`${companyA.baseUrl}/api/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-key': companyA.adminKey, // Company A internal authentication
    },
    body: JSON.stringify({ status }),
  });

  const body = await resp.json().catch(() => ({}));
  console.log(`HTTP ${resp.status}`);
  console.log(JSON.stringify(body, null, 2));
  process.exit(resp.ok ? 0 : 1);
}

main().catch((err) => {
  console.error('Request failed:', err.message);
  process.exit(1);
});
