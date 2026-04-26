#!/usr/bin/env node

const fs = require('fs');

const required = ['node'];
const optionalEnv = ['SEC_USER_AGENT_EMAIL'];

function hasCommand(cmd) {
  try {
    const { execSync } = require('child_process');
    execSync(`${cmd} --version`, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

const missing = required.filter((c) => !hasCommand(c));
if (missing.length) {
  console.error(`Missing required tools: ${missing.join(', ')}`);
  process.exit(1);
}

const hasVercel = hasCommand('vercel');
if (!hasVercel) {
  console.warn('Warning: vercel CLI not found. Install with: npm i -g vercel');
}

const envPath = '.env.local';
if (!fs.existsSync(envPath)) {
  console.warn('Warning: .env.local not found. Copy from .env.example for SEC User-Agent customization.');
}

for (const key of optionalEnv) {
  if (!process.env[key]) {
    console.warn(`Tip: ${key} is not set. SEC recommends contact info in User-Agent headers.`);
  }
}

console.log('Preflight checks completed.');
