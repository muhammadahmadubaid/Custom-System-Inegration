'use strict';

const express = require('express');
const { connect } = require('../shared/db');
const { companyB } = require('../config');
const routes = require('./routes');
const { seedOrders } = require('./seedOrders');

async function main() {
  await connect(companyB.dbName);
  await seedOrders(5);

  const app = express();
  app.use(
    express.json({
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );

  app.get('/health', (req, res) => res.json({ service: 'company-b-ecommerce', ok: true }));
  app.use(routes);

  app.listen(companyB.port, () => {
    console.log(`[company-b] E-commerce system listening on ${companyB.baseUrl}`);
  });
}

main().catch((err) => {
  console.error('[company-b] failed to start:', err);
  process.exit(1);
});
