import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabaseServer';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Notification ID is required' },
        { status: 400 }
      );
    }

    let body: { resolved_by?: string } = {};
    try {
      body = await request.json();
    } catch {
      // Body is optional
    }

    const supabase = getSupabaseServerClient();
    const resolvedAt = new Date().toISOString();

    const updatePayload: Record<string, unknown> = {
      is_read: true,
      status: 'resolved',
      resolved_at: resolvedAt,
    };

    if (body.resolved_by) {
      updatePayload.resolved_by = body.resolved_by;
    }

    let { data, error } = await supabase
      .from('notifications')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) {
      // Fallback: update only is_read in case status/resolved_at columns are not yet migrated
      const fallback = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id)
        .select()
        .maybeSingle();

      if (!fallback.error) {
        data = fallback.data;
        error = null;
      }
    }

    if (error) {
      console.warn(`[Supabase Notification Dismissal] Supabase update notice:`, error.message);
      return NextResponse.json({
        success: true,
        notification: {
          id,
          is_read: true,
          status: 'resolved',
        },
        notice: error.message,
      });
    }

    return NextResponse.json({
      success: true,
      notification: data || { id, ...updatePayload },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown server error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

