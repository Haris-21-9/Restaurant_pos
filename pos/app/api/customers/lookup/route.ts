import { NextResponse, NextRequest } from 'next/server';
import { supabase, getInMemoryOrders } from '@/lib/serverDb';

// Seeded database of frequent delivery customers
const SEEDED_CUSTOMERS = [
  {
    phone: '03001234567',
    name: 'Sarah Khan',
    address: 'House 42-B, Street 7, Sector F-8/2, Islamabad',
    notes: 'Ring bell twice, gate code #4092. Leave package at porch if not answering.',
    maps_link: 'https://maps.google.com/?q=33.7182,73.0416',
    total_orders: 8,
    last_order_date: '2026-11-01',
  },
  {
    phone: '03219876543',
    name: 'Muhammad Zubair',
    address: 'Flat 401, Al-Rehman Heights, Gulberg III, Lahore',
    notes: 'Call before arriving. Elevator is working.',
    maps_link: 'https://maps.google.com/?q=31.5204,74.3587',
    total_orders: 5,
    last_order_date: '2026-10-28',
  },
  {
    phone: '03335551212',
    name: 'Ayesha Malik',
    address: 'Plot 18, Block D, Phase 5, DHA, Lahore',
    notes: 'Don’t knock, baby is sleeping. Ring buzzer only once.',
    maps_link: 'https://maps.google.com/?q=31.4697,74.4124',
    total_orders: 12,
    last_order_date: '2026-11-02',
  },
];

function normalizePhone(phone: string): string {
  return phone.replace(/[^0-9]/g, '');
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawPhone = searchParams.get('phone') || '';
  const cleanPhone = normalizePhone(rawPhone);

  if (!cleanPhone || cleanPhone.length < 5) {
    return NextResponse.json({ found: false });
  }

  // 1. Check Supabase orders for recent customer info
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .ilike('customer_phone', `%${cleanPhone.slice(-7)}%`)
        .order('created_at', { ascending: false })
        .limit(5);

      if (!error && data && data.length > 0) {
        const latest = data[0];
        return NextResponse.json({
          found: true,
          customer: {
            name: latest.customer_name || 'Valued Customer',
            phone: latest.customer_phone || rawPhone,
            address: latest.delivery_address || '',
            notes: latest.delivery_notes || latest.notes || '',
            maps_link: latest.maps_link || '',
            total_orders: data.length,
            last_order_date: latest.created_at?.slice(0, 10),
          },
        });
      }
    } catch {
      // Continue to local match
    }
  }

  // 2. Check in-memory orders
  const inMemOrders = getInMemoryOrders();
  const matchedInMem = inMemOrders.filter(
    (o) => o.customer_phone && normalizePhone(o.customer_phone).includes(cleanPhone.slice(-7))
  );

  if (matchedInMem.length > 0) {
    const latest = matchedInMem[0];
    return NextResponse.json({
      found: true,
      customer: {
        name: latest.customer_name || 'Valued Customer',
        phone: latest.customer_phone || rawPhone,
        address: latest.delivery_address || '',
        notes: latest.delivery_notes || latest.notes || '',
        maps_link: latest.maps_link || '',
        total_orders: matchedInMem.length,
        last_order_date: latest.created_at?.slice(0, 10),
      },
    });
  }

  // 3. Check seeded frequent customers
  const seeded = SEEDED_CUSTOMERS.find(
    (c) => normalizePhone(c.phone).includes(cleanPhone.slice(-7)) || cleanPhone.includes(normalizePhone(c.phone).slice(-7))
  );

  if (seeded) {
    return NextResponse.json({
      found: true,
      customer: seeded,
    });
  }

  return NextResponse.json({ found: false });
}

