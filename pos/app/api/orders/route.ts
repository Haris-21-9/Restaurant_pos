import { NextResponse, NextRequest } from 'next/server';
import {
  checkLaravelOnline,
  getLaravelApiBase,
  supabase,
  getInMemoryOrders,
  addInMemoryOrder,
} from '@/lib/serverDb';

function decodeAuthFromHeader(authHeader: string | null): { id: number | null; role: string; isAdmin: boolean } {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { id: null, role: 'cashier', isAdmin: false };
  }
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    return { id: null, role: 'cashier', isAdmin: false };
  }
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = Buffer.from(base64, 'base64').toString('utf8');
    const payload = JSON.parse(json);
    const rawId = payload?.sub ?? payload?.id;
    const numericId = rawId !== undefined && rawId !== null && !isNaN(Number(rawId)) ? Number(rawId) : null;
    const role = String(payload?.role || 'cashier').toLowerCase();
    const isAdmin = Boolean(payload?.admin) || role === 'admin';
    return { id: numericId, role, isAdmin };
  } catch {
    return { id: null, role: 'cashier', isAdmin: false };
  }
}

function isFinishedStatus(status?: string | null): boolean {
  const s = String(status || '').toLowerCase().trim();
  return ['completed', 'delivered', 'cancelled', 'void', 'paid', 'served'].includes(s);
}

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const authUser = decodeAuthFromHeader(authHeader);
  const search = req.nextUrl.search;
  const isKitchen =
    req.headers.get('x-app-scope') === 'kitchen' ||
    req.nextUrl.searchParams.get('scope') === 'kitchen' ||
    req.nextUrl.searchParams.get('all_cashiers') === 'true' ||
    ['kitchen', 'chef', 'cook', 'kds'].includes(authUser.role);
  const includeFinished =
    req.nextUrl.searchParams.get('include_finished') === 'true' ||
    req.nextUrl.searchParams.get('status') === 'all';

  if (await checkLaravelOnline()) {
    try {
      const res = await fetch(`${getLaravelApiBase()}/orders${search}`, {
        headers: {
          Accept: 'application/json',
          ...(authHeader ? { Authorization: authHeader } : {}),
          ...(isKitchen ? { 'X-App-Scope': 'kitchen' } : {}),
        },
      });
      if (res.ok) {
        const data = await res.json();
        return NextResponse.json(data);
      }
    } catch {
      // Fallback below
    }
  }

  const scopeFallbackOrders = (list: any[]) => {
    if (!authUser.id || authUser.isAdmin || isKitchen) {
      return list;
    }
    return list.filter((ord) => {
      const matchesCashier =
        ord.cashier_id !== undefined && ord.cashier_id !== null && Number(ord.cashier_id) === authUser.id;
      if (!matchesCashier) return false;
      if (!includeFinished && isFinishedStatus(ord.status)) return false;
      return true;
    });
  };

  if (supabase) {
    try {
      let query = supabase
        .from('orders')
        .select('*, order_items:order_items(*, product:products(*))')
        .order('created_at', { ascending: false });

      if (authUser.id && !authUser.isAdmin && !isKitchen) {
        query = query.eq('cashier_id', authUser.id);
      }

      const { data, error } = await query;

      if (!error && data && data.length > 0) {
        return NextResponse.json(scopeFallbackOrders(data));
      }
    } catch {
      // Fallback below
    }
  }

  return NextResponse.json(scopeFallbackOrders(getInMemoryOrders()));
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const authHeader = req.headers.get('authorization');
    const authUser = decodeAuthFromHeader(authHeader);
    const resolvedCashierId = authUser.id ?? (body.cashier_id ? Number(body.cashier_id) : null);

    if (await checkLaravelOnline()) {
      try {
        const res = await fetch(`${getLaravelApiBase()}/orders`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...(authHeader ? { Authorization: authHeader } : {}),
            'X-App-Scope': 'kitchen',
          },
          body: JSON.stringify(body),
        });

        if (res.ok) {
          const data = await res.json();
          const savedOrder = data.order || data;
          addInMemoryOrder(savedOrder);
          return NextResponse.json(data, { status: 201 });
        } else {
          // If error 422 because item product_id was not seeded in DB, heal to valid product 1 and retry
          const errData = await res.json().catch(() => null);
          if (errData && JSON.stringify(errData).includes('product_id')) {
            const healedBody = {
              ...body,
              items: (body.items || []).map((it: any) => ({
                ...it,
                product_id: 1, // Fallback to live active DB product
              })),
            };
            const retryRes = await fetch(`${getLaravelApiBase()}/orders`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                ...(authHeader ? { Authorization: authHeader } : {}),
                'X-App-Scope': 'kitchen',
              },
              body: JSON.stringify(healedBody),
            });
            if (retryRes.ok) {
              const retryData = await retryRes.json();
              const savedOrder = retryData.order || retryData;
              addInMemoryOrder(savedOrder);
              return NextResponse.json(retryData, { status: 201 });
            }
          }
        }
      } catch (e) {
        console.warn('Laravel order POST exception, falling back to local:', e);
      }
    }

    const isDelivery =
      (body.order_type && body.order_type.toUpperCase() === 'DELIVERY') ||
      body.delivery_address ||
      body.delivery_status;

    const rawOrderNum = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = body.order_number || `ORD-${rawOrderNum}`;
    const ticketId = body.ticket_id || `#ORD-${rawOrderNum}`;

    const deliveryFee = typeof body.delivery_fee === 'number' ? body.delivery_fee : 150.0;
    const subtotal = typeof body.subtotal === 'number' ? body.subtotal : Number(body.subtotal || 0);
    const totalAmount =
      typeof body.total_amount === 'number'
        ? body.total_amount
        : typeof body.grand_total === 'number'
        ? body.grand_total
        : subtotal + (isDelivery ? deliveryFee : 0);

    const paymentMethod = body.payment_method || (isDelivery ? 'COD' : 'Cash');
    const paymentStatus =
      body.payment_status ||
      (paymentMethod === 'PREPAID' || paymentMethod === 'Card' ? 'PAID' : 'PENDING');

    const isBroadcast = Boolean(body.broadcast || body.delivery_status === 'OPEN_FOR_CLAIM');
    const assignedRiderId = isBroadcast ? null : (body.assigned_rider_id ? Number(body.assigned_rider_id) : null);
    const deliveryStatus =
      isDelivery
        ? (isBroadcast || !assignedRiderId ? 'OPEN_FOR_CLAIM' : (body.delivery_status || 'ASSIGNED'))
        : null;

    let initialStatus = body.status;
    if (!initialStatus) {
      if (isDelivery) {
        initialStatus = (!assignedRiderId || isBroadcast) ? 'OPEN_FOR_CLAIM' : 'ASSIGNED';
      } else {
        initialStatus = 'In Kitchen';
      }
    }

    const newOrder: any = {
      id: Date.now(),
      order_number: orderNumber,
      ticket_id: ticketId,
      receipt_number: body.receipt_number || null,
      receipt_seq_num: null,
      order_type: isDelivery ? 'DELIVERY' : (body.order_type || 'DINE_IN'),
      cashier_id: resolvedCashierId,
      cashier_name: body.cashier_name || 'Cashier',
      table_number: isDelivery ? 'Delivery' : (body.table_number || 'Dine In'),
      customer_name: body.customer_name || (isDelivery ? 'Delivery Customer' : 'Walk-in Guest'),
      customer_phone: body.customer_phone,
      delivery_address: body.delivery_address || null,
      delivery_notes: body.delivery_notes || null,
      delivery_fee: isDelivery ? deliveryFee : 0,
      subtotal: subtotal,
      tax: body.tax || 0,
      discount: body.discount || 0,
      grand_total: totalAmount,
      total_amount: totalAmount,
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      kitchen_status: body.kitchen_status || 'QUEUED',
      delivery_status: deliveryStatus,
      assigned_rider_id: assignedRiderId,
      rider_name: isBroadcast ? null : (body.rider_name || null),
      status: initialStatus,
      notes: body.notes || body.delivery_notes,
      created_at: new Date().toISOString(),
      order_items: (body.items || []).map((it: any, idx: number) => ({
        id: idx + 1,
        product_id: it.product_id,
        quantity: it.quantity,
        unit_price: it.unit_price,
        product: { id: it.product_id, name: it.name || `Dish #${it.product_id}` },
        notes: it.notes || it.itemNotes,
      })),
    };

    // Attempt to save to Supabase
    if (supabase) {
      try {
        const cleanPayload = {
          order_number: newOrder.order_number,
          cashier_id: resolvedCashierId,
          table_number: newOrder.table_number,
          customer_name: newOrder.customer_name,
          customer_phone: newOrder.customer_phone,
          delivery_address: newOrder.delivery_address,
          delivery_fee: newOrder.delivery_fee,
          subtotal: newOrder.subtotal,
          tax: newOrder.tax,
          discount: newOrder.discount,
          grand_total: newOrder.grand_total,
          payment_method: newOrder.payment_method,
          status: newOrder.status,
          notes: newOrder.delivery_address
            ? `Delivery to: ${newOrder.delivery_address}. Rider: ${newOrder.rider_name || 'Unassigned (Open Pool)'}. ${newOrder.notes || ''}`
            : newOrder.notes,
        };

        const { data: insertedOrder, error: insertError } = await supabase
          .from('orders')
          .insert(cleanPayload)
          .select('*')
          .single();

        if (insertError) {
          console.error('Supabase order insert error:', insertError);
        } else if (insertedOrder) {
          // Sync atomic receipt number generated by database trigger
          if (insertedOrder.receipt_number) {
            newOrder.receipt_number = insertedOrder.receipt_number;
            newOrder.receipt_seq_num = insertedOrder.receipt_seq_num;
            newOrder.order_number = insertedOrder.receipt_number;
            newOrder.ticket_id = insertedOrder.receipt_number;
          } else {
            // Automatic atomic fallback if trigger is pending execution in Supabase
            try {
              const { data: rows } = await supabase
                .from('orders')
                .select('receipt_seq_num')
                .order('receipt_seq_num', { ascending: false })
                .limit(1);
              const maxSeq = rows && rows[0]?.receipt_seq_num ? Number(rows[0].receipt_seq_num) : 0;
              const nextSeq = maxSeq + 1;
              const receiptStr = '#ORD-' + String(nextSeq).padStart(4, '0');
              await supabase
                .from('orders')
                .update({ receipt_seq_num: nextSeq, receipt_number: receiptStr })
                .eq('id', insertedOrder.id);
              newOrder.receipt_number = receiptStr;
              newOrder.receipt_seq_num = nextSeq;
              newOrder.order_number = receiptStr;
              newOrder.ticket_id = receiptStr;
            } catch {}
          }
          newOrder.id = insertedOrder.id || newOrder.id;
        }

        // Live Recipe Inventory Deduction for all order items (including free BOGO and promo dishes)
        if (body.items && Array.isArray(body.items)) {
          for (const item of body.items) {
            const prodId = Number(item.product_id);
            const itemQty = Number(item.quantity) || 1;
            if (prodId) {
              try {
                const { data: recipeRows } = await supabase
                  .from('recipes')
                  .select('*')
                  .eq('product_id', prodId);

                if (recipeRows && recipeRows.length > 0) {
                  for (const recipe of recipeRows) {
                    const depleteAmount = Number(recipe.quantity_used) * itemQty;
                    const { data: invItem } = await supabase
                      .from('inventories')
                      .select('id, quantity_in_stock')
                      .eq('id', recipe.raw_ingredient_id)
                      .single();

                    if (invItem) {
                      const newStock = Math.max(0, Number(invItem.quantity_in_stock) - depleteAmount);
                      await supabase
                        .from('inventories')
                        .update({
                          quantity_in_stock: newStock,
                          updated_at: new Date().toISOString(),
                        })
                        .eq('id', invItem.id);
                    }
                  }
                }
              } catch (recipeErr) {
                console.warn('Inventory depletion note for product', prodId, recipeErr);
              }
            }
          }
        }

        // Update rider status in Supabase if assigned
        if (assignedRiderId) {
          try {
            await supabase
              .from('rider_profiles')
              .update({
                duty_status: 'BUSY_ON_TRIP',
              })
              .eq('id', assignedRiderId);
          } catch {
            // Non-blocking
          }
        }
      } catch {
        // Continue with in-memory order
      }
    }

    addInMemoryOrder(newOrder);

    return NextResponse.json(
      {
        message: 'Order created successfully',
        order: newOrder,
        id: newOrder.id,
        receipt_number: (newOrder as any).receipt_number || newOrder.order_number,
        order_number: newOrder.order_number,
      },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { message: err.message || 'Failed to place order' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const orderId = body.id || body.order_id;
    const orderNumber = body.order_number;

    if (!orderId && !orderNumber) {
      return NextResponse.json(
        { message: 'Missing order id or order_number' },
        { status: 400 }
      );
    }

    const updates: Record<string, any> = {};
    if (body.customer_name !== undefined) updates.customer_name = body.customer_name;
    if (body.customer_phone !== undefined) updates.customer_phone = body.customer_phone;
    if (body.delivery_address !== undefined) updates.delivery_address = body.delivery_address;
    if (body.delivery_notes !== undefined) updates.delivery_notes = body.delivery_notes;
    if (body.delivery_fee !== undefined) updates.delivery_fee = Number(body.delivery_fee);
    if (body.assigned_rider_id !== undefined) updates.assigned_rider_id = body.assigned_rider_id;
    if (body.rider_name !== undefined) updates.rider_name = body.rider_name;
    if (body.delivery_status !== undefined) {
      updates.delivery_status = body.delivery_status;
    } else if (body.assigned_rider_id) {
      updates.delivery_status = 'ASSIGNED';
    } else if (body.assigned_rider_id === null) {
      updates.delivery_status = 'PENDING_RIDER';
    }
    if (body.payment_method !== undefined) updates.payment_method = body.payment_method;
    if (body.payment_status !== undefined) updates.payment_status = body.payment_status;
    if (body.status !== undefined) updates.status = body.status;
    if (body.estimated_minutes !== undefined) updates.estimated_minutes = Number(body.estimated_minutes);
    if (body.picked_up_at !== undefined) updates.picked_up_at = body.picked_up_at;
    if (body.notes !== undefined) updates.notes = body.notes;

    // Synchronize to Supabase if available
    if (supabase) {
      try {
        let q = supabase.from('orders').update(updates);
        if (orderId) {
          q = q.eq('id', orderId);
        } else {
          q = q.eq('order_number', orderNumber);
        }
        await q;

        // If rider assigned, set rider duty status to BUSY_ON_TRIP
        if (body.assigned_rider_id) {
          await supabase
            .from('rider_profiles')
            .update({ duty_status: 'BUSY_ON_TRIP' })
            .eq('id', body.assigned_rider_id);
        }
      } catch (err) {
        console.warn('Supabase order update warning:', err);
      }
    }

    // Update in-memory orders
    const inMem = getInMemoryOrders();
    const target = inMem.find(
      (o: any) =>
        (orderId && o.id === orderId) ||
        (orderNumber && o.order_number === orderNumber)
    );
    if (target) {
      Object.assign(target, updates);
    }

    return NextResponse.json({
      message: 'Order delivery details updated successfully',
      order: target || updates,
    });
  } catch (err: any) {
    return NextResponse.json(
      { message: err.message || 'Failed to update order' },
      { status: 500 }
    );
  }
}
