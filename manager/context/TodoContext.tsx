'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { supabase, isSupabaseConfigured, subscribeToTodos } from '@/lib/supabaseClient';
import { TerminalTodo, TerminalTodoCategory, TerminalTodoPriority, TerminalTodoStatus, TerminalSource, TerminalTarget } from '@/lib/types';

interface TodoStats {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  urgent: number;
  totalCodHeld: number;
}

interface CreateTodoInput {
  title: string;
  description?: string;
  category: TerminalTodoCategory;
  priority: TerminalTodoPriority;
  target_terminal?: TerminalTarget;
  source_terminal?: TerminalSource;
  reference_id?: string;
  assigned_to_name?: string;
  due_time?: string;
  metadata?: Record<string, any>;
}

interface TodoContextType {
  todos: TerminalTodo[];
  filteredTodos: TerminalTodo[];
  stats: TodoStats;
  isLoading: boolean;
  searchQuery: string;
  filterCategory: string;
  filterPriority: string;
  filterSource: string;
  setSearchQuery: (q: string) => void;
  setFilterCategory: (c: string) => void;
  setFilterPriority: (p: string) => void;
  setFilterSource: (s: string) => void;
  createTodo: (input: CreateTodoInput) => Promise<boolean>;
  updateTodoStatus: (id: string, status: TerminalTodoStatus, completedByName?: string) => Promise<boolean>;
  updateTodo: (id: string, updates: Partial<TerminalTodo>) => Promise<boolean>;
  deleteTodo: (id: string) => Promise<boolean>;
  refreshTodos: () => Promise<void>;
  playUrgentChime: () => void;
}

const TodoContext = createContext<TodoContextType | undefined>(undefined);

function playAudioChime(isUrgent = false) {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const now = ctx.currentTime;
    if (isUrgent) {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, now); // A5
      osc.frequency.setValueAtTime(1174.66, now + 0.12); // D6
      osc.frequency.setValueAtTime(1479.98, now + 0.24); // F#6
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(659.25, now); // E5
      osc.frequency.setValueAtTime(880, now + 0.1); // A5
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  } catch {
    // Autoplay restrictions safely caught
  }
}

export function TodoProvider({ children }: { children: React.ReactNode }) {
  const [todos, setTodos] = useState<TerminalTodo[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterSource, setFilterSource] = useState('all');

  // Fetch todos from API / Supabase
  const refreshTodos = useCallback(async () => {
    try {
      const res = await fetch('/api/todos?target=MANAGER', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.todos)) {
          setTodos(json.todos);
          return;
        }
      }

      // Supabase direct fallback if API returns empty/fallback
      if (isSupabaseConfigured) {
        const { data } = await supabase
          .from('terminal_todos')
          .select('*')
          .in('target_terminal', ['MANAGER', 'ALL'])
          .order('created_at', { ascending: false })
          .limit(100);

        if (data) {
          setTodos(data as TerminalTodo[]);
        }
      }
    } catch (err) {
      console.warn('[TodoContext] Fetch todos warning:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    refreshTodos();
  }, [refreshTodos]);

  // Real-time Supabase Subscription
  useEffect(() => {
    const sub = subscribeToTodos((payload: any) => {
      const { eventType, new: newRecord, old: oldRecord } = payload;

      if (eventType === 'INSERT' && newRecord) {
        const target = String(newRecord.target_terminal || 'ALL').toUpperCase();
        if (target === 'MANAGER' || target === 'ALL') {
          if (newRecord.priority === 'Urgent') {
            playAudioChime(true);
          } else {
            playAudioChime(false);
          }
          setTodos((prev) => [newRecord as TerminalTodo, ...prev.filter((t) => t.id !== newRecord.id)]);
        }
      } else if (eventType === 'UPDATE' && newRecord) {
        setTodos((prev) =>
          prev.map((item) => (item.id === newRecord.id ? (newRecord as TerminalTodo) : item))
        );
      } else if (eventType === 'DELETE' && oldRecord) {
        setTodos((prev) => prev.filter((item) => item.id !== oldRecord.id));
      }
    });

    // 15-second heartbeat poll
    const interval = setInterval(() => {
      refreshTodos();
    }, 15000);

    return () => {
      sub.unsubscribe();
      clearInterval(interval);
    };
  }, [refreshTodos]);

  // Calculate live statistics
  const stats: TodoStats = useMemo(() => {
    let pending = 0;
    let inProgress = 0;
    let completed = 0;
    let urgent = 0;
    let totalCodHeld = 0;

    for (const t of todos) {
      if (t.status === 'pending') pending++;
      else if (t.status === 'in_progress') inProgress++;
      else if (t.status === 'completed') completed++;

      if ((t.priority === 'Urgent' || t.priority === 'High') && t.status !== 'completed') {
        urgent++;
      }

      if (t.category === 'COD_HANDOVER' && t.status !== 'completed') {
        const amt = Number(t.metadata?.total_cod_held ?? t.metadata?.amount ?? 0);
        if (!isNaN(amt)) totalCodHeld += amt;
      }
    }

    return {
      total: todos.length,
      pending,
      inProgress,
      completed,
      urgent,
      totalCodHeld,
    };
  }, [todos]);

  // Filtered todos for UI Kanban & lists
  const filteredTodos = useMemo(() => {
    return todos.filter((todo) => {
      if (filterCategory !== 'all' && todo.category !== filterCategory) return false;
      if (filterPriority !== 'all' && todo.priority !== filterPriority) return false;
      if (filterSource !== 'all' && todo.source_terminal !== filterSource) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesTitle = todo.title.toLowerCase().includes(q);
        const matchesDesc = (todo.description || '').toLowerCase().includes(q);
        const matchesRef = (todo.reference_id || '').toLowerCase().includes(q);
        const matchesAssignee = (todo.assigned_to_name || '').toLowerCase().includes(q);
        const matchesSource = todo.source_terminal.toLowerCase().includes(q);
        if (!matchesTitle && !matchesDesc && !matchesRef && !matchesAssignee && !matchesSource) {
          return false;
        }
      }

      return true;
    });
  }, [todos, filterCategory, filterPriority, filterSource, searchQuery]);

  // Actions
  const createTodo = async (input: CreateTodoInput): Promise<boolean> => {
    try {
      const res = await fetch('/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...input,
          source_terminal: input.source_terminal || 'MANAGER',
          target_terminal: input.target_terminal || 'MANAGER',
          created_by_name: 'Floor Manager',
        }),
      });

      if (res.ok) {
        const json = await res.json();
        if (json.success && json.todo) {
          setTodos((prev) => [json.todo, ...prev]);
          return true;
        }
      }
      return false;
    } catch (err) {
      console.error('[TodoContext] createTodo error:', err);
      return false;
    }
  };

  const updateTodoStatus = async (
    id: string,
    status: TerminalTodoStatus,
    completedByName?: string
  ): Promise<boolean> => {
    // Optimistic UI update
    setTodos((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          return {
            ...t,
            status,
            completed_at: status === 'completed' ? new Date().toISOString() : null,
            assigned_to_name: completedByName || t.assigned_to_name,
          };
        }
        return t;
      })
    );

    try {
      const res = await fetch(`/api/todos/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          completed_at: status === 'completed' ? new Date().toISOString() : null,
          assigned_to_name: completedByName,
        }),
      });

      if (!res.ok) {
        refreshTodos();
        return false;
      }
      return true;
    } catch (err) {
      console.error('[TodoContext] updateTodoStatus error:', err);
      refreshTodos();
      return false;
    }
  };

  const updateTodo = async (id: string, updates: Partial<TerminalTodo>): Promise<boolean> => {
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...updates } : t))
    );

    try {
      const res = await fetch(`/api/todos/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });

      if (!res.ok) {
        refreshTodos();
        return false;
      }
      return true;
    } catch (err) {
      console.error('[TodoContext] updateTodo error:', err);
      refreshTodos();
      return false;
    }
  };

  const deleteTodo = async (id: string): Promise<boolean> => {
    setTodos((prev) => prev.filter((t) => t.id !== id));

    try {
      const res = await fetch(`/api/todos/${id}`, {
        method: 'DELETE',
      });
      return res.ok;
    } catch (err) {
      console.error('[TodoContext] deleteTodo error:', err);
      refreshTodos();
      return false;
    }
  };

  return (
    <TodoContext.Provider
      value={{
        todos,
        filteredTodos,
        stats,
        isLoading,
        searchQuery,
        filterCategory,
        filterPriority,
        filterSource,
        setSearchQuery,
        setFilterCategory,
        setFilterPriority,
        setFilterSource,
        createTodo,
        updateTodoStatus,
        updateTodo,
        deleteTodo,
        refreshTodos,
        playUrgentChime: () => playAudioChime(true),
      }}
    >
      {children}
    </TodoContext.Provider>
  );
}

export function useTodos() {
  const ctx = useContext(TodoContext);
  if (!ctx) {
    throw new Error('useTodos must be used within a TodoProvider');
  }
  return ctx;
}

