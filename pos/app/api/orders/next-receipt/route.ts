import { NextResponse } from 'next/server';
import { supabase } from '@/lib/serverDb';

export async function GET(_req: Request) {
  // 1. Attempt to call Supabase atomic RPC preview function
  if (supabase) {
    try {
      const { data, error } = await supabase.rpc('get_next_receipt_preview');
      if (!error && data && typeof data === 'string' && data.startsWith('#ORD-')) {
        return NextResponse.json({
          next_receipt_number: data,
          source: 'atomic_sequence_rpc',
        });
      }
    } catch {
      // Fallback below
    }

    // 2. Fallback query: Check max sequence number from public.orders
    try {
      const { data: rows, error: qErr } = await supabase
        .from('orders')
        .select('receipt_seq_num, receipt_number, order_number')
        .order('created_at', { ascending: false })
        .limit(50);

      if (!qErr && Array.isArray(rows)) {
        let maxSeq = 0;
        for (const row of rows) {
          if (typeof row.receipt_seq_num === 'number' && row.receipt_seq_num > maxSeq) {
            maxSeq = row.receipt_seq_num;
          }
          const candidate = String(row.receipt_number || row.order_number || '');
          const match = candidate.match(/ORD-(\d+)/i) || candidate.match(/(\d+)/);
          if (match && match[1]) {
            const parsed = parseInt(match[1], 10);
            if (!isNaN(parsed) && parsed > maxSeq) {
              maxSeq = parsed;
            }
          }
        }
        const nextNum = maxSeq + 1;
        const formatted = '#ORD-' + String(nextNum).padStart(4, '0');
        return NextResponse.json({
          next_receipt_number: formatted,
          source: 'orders_max_fallback',
        });
      }
    } catch {
      // Fallback below
    }
  }

  // 3. Default starting number
  return NextResponse.json({
    next_receipt_number: '#ORD-0001',
    source: 'initial_default',
  });
}
