import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const rootEnvPath = path.join(rootDir, '.env');

function parseEnv(content) {
  const vars = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    vars[key] = val;
  }
  return vars;
}

function formatEnvValue(val) {
  const s = String(val ?? '');
  return /\s/.test(s) ? `"${s}"` : s;
}

function writeTargetEnv(relPath, header, entries) {
  const lines = [`# ${header}`];
  for (const [k, v] of Object.entries(entries)) {
    lines.push(`${k}=${formatEnvValue(v)}`);
  }
  fs.writeFileSync(path.join(rootDir, relPath), lines.join('\n') + '\n', 'utf8');
}

if (!fs.existsSync(rootEnvPath)) {
  console.error('Missing root .env file at:', rootEnvPath);
  process.exit(1);
}

const v = parseEnv(fs.readFileSync(rootEnvPath, 'utf8'));
const backendUrl = (v.BACKEND_URL || v.APP_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
const backendApi = (v.LARAVEL_API_BASE_URL || `${backendUrl}/api`).replace(/\/+$/, '');
const adminUrl = (v.ADMIN_URL || 'http://localhost:8080').replace(/\/+$/, '');
const deliveryUrl = (v.DELIVERY_URL || 'http://localhost:3002').replace(/\/+$/, '');
const kitchenUrl = (v.KITCHEN_URL || 'http://localhost:3001').replace(/\/+$/, '');
const loginUrl = (v.LOGIN_URL || 'http://localhost:3005').replace(/\/+$/, '');
const managerUrl = (v.MANAGER_URL || 'http://localhost:3010').replace(/\/+$/, '');
const posUrl = (v.POS_URL || 'http://localhost:3000').replace(/\/+$/, '');

// Sync backend/.env
writeTargetEnv('backend/.env', 'Auto-synced from root .env (npm run env:sync)', {
  APP_NAME: v.APP_NAME || 'Laravel',
  APP_ENV: v.APP_ENV || 'local',
  APP_KEY: v.APP_KEY || '',
  APP_DEBUG: v.APP_DEBUG || 'true',
  APP_TIMEZONE: v.APP_TIMEZONE || 'UTC',
  APP_URL: backendUrl,
  FRONTEND_URL: adminUrl,
  ADMIN_URL: adminUrl,
  DELIVERY_URL: deliveryUrl,
  KITCHEN_URL: kitchenUrl,
  LOGIN_URL: loginUrl,
  MANAGER_URL: managerUrl,
  POS_URL: posUrl,
  CORS_ALLOWED_ORIGINS: v.CORS_ALLOWED_ORIGINS || `${adminUrl},${deliveryUrl},${kitchenUrl},${loginUrl},${managerUrl},${posUrl}`,
  SANCTUM_STATEFUL_DOMAINS: v.SANCTUM_STATEFUL_DOMAINS || '',
  APP_LOCALE: v.APP_LOCALE || 'en',
  APP_FALLBACK_LOCALE: v.APP_FALLBACK_LOCALE || 'en',
  APP_FAKER_LOCALE: v.APP_FAKER_LOCALE || 'en_US',
  BCRYPT_ROUNDS: v.BCRYPT_ROUNDS || '12',
  LOG_CHANNEL: v.LOG_CHANNEL || 'stack',
  LOG_STACK: v.LOG_STACK || 'single',
  LOG_LEVEL: v.LOG_LEVEL || 'debug',
  DB_CONNECTION: v.DB_CONNECTION || 'pgsql',
  DB_HOST: v.DB_HOST || '',
  DB_PORT: v.DB_PORT || '5432',
  DB_DATABASE: v.DB_DATABASE || 'postgres',
  DB_USERNAME: v.DB_USERNAME || '',
  DB_PASSWORD: v.DB_PASSWORD || '',
  DB_SSLMODE: v.DB_SSLMODE || 'require',
  DB_SCHEMA: v.DB_SCHEMA || 'public',
  SESSION_DRIVER: v.SESSION_DRIVER || 'database',
  SESSION_LIFETIME: v.SESSION_LIFETIME || '120',
  BROADCAST_CONNECTION: 'log',
  FILESYSTEM_DISK: v.FILESYSTEM_DISK || 'local',
  QUEUE_CONNECTION: v.QUEUE_CONNECTION || 'database',
  CACHE_STORE: v.CACHE_STORE || 'file',
});

// Sync admin/.env
writeTargetEnv('admin/.env', 'Auto-synced from root .env (npm run env:sync)', {
  PORT: '8080',
  VITE_PORT: '8080',
  VITE_API_BASE_URL: backendApi,
  VITE_LOGIN_URL: loginUrl,
  VITE_POS_URL: posUrl,
  VITE_KITCHEN_URL: kitchenUrl,
  VITE_KDS_URL: kitchenUrl,
  VITE_DELIVERY_URL: deliveryUrl,
  VITE_MANAGER_URL: managerUrl,
  VITE_MANAGER_TERMINAL_URL: managerUrl,
  VITE_MANAGER_API_URL: `${managerUrl}/api`,
  VITE_SUPABASE_URL: v.VITE_SUPABASE_URL || v.NEXT_PUBLIC_SUPABASE_URL || '',
  VITE_SUPABASE_PUBLISHABLE_KEY: v.VITE_SUPABASE_PUBLISHABLE_KEY || v.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '',
  NEXT_PUBLIC_SUPABASE_URL: v.NEXT_PUBLIC_SUPABASE_URL || '',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: v.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '',
});

// Sync delivery/.env.local
writeTargetEnv('delivery/.env.local', 'Auto-synced from root .env (npm run env:sync)', {
  PORT: '3002',
  NEXT_PUBLIC_BACKEND_URL: backendUrl,
  NEXT_PUBLIC_API_BASE_URL: backendApi,
  NEXT_PUBLIC_LOGIN_URL: loginUrl,
  NEXT_PUBLIC_POS_URL: posUrl,
  NEXT_PUBLIC_SUPABASE_URL: v.NEXT_PUBLIC_SUPABASE_URL || '',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: v.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: v.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
});

// Sync Kitchen/.env.local
writeTargetEnv('Kitchen/.env.local', 'Auto-synced from root .env (npm run env:sync)', {
  PORT: '3001',
  VITE_API_BASE_URL: backendApi,
  NEXT_PUBLIC_API_BASE_URL: backendApi,
  NEXT_PUBLIC_ADMIN_URL: adminUrl,
  NEXT_PUBLIC_POS_URL: posUrl,
  NEXT_PUBLIC_KDS_URL: kitchenUrl,
  NEXT_PUBLIC_LOGIN_URL: loginUrl,
  NEXT_PUBLIC_MANAGER_URL: managerUrl,
  NEXT_PUBLIC_SUPABASE_URL: v.NEXT_PUBLIC_SUPABASE_URL || '',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: v.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: v.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
});

// Sync login/.env.local
writeTargetEnv('login/.env.local', 'Auto-synced from root .env (npm run env:sync)', {
  PORT: '3005',
  VITE_API_BASE_URL: '/api',
  NEXT_PUBLIC_API_BASE_URL: '/api',
  NEXT_PUBLIC_SETTINGS_API: '/api/settings',
  NEXT_PUBLIC_BACKEND_URL: backendUrl,
  BACKEND_SETTINGS_API: `${backendApi}/settings`,
  BACKEND_LOGIN_API: `${backendApi}/login`,
  NEXT_PUBLIC_ADMIN_URL: adminUrl,
  NEXT_PUBLIC_POS_URL: posUrl,
  NEXT_PUBLIC_KDS_URL: kitchenUrl,
  NEXT_PUBLIC_DELIVERY_URL: deliveryUrl,
  NEXT_PUBLIC_MANAGER_URL: managerUrl,
  NEXT_PUBLIC_SUPABASE_URL: v.NEXT_PUBLIC_SUPABASE_URL || '',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: v.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: v.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
});

// Sync manager/.env.local
writeTargetEnv('manager/.env.local', 'Auto-synced from root .env (npm run env:sync)', {
  PORT: '3010',
  NEXT_PUBLIC_BACKEND_URL: backendUrl,
  NEXT_PUBLIC_API_BASE_URL: backendApi,
  NEXT_PUBLIC_BACKEND_API_URL: backendApi,
  NEXT_PUBLIC_ADMIN_URL: adminUrl,
  NEXT_PUBLIC_POS_URL: posUrl,
  NEXT_PUBLIC_KDS_URL: kitchenUrl,
  NEXT_PUBLIC_DELIVERY_URL: deliveryUrl,
  NEXT_PUBLIC_LOGIN_URL: loginUrl,
  NEXT_PUBLIC_SUPABASE_URL: v.NEXT_PUBLIC_SUPABASE_URL || '',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: v.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
});

// Sync pos/.env.local
writeTargetEnv('pos/.env.local', 'Auto-synced from root .env (npm run env:sync)', {
  PORT: '3000',
  VITE_API_BASE_URL: '/api',
  NEXT_PUBLIC_API_BASE_URL: '/api',
  NEXT_PUBLIC_BACKEND_URL: backendUrl,
  LARAVEL_API_BASE_URL: backendApi,
  NEXT_PUBLIC_ADMIN_URL: adminUrl,
  NEXT_PUBLIC_LOGIN_URL: loginUrl,
  NEXT_PUBLIC_LOGIN_GATEWAY_URL: loginUrl,
  NEXT_PUBLIC_MANAGER_URL: managerUrl,
  NEXT_PUBLIC_SUPABASE_URL: v.NEXT_PUBLIC_SUPABASE_URL || '',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: v.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: v.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
});

console.log('Synced root .env into backend and all 6 terminal env files.');
