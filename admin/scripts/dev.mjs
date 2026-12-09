import { spawn, execSync } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const restaurantRoot = path.resolve(projectRoot, '..');
const artisanPath = path.resolve(restaurantRoot, 'backend', 'artisan');
const viteBin = path.resolve(projectRoot, 'node_modules', 'vite', 'bin', 'vite.js');

const COLOR = {
  reset: '\x1b[0m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
};

function log(prefix, color, message) {
  const lines = String(message).split(/\r?\n/);
  for (const line of lines) {
    if (line.trim().length > 0) {
      console.log(`${color}${prefix}${COLOR.reset} ${line}`);
    }
  }
}

function checkPort(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(800);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true); // port is in use
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => {
      resolve(false); // port is free
    });
    socket.connect(port, host);
  });
}

function killProcessTree(pid) {
  try {
    if (process.platform === 'win32') {
      execSync(`taskkill /pid ${pid} /T /F`, { stdio: 'ignore' });
    } else {
      process.kill(-pid, 'SIGTERM');
    }
  } catch {
    // Process might already be terminated
  }
}

async function start() {
  console.log(`\n${COLOR.bold}${COLOR.green}=== Starting Restaurant Admin (Frontend + Backend) ===${COLOR.reset}\n`);

  let phpProcess = null;
  const isBackendRunning = await checkPort(8000);

  if (isBackendRunning) {
    log('[Backend]', COLOR.magenta, 'Laravel API is already running on http://127.0.0.1:8000 (reusing active instance)');
  } else {
    log('[Backend]', COLOR.magenta, `Starting Laravel server via artisan (${artisanPath})...`);
    phpProcess = spawn(
      'php',
      ['-d', 'max_execution_time=0', artisanPath, 'serve', '--host=127.0.0.1', '--port=8000'],
      {
        cwd: path.resolve(restaurantRoot, 'backend'),
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );

    phpProcess.stdout.on('data', (chunk) => {
      log('[Backend]', COLOR.magenta, chunk.toString());
    });

    phpProcess.stderr.on('data', (chunk) => {
      log('[Backend]', COLOR.yellow, chunk.toString());
    });

    phpProcess.on('exit', (code) => {
      if (code !== 0 && code !== null) {
        log('[Backend]', COLOR.yellow, `Backend exited with code ${code}`);
      }
    });
  }

  log('[Frontend]', COLOR.cyan, 'Starting Vite dev server on port 8080...');
  const viteProcess = spawn(
    process.execPath,
    [viteBin, 'dev', '--port', '8080'],
    {
      cwd: projectRoot,
      stdio: [process.stdin.isTTY ? 'inherit' : 'ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        FORCE_COLOR: '1',
      },
    }
  );

  viteProcess.stdout.on('data', (chunk) => {
    log('[Frontend]', COLOR.cyan, chunk.toString());
  });

  viteProcess.stderr.on('data', (chunk) => {
    log('[Frontend]', COLOR.yellow, chunk.toString());
  });

  function cleanExit() {
    if (phpProcess && phpProcess.pid) {
      log('[System]', COLOR.dim, 'Shutting down backend server...');
      killProcessTree(phpProcess.pid);
    }
    if (viteProcess && viteProcess.pid) {
      killProcessTree(viteProcess.pid);
    }
    process.exit(0);
  }

  process.on('SIGINT', cleanExit);
  process.on('SIGTERM', cleanExit);
  process.on('exit', cleanExit);

  viteProcess.on('exit', (code) => {
    cleanExit();
    process.exit(code ?? 0);
  });
}

start().catch((err) => {
  console.error('Failed to start development servers:', err);
  process.exit(1);
});
