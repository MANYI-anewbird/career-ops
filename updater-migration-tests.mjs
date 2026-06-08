#!/usr/bin/env node

/**
 * updater-migration-tests.mjs — source-level safety checks for update-system.
 *
 * Protects cross-version migrations where an older installed updater must fetch
 * newly introduced system paths without touching user data.
 */

import { readFileSync } from 'fs';

const source = readFileSync('update-system.mjs', 'utf-8');
let passed = 0;
let failed = 0;

function pass(message) {
  console.log(`PASS ${message}`);
  passed++;
}

function fail(message) {
  console.error(`FAIL ${message}`);
  failed++;
}

function extractArray(name) {
  const match = source.match(new RegExp(`const\\s+${name}\\s*=\\s*\\[([\\s\\S]*?)\\];`));
  if (!match) {
    fail(`${name} array exists`);
    return [];
  }
  pass(`${name} array exists`);
  return Array.from(match[1].matchAll(/'([^']+)'/g), (entry) => entry[1]);
}

const systemPaths = extractArray('SYSTEM_PATHS');
const userPaths = extractArray('USER_PATHS');
const bootstrapPaths = extractArray('BOOTSTRAP_PATHS');

const requiredSystemPaths = [
  'modes/followup.md',
  'modes/interview-prep.md',
  'modes/patterns.md',
  'modes/update.md',
  'modes/tr/',
  'modes/ua/',
  '.claude-plugin/',
  '.opencode/commands/',
  '.qwen/',
  'SECURITY.md',
  'SUPPORT.md',
  'TRADEMARK.md',
  'README.ja.md',
  'README.ua.md',
  'package-lock.json',
];

const requiredBootstrapPaths = [
  '.agents/',
  '.claude-plugin/',
  '.opencode/commands/',
  '.qwen/',
  'providers/',
  'liveness-browser.mjs',
  'modes/followup.md',
  'modes/interview-prep.md',
  'modes/update.md',
];

for (const path of requiredSystemPaths) {
  if (systemPaths.includes(path)) pass(`SYSTEM_PATHS covers ${path}`);
  else fail(`SYSTEM_PATHS missing ${path}`);
}

for (const path of requiredBootstrapPaths) {
  if (bootstrapPaths.includes(path)) pass(`BOOTSTRAP_PATHS covers ${path}`);
  else fail(`BOOTSTRAP_PATHS missing ${path}`);
}

const bootstrapStart = source.indexOf('for (const path of BOOTSTRAP_PATHS)');
const systemLoopStart = source.indexOf('for (const path of SYSTEM_PATHS)', bootstrapStart + 1);
const bootstrapLoop = bootstrapStart >= 0 && systemLoopStart > bootstrapStart
  ? source.slice(bootstrapStart, systemLoopStart)
  : '';
if (!bootstrapLoop) {
  fail('BOOTSTRAP_PATHS loop appears before SYSTEM_PATHS loop');
} else if (bootstrapLoop.includes('SYSTEM_PATHS.includes(path)')) {
  fail('bootstrap loop must not skip paths already present in current SYSTEM_PATHS');
} else {
  pass('bootstrap loop does not short-circuit known paths');
}

for (const userPath of ['cv.md', 'config/profile.yml', 'modes/_profile.md', 'portals.yml', 'data/', 'reports/']) {
  if (userPaths.includes(userPath)) pass(`USER_PATHS protects ${userPath}`);
  else fail(`USER_PATHS missing ${userPath}`);
}

if (failed > 0) {
  console.error(`\n${passed} passed, ${failed} failed`);
  process.exit(1);
}

console.log(`\n${passed} passed, ${failed} failed`);
