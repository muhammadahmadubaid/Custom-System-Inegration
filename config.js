'use strict';

const MONGODB_URI = 'mongodb+srv://ahmadkhan17894_db_user:BH7RZ6mDi0mdqVAQ@cluster0.jq0b0zo.mongodb.net/?appName=Cluster0';
const COMPANY_B_API_KEY = 'PLATFORM-B-API-KEY-abc123';
const COMPANY_B_WEBHOOK_SECRET = 'PLATFORM-B-WEBHOOK-SECRET-xyz';
const COMPANY_C_API_KEY = 'PLATFORM-C-API-KEY-def456';
const COMPANY_C_WEBHOOK_SECRET = 'PLATFORM-C-WEBHOOK-SECRET-uvw';

module.exports = {
  mongoUri: MONGODB_URI,

  // Company A : Delivery system
  companyA: {
    port: 4000,
    dbName: 'company_a_delivery',
    baseUrl: 'http://localhost:4000',
    adminKey: 'A-INTERNAL-ADMIN-KEY',
  },

  // Company B : E-commerce system
  companyB: {
    port: 5000,
    dbName: 'company_b_ecommerce',
    baseUrl: 'http://localhost:5000',
    apiKey: COMPANY_B_API_KEY,
    webhookSecret: COMPANY_B_WEBHOOK_SECRET,
    callbackPath: '/webhooks/company-a/order-status',
  },

  platforms: [
    {
      platformId: 'company-b',
      name: 'Company B',
      apiKey: COMPANY_B_API_KEY,
      webhookSecret: COMPANY_B_WEBHOOK_SECRET,
      callbackUrl: 'http://localhost:5000/webhooks/company-a/order-status',
    },
    {
      platformId: 'company-c',
      name: 'Company C',
      apiKey: COMPANY_C_API_KEY,
      webhookSecret: COMPANY_C_WEBHOOK_SECRET,
      callbackUrl: 'http://localhost:6000/webhooks/company-a/order-status',
    },
  ],
};
