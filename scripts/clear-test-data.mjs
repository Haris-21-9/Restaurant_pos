import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const manifestPath = path.join(__dirname, 'test-data-manifest.json');

function loadEnv() {
  const envPath = path.join(rootDir, '.env');
  const vars = {};
  if (fs.existsSync(envPath)) {
    for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const idx = line.indexOf('=');
      if (idx === -1) continue;
      const key = line.slice(0, idx).trim();
      let val = line.slice(idx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      vars[key] = val;
    }
  }
  return vars;
}

const env = loadEnv();
const SUPABASE_URL = (
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  env.NEXT_PUBLIC_SUPABASE_URL ||
  'https://tbffdwtafgurqfcxrkup.supabase.co'
).replace(/\/+$/, '');
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'sb_publishable_1BATIoCbVa1Zu03KIgkKtg_T_PF6VDc';

const headers = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  'Content-Type': 'application/json',
};

async function sbDelete(table, filterQuery) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${filterQuery}`, {
    method: 'DELETE',
    headers,
  });
  if (!res.ok) {
    const text = await res.text();
    console.warn(`Warning deleting from ${table}: ${res.status} ${text}`);
  }
}

async function main() {
  console.log('Removing all test data across terminals...');

  if (fs.existsSync(manifestPath)) {
    try {
      const m = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      if (Array.isArray(m.order_item_ids) && m.order_item_ids.length > 0) {
        await sbDelete('order_items', `id=in.(${m.order_item_ids.join(',')})`);
      }
      if (Array.isArray(m.order_ids) && m.order_ids.length > 0) {
        await sbDelete('order_items', `order_id=in.(${m.order_ids.join(',')})`);
        await sbDelete('order_cashiers', `order_id=in.(${m.order_ids.join(',')})`);
        await sbDelete('orders', `id=in.(${m.order_ids.join(',')})`);
      }
      if (Array.isArray(m.inventory_ids) && m.inventory_ids.length > 0) {
        await sbDelete('inventories', `id=in.(${m.inventory_ids.join(',')})`);
      }
      if (Array.isArray(m.product_ids) && m.product_ids.length > 0) {
        await sbDelete('inventories', `product_id=in.(${m.product_ids.join(',')})`);
        await sbDelete('products', `id=in.(${m.product_ids.join(',')})`);
      }
      if (Array.isArray(m.supplier_ids) && m.supplier_ids.length > 0) {
        await sbDelete('suppliers', `id=in.(${m.supplier_ids.join(',')})`);
      }
      if (Array.isArray(m.notification_ids) && m.notification_ids.length > 0) {
        await sbDelete('notifications', `id=in.(${m.notification_ids.join(',')})`);
      }
      if (Array.isArray(m.todo_ids) && m.todo_ids.length > 0) {
        await sbDelete('terminal_todos', `id=in.(${m.todo_ids.join(',')})`);
      }
      if (Array.isArray(m.activity_log_ids) && m.activity_log_ids.length > 0) {
        await sbDelete('system_activity_logs', `id=in.(${m.activity_log_ids.join(',')})`);
      }
      fs.unlinkSync(manifestPath);
    } catch (e) {
      console.warn('Manifest parse warning, running pattern cleanup:', e.message);
    }
  }

  // Pattern cleanup safeguard in case rows were modified or manifest missing
  const ordRes = await fetch(
    `${SUPABASE_URL}/rest/v1/orders?order_number=like.ORD-TEST-*&select=id`,
    { headers }
  );
  if (ordRes.ok) {
    const ords = await ordRes.json();
    const ids = ords.map((o) => o.id);
    if (ids.length > 0) {
      await sbDelete('order_items', `order_id=in.(${ids.join(',')})`);
      await sbDelete('order_cashiers', `order_id=in.(${ids.join(',')})`);
      await sbDelete('orders', `id=in.(${ids.join(',')})`);
    }
  }

  const prodRes = await fetch(
    `${SUPABASE_URL}/rest/v1/products?sku=like.TEST-*&select=id`,
    { headers }
  );
  if (prodRes.ok) {
    const prods = await prodRes.json();
    const ids = prods.map((p) => p.id);
    if (ids.length > 0) {
      await sbDelete('inventories', `product_id=in.(${ids.join(',')})`);
      await sbDelete('products', `id=in.(${ids.join(',')})`);
    }
  }

  await sbDelete('suppliers', 'company_name=like.Test%20*');
  await sbDelete('notifications', 'title=like.%5BTEST%5D*');
  await sbDelete('terminal_todos', 'title=like.%5BTEST%5D*');
  await sbDelete('system_activity_logs', 'action=like.%5BTEST%5D*');

  console.log('All test data deleted cleanly!');
}

main().catch((err) => {
  console.error('Cleanup failed:', err);
  process.exit(1);
});
