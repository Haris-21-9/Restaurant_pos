export type SourceTerminal = 'POS' | 'KITCHEN' | 'DELIVERY' | 'MANAGER' | 'ADMIN' | 'SYSTEM';

export type TodoCategory =
  | 'CASH_SETTLEMENT'
  | 'TERMINAL_ERROR'
  | 'INVENTORY_86'
  | 'SHIFT_APPROVAL'
  | 'ORDER_OVERRIDE'
  | 'CUSTOM_TASK';

export type TodoPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type TodoStatus = 'pending' | 'in_progress' | 'completed';

export interface AdminTodo {
  id: string;
  title: string;
  description: string | null;
  source_terminal: SourceTerminal;
  category: TodoCategory;
  priority: TodoPriority;
  status: TodoStatus;
  due_date: string | null;
  assigned_to?: string | null;
  created_by?: string | null;
  related_entity_id?: string | null;
  metadata?: Record<string, any> | null;
  created_at: string;
  completed_at?: string | null;
  completed_by?: string | null;
}

export interface CreateTodoInput {
  title: string;
  description?: string;
  source_terminal: SourceTerminal;
  category: TodoCategory;
  priority: TodoPriority;
  status?: TodoStatus;
  due_date?: string | null;
  related_entity_id?: string | null;
  metadata?: Record<string, any>;
}

export interface TodoStats {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  urgentCount: number;
  cashHeldTotal: number;
}

