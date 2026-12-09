import { NextResponse, NextRequest } from 'next/server';
import {
  checkLaravelOnline,
  getLaravelApiBase,
  supabase,
  updateInMemoryOrderStatus,
} from '@/lib/serverDb';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    if (await checkLaravelOnline()) {
      try {
        const res = await fetch(`${getLaravelApiBase()}/orders/${id}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(body),
        });
        if (res.ok) {
          const data = await res.json();
          return NextResponse.json(data);
        }
      } catch {
        // Fallback below
      }
    }

    const updates: Record<string, any> = {};
    if (body.status !== undefined) updates.status = body.status;
    if (body.payment_method !== undefined) updates.payment_method = body.payment_method;
    if (body.grand_total !== undefined) updates.grand_total = body.grand_total;
    if (body.notes !== undefined) updates.notes = body.notes;
    if (body.discount !== undefined) updates.discount = body.discount;
    if (body.status === 'Cancelled') {
      updates.delivery_status = 'CANCELLED';
    }

    if (supabase && Object.keys(updates).length > 0) {
      try {
        await supabase
          .from('orders')
          .update(updates)
          .eq('id', id);

        // If cancelled, free assigned rider back to pool
        if (body.status === 'Cancelled') {
          const { data: ord } = await supabase
            .from('orders')
            .select('assigned_rider_id')
            .eq('id', id)
            .single();
          if (ord?.assigned_rider_id) {
            await supabase
              .from('rider_profiles')
              .update({ duty_status: 'IDLE_WAITING' })
              .eq('id', ord.assigned_rider_id);
          }
        }
      } catch {
        // Continue with memory fallback
      }
    }

    const updated = updateInMemoryOrderStatus(id, updates);

    return NextResponse.json({
      message: 'Order status updated successfully',
      order: updated,
    });
  } catch (err: any) {
    return NextResponse.json(
      { message: err.message || 'Failed to update order status' },
      { status: 500 }
    );
  }
}
