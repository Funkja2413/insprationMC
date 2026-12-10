#!/usr/bin/env node
'use strict';

// Uses local configuration only. Never fetches credentials or publishes an app.
const path = require('node:path');
const { spawn } = require('node:child_process');
const dotenv = require('dotenv');

process.chdir(path.resolve(__dirname, '..'));
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });
process.env.MIAODA_LOCAL_DEV = '1';

if (process.env.SUDA_WEBUSER) {
  try {
    JSON.parse(process.env.SUDA_WEBUSER);
  } catch {
    try {
      const value = process.env.SUDA_WEBUSER.replace(/\\"/g, '"');
      JSON.parse(value);
      process.env.SUDA_WEBUSER = value;
    } catch {
      process.stderr.write('Invalid SUDA_WEBUSER. Check your development configuration.\n');
      process.exit(1);
    }
  }
}

const child = spawn(process.execPath, [
  path.resolve(path.dirname(require.resolve('concurrently/package.json')), 'dist/bin/concurrently.js'),
  '--names', 'server,client',
  '--prefix-colors', 'blue,green',
  '--kill-others',
  'npm run dev:server',
  'npm run dev:client',
], { stdio: 'inherit', env: process.env });

child.on('error', (error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
child.on('exit', (code) => { process.exitCode = code ?? 1; });
