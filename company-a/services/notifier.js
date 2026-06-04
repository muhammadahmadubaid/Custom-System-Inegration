'use strict';

const crypto = require('crypto');
const { platforms } = require('../../config');

/** Compute the HMAC-SHA256 signature of a raw body string. */
function sign(secret, rawBody) {
  return crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
}


async function notifyOwningPlatform(order) {
  const platform = platforms.find((p) => p.platformId === order.platformId);
  if (!platform) {
    return { delivered: false, detail: `No platform registered for "${order.platformId}"` };
  }

  const payload = {
    companyAOrderId: order._id.toString(),
    externalOrderId: order.externalOrderId,
    status: order.status,
    updatedAt: order.updatedAt,
  };
  const rawBody = JSON.stringify(payload);
  const signature = sign(platform.webhookSecret, rawBody);

  try {
    const resp = await fetch(platform.callbackUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-platform-id': platform.platformId,
        'x-signature': signature,
      },
      body: rawBody,
    });
    const detail = `${platform.name} <- ${platform.callbackUrl} responded ${resp.status}`;
    console.log(`[notifier] ${detail}`);
    return { delivered: resp.ok, detail };
  } catch (err) {
    const detail = `Failed to reach ${platform.name} at ${platform.callbackUrl}: ${err.message}`;
    console.log(`[notifier] ${detail}`);
    return { delivered: false, detail };
  }
}

module.exports = { notifyOwningPlatform, sign };
