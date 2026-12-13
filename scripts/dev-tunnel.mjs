import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const env = { ...process.env, VITE_TUNNEL: 'true' };

let tunnel = null;
let shuttingDown = false;

const dev = spawn(process.execPath, [path.join(ROOT, 'scripts', 'dev.mjs')], {
  cwd: ROOT,
  env,
  stdio: 'inherit',
});

// Give the dev servers a head start. cloudflared retries on its own anyway.
const tunnelTimer = setTimeout(() => {
  if (shuttingDown) return;
  tunnel = spawn(process.execPath, [path.join(ROOT, 'scripts', 'tunnel.mjs')], {
    cwd: ROOT,
    env,
    stdio: 'inherit',
  });
  tunnel.on('exit', (code) => {
    if (!shuttingDown && code) {
      console.error(`[dev:tunnel] Tunnel exited with code ${code}. Dev servers are still running.`);
    }
  });
}, 2500);

function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  clearTimeout(tunnelTimer);
  for (const child of [tunnel, dev]) {
    if (child && !child.killed) {
      child.kill(signal);
    }
  }
  setTimeout(() => process.exit(0), 1200);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

dev.on('exit', (code) => {
  if (!shuttingDown) {
    console.log(`[dev:tunnel] Dev servers exited with code ${code ?? 0}.`);
    shutdown('SIGTERM');
  }
});
