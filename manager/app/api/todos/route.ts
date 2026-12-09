import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabaseServer';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const target = searchParams.get('target'); // 'MANAGER', 'ALL', etc.
    const status = searchParams.get('status');
    const priority = searchParams.get('priority');
    const category = searchParams.get('category');
    const search = searchParams.get('search');

    const supabase = getSupabaseServerClient();
    let query = supabase
      .from('terminal_todos')
      .select('*')
      .order('created_at', { ascending: false });

    // Target terminal filter: by default manager sees MANAGER and ALL
    if (target && target !== 'ALL_ANY') {
      query = query.in('target_terminal', [target, 'ALL']);
    }

    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    if (priority && priority !== 'all') {
      query = query.eq('priority', priority);
    }

    if (category && category !== 'all') {
      query = query.eq('category', category);
    }

    if (search && search.trim()) {
      const term = search.trim();
      query = query.or(
        `title.ilike.%${term}%,description.ilike.%${term}%,reference_id.ilike.%${term}%,assigned_to_name.ilike.%${term}%`
      );
    }

    const { data, error } = await query.limit(200);

    if (error) {
      console.warn('[Todos API] Supabase query notice:', error.message);
      return NextResponse.json({
        success: true,
        todos: [],
        stats: { total: 0, pending: 0, in_progress: 0, completed: 0, urgent: 0, total_cod_held: 0 },
        notice: error.message,
      });
    }

    const todos = Array.isArray(data) ? data : [];

    // Priority sorting: Urgent (1), High (2), Medium (3), Low (4), then created_at DESC
    const priorityWeights: Record<string, number> = {
      Urgent: 1,
      High: 2,
      Medium: 3,
      Low: 4,
    };

    const sortedTodos = [...todos].sort((a, b) => {
      // Completed always sink to bottom when mixed
      if (a.status === 'completed' && b.status !== 'completed') return 1;
      if (b.status === 'completed' && a.status !== 'completed') return -1;

      const pA = priorityWeights[a.priority] || 5;
      const pB = priorityWeights[b.priority] || 5;
      if (pA !== pB) return pA - pB;

      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    const pending = todos.filter((t) => t.status === 'pending').length;
    const inProgress = todos.filter((t) => t.status === 'in_progress').length;
    const completed = todos.filter((t) => t.status === 'completed').length;
    const urgent = todos.filter(
      (t) => (t.priority === 'Urgent' || t.priority === 'High') && t.status !== 'completed'
    ).length;

    // Calculate uncollected COD cash held across COD_HANDOVER tasks
    const totalCodHeld = todos
      .filter((t) => t.category === 'COD_HANDOVER' && t.status !== 'completed')
      .reduce((sum, t) => {
        const amt = Number(t.metadata?.total_cod_held ?? t.metadata?.amount ?? 0);
        return sum + (isNaN(amt) ? 0 : amt);
      }, 0);

    return NextResponse.json({
      success: true,
      todos: sortedTodos,
      stats: {
        total: todos.length,
        pending,
        in_progress: inProgress,
        completed,
        urgent,
        total_cod_held: totalCodHeld,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json(
      { success: false, error: message, todos: [] },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      title,
      description,
      source_terminal = 'MANAGER',
      target_terminal = 'MANAGER',
      category = 'CUSTOM_TASK',
      priority = 'Medium',
      reference_id,
      assigned_to_name,
      created_by_name = 'Manager Terminal',
      due_time,
      metadata = {},
    } = body;

    if (!title || typeof title !== 'string' || !title.trim()) {
      return NextResponse.json(
        { success: false, error: 'Title is required' },
        { status: 400 }
      );
    }

    const validCategories = [
      'CASH_DROP',
      'VOID_AUDIT',
      'STOCK_86_CHECK',
      'PREP_BOTTLENECK',
      'UNCLAIMED_DELIVERY',
      'FAILED_DROP',
      'COD_HANDOVER',
      'SHIFT_AUDIT',
      'TERMINAL_ISSUE',
      'FLOOR_CHECKLIST',
      'CUSTOM_TASK',
    ];

    const validPriorities = ['Low', 'Medium', 'High', 'Urgent'];
    const validTerminals = ['ADMIN', 'MANAGER', 'POS', 'KITCHEN', 'DELIVERY', 'SYSTEM'];
    const validTargets = ['ADMIN', 'MANAGER', 'POS', 'KITCHEN', 'DELIVERY', 'ALL'];

    const safeCategory = validCategories.includes(category) ? category : 'CUSTOM_TASK';
    const safePriority = validPriorities.includes(priority) ? priority : 'Medium';
    const safeSource = validTerminals.includes(source_terminal) ? source_terminal : 'MANAGER';
    const safeTarget = validTargets.includes(target_terminal) ? target_terminal : 'MANAGER';

    const supabase = getSupabaseServerClient();
    const insertPayload = {
      title: title.trim(),
      description: description ? description.trim() : null,
      source_terminal: safeSource,
      target_terminal: safeTarget,
      category: safeCategory,
      priority: safePriority,
      status: 'pending',
      reference_id: reference_id ? String(reference_id).trim() : null,
      assigned_to_name: assigned_to_name ? String(assigned_to_name).trim() : null,
      created_by_name: created_by_name || 'Floor Manager',
      due_time: due_time ? new Date(due_time).toISOString() : null,
      metadata: metadata && typeof metadata === 'object' ? metadata : {},
      created_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('terminal_todos')
      .insert(insertPayload)
      .select()
      .single();

    if (error) {
      console.error('[Todos API] Insert error:', error.message);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      todo: data,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

