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
  Prefer: 'return=representation',
};

async function sbInsert(table, rows) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(rows),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Insert into ${table} failed (${res.status}): ${text}`);
  }
  return text ? JSON.parse(text) : [];
}

async function sbDelete(table, filterQuery) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${filterQuery}`, {
    method: 'DELETE',
    headers,
  });
  if (!res.ok) {
    const text = await res.text();
    console.warn(`Cleanup warning on ${table}: ${res.status} ${text}`);
  }
}

async function cleanupExistingTestRows() {
  // Remove any previous ORD-TEST-* orders & items
  const ordRes = await fetch(
    `${SUPABASE_URL}/rest/v1/orders?order_number=like.ORD-TEST-*&select=id`,
    { headers }
  );
  if (ordRes.ok) {
    const existingOrders = await ordRes.json();
    const orderIds = existingOrders.map((o) => o.id);
    if (orderIds.length > 0) {
      await sbDelete('order_items', `order_id=in.(${orderIds.join(',')})`);
      await sbDelete('order_cashiers', `order_id=in.(${orderIds.join(',')})`);
      await sbDelete('orders', `id=in.(${orderIds.join(',')})`);
    }
  }

  // Remove any previous TEST-* products & inventories
  const prodRes = await fetch(
    `${SUPABASE_URL}/rest/v1/products?sku=like.TEST-*&select=id`,
    { headers }
  );
  if (prodRes.ok) {
    const existingProds = await prodRes.json();
    const prodIds = existingProds.map((p) => p.id);
    if (prodIds.length > 0) {
      await sbDelete('inventories', `product_id=in.(${prodIds.join(',')})`);
      await sbDelete('products', `id=in.(${prodIds.join(',')})`);
    }
  }

  await sbDelete('suppliers', 'company_name=like.Test%20*');
  await sbDelete('notifications', 'title=like.%5BTEST%5D*');
  await sbDelete('terminal_todos', 'title=like.%5BTEST%5D*');
  await sbDelete('system_activity_logs', 'action=like.%5BTEST%5D*');
}

async function main() {
  console.log('Cleaning up any previous test data...');
  await cleanupExistingTestRows();

  const manifest = {
    seeded_at: new Date().toISOString(),
    product_ids: [],
    inventory_ids: [],
    supplier_ids: [],
    order_ids: [],
    order_item_ids: [],
    notification_ids: [],
    todo_ids: [],
    activity_log_ids: [],
  };

  // 1. Seed Products (Admin + POS)
  console.log('Seeding products & inventories...');
  const productsPayload = [
    {
      name: 'Special Chicken Dum Biryani',
      sku: 'TEST-CHK-BIR',
      price: 650,
      units_sold: 18,
      is_available: true,
      category_id: 6,
      description: 'Fragrant basmati rice layered with spiced chicken and saffron.',
      image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=800&auto=format&fit=crop&q=80',
    },
    {
      name: 'Smoky Tikka Woodfire Pizza',
      sku: 'TEST-PIZ-01',
      price: 1250,
      units_sold: 12,
      is_available: true,
      category_id: 3,
      description: 'Charcoal-grilled chicken tikka, mozzarella, red onions, and jalapenos.',
      image_url: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&auto=format&fit=crop&q=80',
    },
    {
      name: 'Crispy Zinger Cheese Burger',
      sku: 'TEST-BRG-01',
      price: 550,
      units_sold: 24,
      is_available: true,
      category_id: 2,
      description: 'Crunchy golden fillet topped with aged cheddar and signature mayo.',
      image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&auto=format&fit=crop&q=80',
    },
    {
      name: 'Fresh Mint Margarita',
      sku: 'TEST-DRK-01',
      price: 250,
      units_sold: 35,
      is_available: true,
      category_id: 4,
      description: 'Chilled garden mint blended with fresh lime and sparkling soda.',
      image_url: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=800&auto=format&fit=crop&q=80',
    },
    {
      name: 'Multani Sohan Halwa Sundae',
      sku: 'TEST-DES-01',
      price: 420,
      units_sold: 9,
      is_available: true,
      category_id: 5,
      description: 'Warm traditional caramel halwa crumble over vanilla bean gelato.',
      image_url: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=800&auto=format&fit=crop&q=80',
    },
    {
      name: 'Mixed Grill BBQ Platter',
      sku: 'TEST-MIX-01',
      price: 1950,
      units_sold: 7,
      is_available: true,
      category_id: 1,
      description: 'Seekh kabab, malai boti, and grilled wings served with mint chutney.',
      image_url: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&auto=format&fit=crop&q=80',
    },
  ];

  const createdProducts = await sbInsert('products', productsPayload);
  manifest.product_ids = createdProducts.map((p) => p.id);

  const stockCounts = [40, 25, 35, 60, 20, 15];
  const invPayload = createdProducts.map((p, idx) => ({
    product_id: p.id,
    quantity_in_stock: stockCounts[idx] ?? 25,
    reorder_level: 8,
  }));
  const createdInventories = await sbInsert('inventories', invPayload);
  manifest.inventory_ids = createdInventories.map((inv) => inv.id);

  // 2. Seed Suppliers (Admin)
  console.log('Seeding suppliers...');
  const createdSuppliers = await sbInsert('suppliers', [
    {
      company_name: 'Test Fresh Farm Meats',
      contact_person: 'Bilal Qureshi',
      phone: '+92 301 5550199',
      email: 'bilal@testfarmmeats.com',
      address: 'Bosan Road Wholesale Market, Multan',
      category: 'Meat & Poultry',
      status: 'Active',
    },
    {
      company_name: 'Test Golden Valley Dairy & Spices',
      contact_person: 'Sanaullah Khan',
      phone: '+92 321 5550288',
      email: 'sana@testgoldendairy.com',
      address: 'Ghalla Mandi, Multan',
      category: 'Dairy & Spices',
      status: 'Active',
    },
  ]);
  manifest.supplier_ids = createdSuppliers.map((s) => s.id);

  // Map helper for order items
  const pBiryani = createdProducts[0];
  const pPizza = createdProducts[1];
  const pBurger = createdProducts[2];
  const pMint = createdProducts[3];
  const pDessert = createdProducts[4];
  const pPlatter = createdProducts[5];

  const now = Date.now();
  const minsAgo = (m) => new Date(now - m * 60 * 1000).toISOString();

  // 3. Seed Orders across POS (Daniyal=4 & Haris=5), Kitchen, Delivery (Open Claim + John=20 + Rana=21), Manager, Admin
  console.log('Seeding multi-terminal orders...');
  const ordersPayload = [
    {
      order_number: 'ORD-TEST-001',
      table_number: 'Table 5',
      customer_name: 'Hamza Tariq',
      customer_phone: '+92 300 1112233',
      delivery_address: null,
      delivery_fee: 0,
      subtotal: 1150,
      tax: 57.5,
      discount: 0,
      grand_total: 1207.5,
      payment_method: 'Cash',
      status: 'In Kitchen',
      notes: '[TEST] Dine-in order for Cashier Daniyal & Kitchen prep line',
      created_at: minsAgo(6),
    },
    {
      order_number: 'ORD-TEST-002',
      table_number: 'Takeaway #02',
      customer_name: 'Ayesha Siddiqui',
      customer_phone: '+92 321 4445566',
      delivery_address: null,
      delivery_fee: 0,
      subtotal: 2350,
      tax: 117.5,
      discount: 0,
      grand_total: 2467.5,
      payment_method: 'Card',
      status: 'Pending',
      notes: '[TEST] Takeaway order for Cashier Haris Javed & Kitchen queue',
      created_at: minsAgo(3),
    },
    {
      order_number: 'ORD-TEST-003',
      table_number: 'Table 8',
      customer_name: 'Usman Farooq',
      customer_phone: '+92 333 7778899',
      delivery_address: null,
      delivery_fee: 0,
      subtotal: 2370,
      tax: 118.5,
      discount: 0,
      grand_total: 2488.5,
      payment_method: 'Cash',
      status: 'Ready',
      notes: '[TEST] Ready dish for Kitchen bump & POS service',
      created_at: minsAgo(14),
    },
    {
      order_number: 'ORD-TEST-004',
      table_number: 'Delivery',
      customer_name: 'Zainab Malik',
      customer_phone: '+92 302 9988776',
      delivery_address: 'House 42-B, Model Town A, Multan',
      delivery_fee: 150,
      subtotal: 1900,
      tax: 95,
      discount: 0,
      grand_total: 2145,
      payment_method: 'COD',
      status: 'OPEN_FOR_CLAIM',
      notes: 'Delivery to: House 42-B, Model Town A, Multan. Rider: Unassigned (Open Pool). [TEST] Open delivery order ready in Rider Claim Pool',
      created_at: minsAgo(9),
    },
    {
      order_number: 'ORD-TEST-005',
      table_number: 'Delivery',
      customer_name: 'Saad Mahmood',
      customer_phone: '+92 345 2233445',
      delivery_address: 'Flat 9, Bosan Road Commercial, Multan',
      delivery_fee: 150,
      subtotal: 1100,
      tax: 55,
      discount: 0,
      grand_total: 1305,
      payment_method: 'COD',
      status: 'In Kitchen',
      notes: 'Delivery to: Flat 9, Bosan Road Commercial, Multan. Rider: John (20). [TEST] Assigned to Rider John (rider-20)',
      created_at: minsAgo(18),
    },
    {
      order_number: 'ORD-TEST-006',
      table_number: 'Delivery',
      customer_name: 'Fariha Jamil',
      customer_phone: '+92 315 6677889',
      delivery_address: 'Street 3, Gulgasht Colony, Multan',
      delivery_fee: 150,
      subtotal: 1950,
      tax: 97.5,
      discount: 0,
      grand_total: 2197.5,
      payment_method: 'COD',
      status: 'Ready',
      notes: 'Delivery to: Street 3, Gulgasht Colony, Multan. Rider: Rana (21). [TEST] Assigned to Rider Rana (rider-21)',
      created_at: minsAgo(25),
    },
    {
      order_number: 'ORD-TEST-007',
      table_number: 'Table 2',
      customer_name: 'Kamran Ashraf',
      customer_phone: '+92 300 5544332',
      delivery_address: null,
      delivery_fee: 0,
      subtotal: 1550,
      tax: 77.5,
      discount: 0,
      grand_total: 1627.5,
      payment_method: 'Card',
      status: 'Completed',
      notes: '[TEST] Completed order for Admin Invoices, Revenue & P&L',
      created_at: minsAgo(45),
    },
  ];
  const orderCashierIds = [4, 5, 4, 4, 5, 4, 4];

  const orderItemsSpec = [
    [
      { product_id: pBiryani.id, quantity: 1, unit_price: 650 },
      { product_id: pMint.id, quantity: 2, unit_price: 250 },
    ],
    [
      { product_id: pBurger.id, quantity: 2, unit_price: 550 },
      { product_id: pPizza.id, quantity: 1, unit_price: 1250 },
    ],
    [
      { product_id: pPlatter.id, quantity: 1, unit_price: 1950 },
      { product_id: pDessert.id, quantity: 1, unit_price: 420 },
    ],
    [
      { product_id: pPizza.id, quantity: 1, unit_price: 1250 },
      { product_id: pBiryani.id, quantity: 1, unit_price: 650 },
    ],
    [
      { product_id: pBurger.id, quantity: 2, unit_price: 550 },
    ],
    [
      { product_id: pPlatter.id, quantity: 1, unit_price: 1950 },
    ],
    [
      { product_id: pBiryani.id, quantity: 2, unit_price: 650 },
      { product_id: pMint.id, quantity: 1, unit_price: 250 },
    ],
  ];

  const createdOrders = await sbInsert('orders', ordersPayload);
  manifest.order_ids = createdOrders.map((o) => o.id);

  // Link orders to cashiers in order_cashiers (best effort)
  try {
    const ocPayload = createdOrders.map((ord, idx) => ({
      order_id: ord.id,
      cashier_id: orderCashierIds[idx] ?? 4,
    }));
    await sbInsert('order_cashiers', ocPayload);
  } catch (e) {
    console.warn('order_cashiers link note:', e.message);
  }

  // Also insert normalized order_items rows for every order (for Laravel/Admin invoice joins)
  const orderItemsPayload = [];
  createdOrders.forEach((ord, idx) => {
    const srcItems = orderItemsSpec[idx] || [];
    for (const item of srcItems) {
      orderItemsPayload.push({
        order_id: ord.id,
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: item.unit_price,
      });
    }
  });
  const createdOrderItems = await sbInsert('order_items', orderItemsPayload);
  manifest.order_item_ids = createdOrderItems.map((oi) => oi.id);

  // 4. Seed Notifications (Admin + Manager)
  console.log('Seeding notifications...');
  const createdNotifications = await sbInsert('notifications', [
    {
      origin_terminal: 'POS',
      target_role: 'ALL',
      category: 'GENERAL',
      type: 'POS_ORDER',
      title: '[TEST] POS Ticket #ORD-TEST-001 Active',
      message: 'Cashier Daniyal sent Dine-In Table 5 order to Kitchen prep line.',
      reference_id: 'ORD-TEST-001',
      employee_name: 'Daniyal',
      is_urgent: false,
      is_read: false,
      status: 'unread',
    },
    {
      origin_terminal: 'KITCHEN',
      target_role: 'ADMIN',
      category: 'INVENTORY_ALERT',
      type: 'STOCK_ALERT',
      title: '[TEST] Low Stock Alert: Mixed Grill BBQ Platter',
      message: 'BBQ Station stock is at 15 portions ahead of dinner rush.',
      reference_id: 'TEST-MIX-01',
      employee_name: 'Tahir',
      is_urgent: true,
      is_read: false,
      status: 'unread',
    },
    {
      origin_terminal: 'DELIVERY',
      target_role: 'MANAGER',
      category: 'DELIVERY_ISSUE',
      type: 'DELIVERY_PICKUP',
      title: '[TEST] Open Delivery #ORD-TEST-004 Waiting Claim',
      message: 'Order #ORD-TEST-004 for Model Town A is ready for rider dispatch.',
      reference_id: 'ORD-TEST-004',
      employee_name: 'John',
      is_urgent: false,
      is_read: false,
      status: 'unread',
    },
  ]);
  manifest.notification_ids = createdNotifications.map((n) => n.id);

  // 5. Seed Terminal Todos (Admin + Manager)
  console.log('Seeding terminal todos...');
  const createdTodos = await sbInsert('terminal_todos', [
    {
      title: '[TEST] Verify Cashier Evening Float',
      description: 'Check opening cash drawer count for Daniyal and Haris Javed.',
      source_terminal: 'ADMIN',
      target_terminal: 'ALL',
      category: 'CASH_DROP',
      priority: 'High',
      status: 'pending',
      reference_id: 'ORD-TEST-001',
      assigned_to_name: 'Asad',
      created_by_name: 'System Admin',
      metadata: { test_seed: true },
    },
    {
      title: '[TEST] Confirm BBQ Station Prep Inventory',
      description: 'Inspect Mixed Grill BBQ Platter portions before 8 PM rush.',
      source_terminal: 'MANAGER',
      target_terminal: 'MANAGER',
      category: 'STOCK_86_CHECK',
      priority: 'Medium',
      status: 'in_progress',
      reference_id: 'TEST-MIX-01',
      assigned_to_name: 'Tahir',
      created_by_name: 'Manager Terminal',
      metadata: { test_seed: true },
    },
    {
      title: '[TEST] Collect Rider COD Handover',
      description: 'Settle COD cash for ORD-TEST-005 and ORD-TEST-006 on return.',
      source_terminal: 'DELIVERY',
      target_terminal: 'ADMIN',
      category: 'COD_HANDOVER',
      priority: 'Urgent',
      status: 'pending',
      reference_id: 'ORD-TEST-006',
      assigned_to_name: 'Rana',
      created_by_name: 'Delivery Dispatch',
      metadata: { test_seed: true, total_cod_held: 3502.5 },
    },
  ]);
  manifest.todo_ids = createdTodos.map((t) => t.id);

  // 6. Seed System Activity Logs (Admin Dashboard)
  console.log('Seeding system activity logs...');
  const createdLogs = await sbInsert('system_activity_logs', [
    {
      terminal: 'POS Terminal',
      terminal_badge: 'POS',
      actor: 'Daniyal',
      page_name: 'POS Checkout',
      route: '/orders',
      category: 'pos',
      action: '[TEST] Submitted Dine-In order #ORD-TEST-001 (Table 5)',
    },
    {
      terminal: 'Kitchen Terminal',
      terminal_badge: 'KITCHEN',
      actor: 'Tahir',
      page_name: 'Kitchen Display',
      route: '/kds',
      category: 'kitchen',
      action: '[TEST] Marked order #ORD-TEST-003 Ready for service',
    },
    {
      terminal: 'Delivery Terminal',
      terminal_badge: 'DELIVERY',
      actor: 'Rana',
      page_name: 'Fleet & Delivery',
      route: '/delivery',
      category: 'delivery',
      action: '[TEST] Picked up COD delivery #ORD-TEST-006 for Gulgasht Colony',
    },
  ]);
  manifest.activity_log_ids = createdLogs.map((l) => l.id);

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log('Successfully seeded test data across all terminals!');
  console.log('Manifest saved to scripts/test-data-manifest.json:', {
    products: manifest.product_ids.length,
    inventories: manifest.inventory_ids.length,
    suppliers: manifest.supplier_ids.length,
    orders: manifest.order_ids.length,
    order_items: manifest.order_item_ids.length,
    notifications: manifest.notification_ids.length,
    todos: manifest.todo_ids.length,
    activity_logs: manifest.activity_log_ids.length,
  });
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
