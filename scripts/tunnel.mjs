import { spawn, spawnSync } from 'node:child_process';
import {
  chmodSync,
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const TOOLS_DIR = path.join(ROOT, 'tools');
const IS_WINDOWS = process.platform === 'win32';
const LOCAL_BINARY = path.join(TOOLS_DIR, IS_WINDOWS ? 'cloudflared.exe' : 'cloudflared');
const URL_FILE = path.join(ROOT, '.tunnel-url.txt');

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return {};
  const result = {};
  try {
    const text = readFileSync(filePath, 'utf8');
    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      let value = line.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      result[key] = value;
    }
  } catch {
    // Ignore unreadable env files.
  }
  return result;
}

const rootEnv = loadEnvFile(path.join(ROOT, '.env'));
const serverEnv = loadEnvFile(path.join(ROOT, 'server', '.env'));

function envValue(key) {
  return (process.env[key] || rootEnv[key] || serverEnv[key] || '').trim();
}

const TARGET = envValue('TUNNEL_TARGET') || 'http://localhost:5173';
const TOKEN = envValue('CLOUDFLARE_TUNNEL_TOKEN');

function resolveFromPath() {
  const lookup = IS_WINDOWS ? 'where' : 'which';
  const result = spawnSync(lookup, ['cloudflared'], {
    encoding: 'utf8',
    shell: IS_WINDOWS,
  });
  if (result.status !== 0 || !result.stdout) return '';
  const lines = result.stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  // Prefer a real executable over npm's .cmd/.ps1 shims.
  return lines.find((line) => !/\.(cmd|ps1|bat)$/i.test(line)) || lines[0] || '';
}

function findCloudflared() {
  const candidates = [
    envValue('CLOUDFLARED_PATH'),
    LOCAL_BINARY,
    IS_WINDOWS && process.env.APPDATA
      ? path.join(
          process.env.APPDATA,
          'npm',
          'node_modules',
          'cloudflared',
          'bin',
          'cloudflared.exe'
        )
      : '',
    IS_WINDOWS && process.env.LOCALAPPDATA
      ? path.join(process.env.LOCALAPPDATA, 'cloudflared', 'cloudflared.exe')
      : '',
    '/usr/local/bin/cloudflared',
    '/usr/bin/cloudflared',
    '/opt/homebrew/bin/cloudflared',
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (candidate && existsSync(candidate)) return candidate;
  }

  return resolveFromPath();
}

function downloadUrl() {
  const arch = process.arch === 'arm64' ? 'arm64' : 'amd64';
  if (IS_WINDOWS) {
    return `https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-${arch}.exe`;
  }
  if (process.platform === 'linux') {
    return `https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-${arch}`;
  }
  return '';
}

async function downloadCloudflared() {
  const url = downloadUrl();
  if (!url) {
    throw new Error(
      'cloudflared is not installed. Install it first (for macOS: brew install cloudflared) and rerun npm run tunnel.'
    );
  }

  mkdirSync(TOOLS_DIR, { recursive: true });
  console.log(`[tunnel] cloudflared not found. Downloading from:\n  ${url}`);

  const response = await fetch(url, { redirect: 'follow' });
  if (!response.ok || !response.body) {
    throw new Error(
      `Cloudflared download failed (HTTP ${response.status}). Install it manually from https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/`
    );
  }

  await pipeline(Readable.fromWeb(response.body), createWriteStream(LOCAL_BINARY));
  if (!IS_WINDOWS) chmodSync(LOCAL_BINARY, 0o755);
  console.log(`[tunnel] Saved cloudflared to ${LOCAL_BINARY}`);
  return LOCAL_BINARY;
}

function checkBinary(binary) {
  const isShim = /\.(cmd|ps1|bat)$/i.test(binary);
  const result = spawnSync(binary, ['--version'], {
    encoding: 'utf8',
    shell: isShim && IS_WINDOWS,
  });
  return result.status === 0;
}

function quoteWinArg(value) {
  if (!/[\s"]/u.test(value)) return value;
  return `"${value.replace(/"/g, '\\"')}"`;
}

function spawnCloudflared(binary, args) {
  const isShim = /\.(cmd|ps1|bat)$/i.test(binary);

  if (isShim && IS_WINDOWS) {
    const command = [binary, ...args].map(quoteWinArg).join(' ');
    return spawn(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', command], {
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  }

  return spawn(binary, args, {
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

async function main() {
  let binary = findCloudflared();

  if (!binary) {
    if (process.platform === 'darwin') {
      throw new Error(
        'cloudflared is not installed. Run "brew install cloudflared" (or download it from Cloudflare), then rerun npm run tunnel.'
      );
    }
    binary = await downloadCloudflared();
  }

  if (!checkBinary(binary)) {
    throw new Error(
      `Found "${binary}" but could not run it. Install cloudflared manually and try again.`
    );
  }

  console.log('');
  console.log('  HEALGEN • Cloudflare Tunnel');
  console.log(`  Binary : ${binary}`);
  console.log(`  Target : ${TARGET}`);
  console.log(`  Mode   : ${TOKEN ? 'named tunnel (token)' : 'quick tunnel (temporary public URL)'}`);
  console.log('');

  const args = TOKEN
    ? ['tunnel', 'run', '--token', TOKEN]
    : ['tunnel', '--url', TARGET, '--no-autoupdate'];

  const child = spawnCloudflared(binary, args);
  let publicUrl = '';
  let urlReported = false;

  const handleLine = (line) => {
    const clean = line.replace(/\x1B\[[0-9;]*[A-Za-z]/g, '').trimEnd();
    if (!clean) return;

    const match = clean.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
    if (match && !urlReported) {
      publicUrl = match[0];
      urlReported = true;
      try {
        writeFileSync(URL_FILE, `${publicUrl}\n`, 'utf8');
      } catch {
        // Non-fatal: the URL is still printed below.
      }

      console.log('');
      console.log('  ================================================================');
      console.log('   YOUR PUBLIC HEALGEN URL IS READY');
      console.log(`   ${publicUrl}`);
      console.log('  ================================================================');
      console.log('   Open that link on any device. Keep this terminal running.');
      console.log('   Press Ctrl+C here to close the public tunnel.');
      console.log('');
      return;
    }

    // Keep the useful cloudflared messages, but hide repetitive noise.
    if (/^(\d{4}-\d{2}-\d{2}T|INF|WRN|ERR)/.test(clean) || /error|failed|registered|connection/i.test(clean)) {
      console.log(`[cloudflared] ${clean}`);
    }
  };

  const pipeLines = (stream) => {
    let buffer = '';
    stream.setEncoding('utf8');
    stream.on('data', (chunk) => {
      buffer += chunk;
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) handleLine(line);
    });
    stream.on('end', () => {
      if (buffer) handleLine(buffer);
    });
  };

  pipeLines(child.stdout);
  pipeLines(child.stderr);

  child.on('error', (error) => {
    console.error(`[tunnel] Failed to start cloudflared: ${error.message}`);
    process.exitCode = 1;
  });

  child.on('exit', (code, signal) => {
    if (signal) {
      console.log(`[tunnel] cloudflared stopped (${signal}).`);
    } else if (code !== 0) {
      console.error(`[tunnel] cloudflared exited with code ${code}.`);
      process.exitCode = code || 1;
    } else {
      console.log('[tunnel] cloudflared closed.');
    }
  });

  const shutdown = () => {
    if (!child.killed) child.kill('SIGINT');
    setTimeout(() => process.exit(0), 1200);
    console.log('\n[tunnel] Closing public tunnel...');
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  if (TOKEN) {
    console.log('[tunnel] Named tunnel started. Use the hostname configured in Cloudflare.');
    console.log('[tunnel] Keep this terminal open. Press Ctrl+C to stop.\n');
  }
}

main().catch((error) => {
  console.error(`\n[tunnel] ${error.message}\n`);
  process.exitCode = 1;
});
