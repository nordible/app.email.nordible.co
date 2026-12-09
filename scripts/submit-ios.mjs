#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';

function cleanPath(raw) {
  return raw.trim().replace(/^["']|["']$/g, '');
}

function resolveIpaPath(inputPath) {
  const cleaned = cleanPath(inputPath);
  if (!cleaned) return null;

  const resolved = path.resolve(cleaned);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Path not found: ${resolved}`);
  }

  const stat = fs.statSync(resolved);
  if (stat.isDirectory()) {
    const ipas = fs.readdirSync(resolved).filter((f) => f.toLowerCase().endsWith('.ipa'));
    if (ipas.length === 0) {
      throw new Error(`No .ipa file found inside folder: ${resolved}`);
    }
    if (ipas.length > 1) {
      throw new Error(`Multiple .ipa files found in ${resolved}: ${ipas.join(', ')}. Pass the exact file path.`);
    }
    return path.join(resolved, ipas[0]);
  }

  if (!resolved.toLowerCase().endsWith('.ipa')) {
    throw new Error(`Expected a .ipa file, got: ${resolved}`);
  }
  return resolved;
}

let rawInput = process.argv[2];
if (!rawInput) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    rawInput = await rl.question('Path to .ipa file (or extracted GitHub artifact folder): ');
  } finally {
    rl.close();
  }
}

let ipaPath;
try {
  ipaPath = resolveIpaPath(rawInput);
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

if (!ipaPath) {
  console.error('No path provided.');
  process.exit(1);
}

console.log(`Uploading ${ipaPath} to App Store Connect via EAS Submit...`);
const result = spawnSync('npx', ['eas-cli', 'submit', '--platform', 'ios', '--path', ipaPath], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

process.exit(result.status ?? 1);
