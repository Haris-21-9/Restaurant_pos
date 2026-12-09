import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabaseServer';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ success: false, error: 'Todo ID is required' }, { status: 400 });
    }

    const body = await request.json();
    const supabase = getSupabaseServerClient();

    const updatePayload: Record<string, any> = {};

    if (body.status !== undefined) {
      const validStatuses = ['pending', 'in_progress', 'completed'];
      if (!validStatuses.includes(body.status)) {
        return NextResponse.json({ success: false, error: 'Invalid status' }, { status: 400 });
      }
      updatePayload.status = body.status;

      if (body.status === 'completed') {
        updatePayload.completed_at = body.completed_at || new Date().toISOString();
        if (body.completed_by) {
          updatePayload.completed_by = body.completed_by;
        }
      } else {
        updatePayload.completed_at = null;
        updatePayload.completed_by = null;
      }
    }

    if (body.assigned_to_name !== undefined) {
      updatePayload.assigned_to_name = body.assigned_to_name ? String(body.assigned_to_name).trim() : null;
    }

    if (body.priority !== undefined) {
      const validPriorities = ['Low', 'Medium', 'High', 'Urgent'];
      if (validPriorities.includes(body.priority)) {
        updatePayload.priority = body.priority;
      }
    }

    if (body.title !== undefined && String(body.title).trim()) {
      updatePayload.title = String(body.title).trim();
    }

    if (body.description !== undefined) {
      updatePayload.description = body.description ? String(body.description).trim() : null;
    }

    if (body.metadata !== undefined && typeof body.metadata === 'object') {
      updatePayload.metadata = body.metadata;
    }

    const { data, error } = await supabase
      .from('terminal_todos')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('[Todos API] Update error:', error.message);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      todo: data,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ success: false, error: 'Todo ID is required' }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    const { error } = await supabase.from('terminal_todos').delete().eq('id', id);

    if (error) {
      console.error('[Todos API] Delete error:', error.message);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, id });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

