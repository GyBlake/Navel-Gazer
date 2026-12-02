#!/usr/bin/env node
import { serveCliAnythingBridge } from '../src/cli-anything-bridge.mjs';

const args = process.argv.slice(2);
const configIndex = args.indexOf('--config');
if (configIndex < 0 || !args[configIndex + 1] || args.length !== 2) {
  process.stderr.write('Usage: nexus-cli-anything-bridge --config <absolute-config-path>\n');
  process.exitCode = 2;
} else {
  try {
    await serveCliAnythingBridge({ configPath:args[configIndex + 1] });
  } catch (error) {
    process.stderr.write(String(error?.message ?? 'CLI-Anything bridge failed') + '\n');
    process.exitCode = 1;
  }
}
