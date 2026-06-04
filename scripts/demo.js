'use strict';

const crypto = require('crypto');
const { companyA, companyB } = require('../config');
const C_API_KEY = 'PLATFORM-C-API-KEY-def456';

const A = companyA.baseUrl;
const B = companyB.baseUrl;

const log = (...a) => console.log(...a);
const hr = (t) => log(`\n${'='.repeat(70)}\n${t}\n${'='.repeat(70)}`);

async function j(resp) {
  const body = await resp.json().catch(() => ({}));
  return { status: resp.status, body };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForHealth() {
  // Connecting to MongoDB Atlas can take 10-20s on a cold/slow network, so be
  // patient and show progress rather than failing fast.
  for (let i = 0; i < 60; i++) {
    try {
      const [ra, rb] = await Promise.all([fetch(`${A}/health`), fetch(`${B}/health`)]);
      if (ra.ok && rb.ok) {
        if (i > 0) log('\nServices are up.');
        return;
      }
    } catch (_) {}
    process.stdout.write(i === 0 ? 'Waiting for services (DB connect can take ~15s)' : '.');
    await sleep(1000);
  }
  throw new Error(
    '\nServices did not become healthy within 60s. Check the `npm start` terminal ' +
      'for "listening on" lines or a MongoDB connection error.'
  );
}

async function main() {
  await waitForHealth();

  hr('STEP 1 — Company B has local orders (already in its system)');
  let { body: bOrders } = await j(await fetch(`${B}/orders`));
  bOrders.forEach((o) => log(`  ${o.order_id}  [${o.status}]  ${o.product_name} -> ${o.customer_name}`));

  const toSend = bOrders.slice(0, 2);
  if (toSend.length < 2) throw new Error('Expected at least 2 seeded orders in Company B.');

  hr('STEP 2 — Company B dispatches orders to Company A (B -> A, x-api-key)');
  for (const o of toSend) {
    const { status, body } = await j(
      await fetch(`${B}/orders/${o.order_id}/dispatch`, { method: 'POST' })
    );
    log(`  dispatch ${o.order_id}: HTTP ${status} -> companyAOrderId=${body.companyAOrderId}`);
    o.companyAOrderId = body.companyAOrderId;
  }

  hr("STEP 3 — Company A's view (orders are tagged to the owning platform)");
  const adminHeaders = { 'x-admin-key': companyA.adminKey };
  let { body: aOrders } = await j(await fetch(`${A}/api/orders`, { headers: adminHeaders }));
  aOrders.forEach((o) => log(`  ${o._id}  owner=${o.platformId}  ext=${o.externalOrderId}  [${o.status}]`));

  const target = toSend[0];
  hr(`STEP 4 — Company A advances order ${target.order_id} -> in_progress -> delivered`);
  for (const status of ['in_progress', 'delivered']) {
    const { body } = await j(
      await fetch(`${A}/api/orders/${target.companyAOrderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...adminHeaders },
        body: JSON.stringify({ status }),
      })
    );
    log(`  set ${status}: notification -> ${body.notification?.detail}`);
    await sleep(200);
  }

  hr('STEP 5 — The update reflected automatically on Company B');
  let { body: reflected } = await j(await fetch(`${B}/orders/${target.order_id}`));
  log(`  ${reflected.order_id} is now [${reflected.status}]  (was 'pending')`);

  hr('STEP 6 — Tenant isolation: a Company C order must NOT reach Company B');
  const cExtId = 'C-' + crypto.randomBytes(3).toString('hex').toUpperCase();
  const { body: cCreated } = await j(
    await fetch(`${A}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': C_API_KEY },
      body: JSON.stringify({
        externalOrderId: cExtId,
        product_name: 'Company C Widget',
        customer_name: 'C Customer',
        customer_phone: '+1-555-0000',
        customer_address: 'Somewhere',
      }),
    })
  );
  log(`  Company C created order ${cExtId} at Company A -> ${cCreated.companyAOrderId}`);
  const { body: cUpdate } = await j(
    await fetch(`${A}/api/orders/${cCreated.companyAOrderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...adminHeaders },
      body: JSON.stringify({ status: 'delivered' }),
    })
  );
  log(`  Company A updated C's order. Webhook target: ${cUpdate.notification?.detail}`);
  log(`  -> Company A routed this to Company C's callback, NOT Company B. (B has no such order.)`);
  const { status: cLookup } = await j(await fetch(`${B}/orders/${cExtId}`));
  log(`  Lookup of ${cExtId} on Company B: HTTP ${cLookup} (404 = correctly absent)`);

  hr('STEP 7 — Security: forged webhook (bad signature) is rejected by Company B');
  const forgePayload = JSON.stringify({ companyAOrderId: target.companyAOrderId, status: 'pending' });
  const { status: forgeStatus, body: forgeBody } = await j(
    await fetch(`${B}${companyB.callbackPath}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-signature': 'deadbeef', 'x-platform-id': 'company-b' },
      body: forgePayload,
    })
  );
  log(`  forged webhook: HTTP ${forgeStatus} -> ${forgeBody.error}`);

  hr("STEP 8 — Security: validly-signed update for a NEVER-sent order is rejected");
  const fakeId = new Array(24).fill('a').join(''); // valid-looking ObjectId, never dispatched
  const fakePayload = JSON.stringify({ companyAOrderId: fakeId, status: 'delivered' });
  const goodSig = crypto.createHmac('sha256', companyB.webhookSecret).update(fakePayload).digest('hex');
  const { status: rejStatus, body: rejBody } = await j(
    await fetch(`${B}${companyB.callbackPath}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-signature': goodSig, 'x-platform-id': 'company-b' },
      body: fakePayload,
    })
  );
  log(`  signed-but-unknown order: HTTP ${rejStatus} -> ${rejBody.error}`);

  hr('DEMO COMPLETE — all requirements exercised');
}

main().catch((err) => {
  console.error('\nDemo failed:', err.message);
  process.exit(1);
});
