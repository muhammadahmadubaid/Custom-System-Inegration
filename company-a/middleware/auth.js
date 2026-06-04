'use strict';

const { companyA, platforms } = require('../../config');


function apiKeyAuth(req, res, next) {
  const apiKey = req.header('x-api-key');
  if (!apiKey) {
    return res.status(401).json({ error: 'Missing x-api-key header' });
  }
  const platform = platforms.find((p) => p.apiKey === apiKey);
  if (!platform) {
    return res.status(403).json({ error: 'Invalid API key' });
  }
  req.platform = platform;
  next();
}


function adminAuth(req, res, next) {
  const key = req.header('x-admin-key');
  if (key !== companyA.adminKey) {
    return res.status(401).json({ error: 'Invalid or missing x-admin-key header' });
  }
  next();
}

module.exports = { apiKeyAuth, adminAuth };
