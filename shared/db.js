'use strict';

const mongoose = require('mongoose');
const { mongoUri } = require('../config');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect(dbName, { retries = 5, delayMs = 3000 } = {}) {
  mongoose.set('strictQuery', true);
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await mongoose.connect(mongoUri, { dbName, serverSelectionTimeoutMS: 10000 });
      console.log(`[db] connected to "${dbName}"`);
      return mongoose.connection;
    } catch (err) {
      const last = attempt === retries;
      console.warn(`[db] connect attempt ${attempt}/${retries} failed: ${err.message}`);
      if (last) throw err;
      await sleep(delayMs);
    }
  }
}

module.exports = { connect };
