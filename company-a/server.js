'use strict';

const express = require('express');
const { connect } = require('../shared/db');
const { companyA } = require('../config');
const routes = require('./routes');

async function main() {
  await connect(companyA.dbName);

  const app = express();
  app.use(express.json());

  app.get('/health', (req, res) => res.json({ service: 'company-a-delivery', ok: true }));
  app.use(routes);

  app.listen(companyA.port, () => {
    console.log(`[company-a] Delivery system listening on ${companyA.baseUrl}`);
  });
}

main().catch((err) => {
  console.error('[company-a] failed to start:', err);
  process.exit(1);
});
