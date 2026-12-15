import { spawn } from 'child_process';
import { createServer } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../server/src/config/env.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const serverDirectory = path.join(root, 'server');
const clientDirectory = path.join(root, 'client');
const viteCli = path.join(clientDirectory, 'node_modules', 'vite', 'bin', 'vite.js');

function assertPortAvailable(port) {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(port, () => {
      probe.close((error) => (error ? reject(error) : resolve()));
    });
  });
}

async function isHealGenServerRunning(port) {
  let response;
  try {
    response = await fetch(`http://127.0.0.1:${port}/api/health`, {
      signal: AbortSignal.timeout(2000),
    });
  } catch (error) {
    if (error.cause?.code === 'ECONNREFUSED' || error.name === 'TimeoutError') {
      return false;
    }
    throw error;
  }

  if (!response.ok) return false;

  let health;
  try {
    health = await response.json();
  } catch (error) {
    if (error instanceof SyntaxError) return false;
    throw error;
  }

  return (
    health !== null &&
    typeof health === 'object' &&
    health.status === 'ok' &&
    health.service === 'HEALGEN Healthcare Education Assistant API'
  );
}

async function start() {
  let startServer = true;
  try {
    await assertPortAvailable(config.port);
  } catch (error) {
    if (error.code === 'EADDRINUSE') {
      const existingServer = await isHealGenServerRunning(config.port);
      if (!existingServer) {
        console.error(
          `Cannot start the HealGen server: port ${config.port} is in use by a service that is not the HealGen API. Stop that process or set PORT to another available port.`
        );
        process.exitCode = 1;
        return;
      }
      startServer = false;
      console.log(`Using the existing HealGen API on http://localhost:${config.port}`);
    } else {
      throw error;
    }
  }

  const processes = [
    ...(startServer
      ? [
          spawn(process.execPath, ['--watch-path=src', 'src/server.js'], {
            cwd: serverDirectory,
            stdio: 'inherit',
          }),
        ]
      : []),
    spawn(process.execPath, [viteCli], {
      cwd: clientDirectory,
      stdio: 'inherit',
    }),
  ];

  let shuttingDown = false;
  let exitCode = 0;

  function shutdown(code, signal = 'SIGTERM') {
    if (shuttingDown) return;
    shuttingDown = true;
    exitCode = code;

    for (const child of processes) {
      if (child.exitCode === null && child.signalCode === null) {
        child.kill(signal);
      }
    }
  }

  process.on('SIGINT', () => shutdown(0, 'SIGINT'));
  process.on('SIGTERM', () => shutdown(0, 'SIGTERM'));

  for (const child of processes) {
    child.on('error', (error) => {
      console.error(`Failed to start a development process: ${error.message}`);
      shutdown(1);
    });

    child.on('exit', (code) => {
      if (!shuttingDown) {
        if (code !== 0) {
          console.error(`Development process exited with code ${code}`);
        }
        shutdown(code ?? 1);
      }

      if (
        processes.every(
          (process) => process.exitCode !== null || process.signalCode !== null
        )
      ) {
        process.exitCode = exitCode;
      }
    });
  }
}

await start();
