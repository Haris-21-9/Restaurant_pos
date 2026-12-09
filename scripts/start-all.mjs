import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function loadRootEnv() {
  const envPath = path.join(rootDir, '.env');
  const loaded = {};
  if (!fs.existsSync(envPath)) return loaded;
  for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    loaded[key] = val;
  }
  return loaded;
}

const ROOT_ENV = loadRootEnv();

const SERVICES = [
  {
    name: 'backend',
    label: 'Backend API',
    port: 8000,
    url: 'http://127.0.0.1:8000',
    cwd: path.join(rootDir, 'backend'),
    cmd: 'php',
    args: ['-d', 'max_execution_time=0', '-d', 'memory_limit=512M', 'artisan', 'serve', '--host=127.0.0.1', '--port=8000'],
    color: '\x1b[35m',
  },
  {
    name: 'admin',
    label: 'Admin Dashboard',
    port: 8080,
    url: 'http://localhost:8080',
    cwd: path.join(rootDir, 'admin'),
    cmd: process.platform === 'win32' ? 'npm.cmd' : 'npm',
    args: ['run', 'dev:frontend'],
    color: '\x1b[36m',
  },
  {
    name: 'delivery',
    label: 'Delivery Terminal',
    port: 3002,
    url: 'http://localhost:3002',
    cwd: path.join(rootDir, 'delivery'),
    cmd: process.platform === 'win32' ? 'npm.cmd' : 'npm',
    args: ['run', 'dev'],
    color: '\x1b[34m',
  },
  {
    name: 'kitchen',
    label: 'Kitchen (KDS)',
    port: 3001,
    url: 'http://localhost:3001',
    cwd: path.join(rootDir, 'Kitchen'),
    cmd: process.platform === 'win32' ? 'npm.cmd' : 'npm',
    args: ['run', 'dev'],
    color: '\x1b[33m',
  },
  {
    name: 'login',
    label: 'Login Gateway',
    port: 3005,
    url: 'http://localhost:3005',
    cwd: path.join(rootDir, 'login'),
    cmd: process.platform === 'win32' ? 'npm.cmd' : 'npm',
    args: ['run', 'dev'],
    color: '\x1b[32m',
  },
  {
    name: 'manager',
    label: 'Manager Console',
    port: 3010,
    url: 'http://localhost:3010',
    cwd: path.join(rootDir, 'manager'),
    cmd: process.platform === 'win32' ? 'npm.cmd' : 'npm',
    args: ['run', 'dev'],
    color: '\x1b[95m',
  },
  {
    name: 'pos',
    label: 'POS Terminal',
    port: 3000,
    url: 'http://localhost:3000',
    cwd: path.join(rootDir, 'pos'),
    cmd: process.platform === 'win32' ? 'npm.cmd' : 'npm',
    args: ['run', 'dev'],
    color: '\x1b[92m',
  },
];

const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const children = [];

function checkPort(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(600);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => resolve(false));
    socket.connect(port, host);
  });
}

function logLines(prefix, color, data) {
  const lines = String(data).split(/\r?\n/);
  for (const line of lines) {
    if (line.trim()) {
      console.log(`${color}[${prefix}]${RESET} ${line}`);
    }
  }
}

function killProcessTree(pid) {
  try {
    if (process.platform === 'win32') {
      execSync(`taskkill /pid ${pid} /T /F`, { stdio: 'ignore' });
    } else {
      process.kill(-pid, 'SIGTERM');
    }
  } catch {
    // Already exited
  }
}

let isShuttingDown = false;
function shutdown() {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`\n${BOLD}Shutting down all Restaurant terminals and backend...${RESET}`);
  for (const child of children) {
    if (child.pid) killProcessTree(child.pid);
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

async function startService(svc) {
  const alreadyOpen = await checkPort(svc.port);
  if (alreadyOpen) {
    logLines(svc.name, svc.color, `${svc.label} already running at ${svc.url} (reusing)`);
    return;
  }

  logLines(svc.name, svc.color, `Starting ${svc.label} on ${svc.url}...`);
  const child = spawn(svc.cmd, svc.args, {
    cwd: svc.cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
    env: {
      ...ROOT_ENV,
      ...process.env,
      FORCE_COLOR: '1',
    },
  });

  children.push(child);
  child.stdout.on('data', (chunk) => logLines(svc.name, svc.color, chunk));
  child.stderr.on('data', (chunk) => logLines(svc.name, svc.color, chunk));
  child.on('exit', (code) => {
    if (!isShuttingDown && code !== 0 && code !== null) {
      logLines(svc.name, svc.color, `Exited with code ${code}`);
    }
  });
}

async function main() {
  console.log(`\n${BOLD}================================================================`);
  console.log('   RESTAURANT UNIFIED PLATFORM (1 BACKEND + 6 TERMINALS)');
  console.log('================================================================');
  for (const svc of SERVICES) {
    console.log(`  - ${svc.label.padEnd(20)} ${svc.url}`);
  }
  console.log(`================================================================${RESET}\n`);

  // Start backend first so terminals can connect immediately
  await startService(SERVICES[0]);
  await new Promise((r) => setTimeout(r, 1500));

  // Start all 6 terminals in parallel
  await Promise.all(SERVICES.slice(1).map((svc) => startService(svc)));
}

main().catch((err) => {
  console.error('Launcher error:', err);
  shutdown();
});
