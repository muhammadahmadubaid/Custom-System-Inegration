'use strict';

const { spawn } = require('child_process');
const path = require('path');

function start(name, file) {
  const child = spawn(process.execPath, [path.join(__dirname, file)], {
    stdio: 'inherit',
    env: process.env,
  });
  child.on('exit', (code) => console.log(`[launcher] ${name} exited with code ${code}`));
  return child;
}

const a = start('company-a', 'company-a/server.js');
const b = start('company-b', 'company-b/server.js');

function shutdown() {
  a.kill('SIGINT');
  b.kill('SIGINT');
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
