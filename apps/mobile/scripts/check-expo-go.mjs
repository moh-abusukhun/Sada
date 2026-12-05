#!/usr/bin/env node
/**
 * Sada must run in Expo Go (owner's decision, 5 Dec 2026), which only contains
 * the native modules bundled with it. This fails if a runtime dependency ships
 * native code that is not in the SDK's bundled-module list.
 * Version alignment is checked separately by `expo install --check`.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(root, 'package.json'));
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const bundled = require('expo/bundledNativeModules.json');

// In the bundled list but not part of the Expo Go app itself.
const NOT_IN_EXPO_GO = new Set(['expo-dev-client', 'expo-dev-launcher', 'expo-dev-menu', 'expo-updates']);

function packageDir(name) {
  return dirname(require.resolve(`${name}/package.json`));
}

function hasNativeCode(dir) {
  if (existsSync(join(dir, 'expo-module.config.json'))) return true;
  if (existsSync(join(dir, 'ios')) || existsSync(join(dir, 'android'))) return true;
  return readdirSync(dir).some((f) => f.endsWith('.podspec'));
}

const problems = [];
for (const name of Object.keys(pkg.dependencies ?? {})) {
  const dir = packageDir(name);
  if (!hasNativeCode(dir)) continue;
  if (NOT_IN_EXPO_GO.has(name)) problems.push(`${name} is not available in Expo Go`);
  else if (!(name in bundled) && name !== 'expo' && name !== 'react-native')
    problems.push(`${name} has native code that Expo Go does not include`);
}

if (problems.length) {
  console.error('Not Expo Go compatible:\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log(`Expo Go check passed (${Object.keys(pkg.dependencies ?? {}).length} dependencies).`);
