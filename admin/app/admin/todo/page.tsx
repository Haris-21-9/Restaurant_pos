import React, { useState, useEffect, useMemo, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import {
  AdminTodo,
  CreateTodoInput,
  SourceTerminal,
  TodoCategory,
  TodoPriority,
  TodoStatus,
  TodoStats,
} from "./types";
import { TodoHeader } from "./components/TodoHeader/TodoHeader";
import { TodoFilterBar } from "./components/TodoFilterBar/TodoFilterBar";
import { TodoKanbanBoard } from "./components/TodoKanbanBoard/TodoKanbanBoard";
import { TodoCard } from "./components/TodoCard/TodoCard";
import { TodoEmptyState } from "./components/TodoEmptyState/TodoEmptyState";
import { CreateTodoModal } from "./components/CreateTodoModal/CreateTodoModal";
import { TodoDetailModal } from "./components/TodoDetailModal/TodoDetailModal";
import "./page.css";

const INITIAL_OPERATIONAL_TASKS: AdminTodo[] = [
  {
    id: "todo-op-001",
    title: "Reconcile COD Cash: Rider Farhan",
    description: "Rider clocked out holding cash from 3 delivery orders. Collect and deposit into safe.",
    source_terminal: "DELIVERY",
    category: "CASH_SETTLEMENT",
    priority: "High",
    status: "pending",
    due_date: null,
    related_entity_id: "RIDER-FARHAN-01",
    metadata: {
      rider_name: "Farhan Ali",
      cod_held: 5090,
      orders_count: 3,
    },
    created_at: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    completed_at: null,
  },
  {
    id: "todo-op-002",
    title: "Kitchen Alert: Low Stock on Beef Mince",
    description: "Main kitchen reported inventory depletion below 5 units during dinner rush.",
    source_terminal: "KITCHEN",
    category: "INVENTORY_86",
    priority: "Urgent",
    status: "pending",
    due_date: null,
    related_entity_id: "STK-BEEF-09",
    metadata: {
      station: "Main Kitchen",
      stock_left: 4,
    },
    created_at: new Date(Date.now() - 42 * 60 * 1000).toISOString(),
    completed_at: null,
  },
  {
    id: "todo-op-003",
    title: "Cashier Shift Approval: Terminal #1",
    description: "Shift closing reconciliation submitted by Cashier Hamza. Verify till drawer.",
    source_terminal: "POS",
    category: "SHIFT_APPROVAL",
    priority: "Medium",
    status: "in_progress",
    due_date: null,
    related_entity_id: "SHIFT-8812",
    metadata: {
      cashier_name: "Hamza Tariq",
      closing_balance: 14250,
    },
    created_at: new Date(Date.now() - 75 * 60 * 1000).toISOString(),
    completed_at: null,
  },
];

export default function OperationalTodoHubPage() {
  const [tasks, setTasks] = useState<AdminTodo[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isTableMissing, setIsTableMissing] = useState<boolean>(false);
  const [selectedTerminal, setSelectedTerminal] = useState<SourceTerminal | "ALL">("ALL");
  const [selectedCategory, setSelectedCategory] = useState<TodoCategory | "ALL">("ALL");
  const [selectedPriority, setSelectedPriority] = useState<TodoPriority | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [showCompleted, setShowCompleted] = useState<boolean>(false);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [detailTask, setDetailTask] = useState<AdminTodo | null>(null);

  // Helper to persist local fallback tasks
  const persistLocalTasks = (taskList: AdminTodo[]) => {
    try {
      localStorage.setItem("admin_todos_local", JSON.stringify(taskList));
      window.dispatchEvent(new Event("admin_todos_updated"));
    } catch (e) {
      console.warn("Could not save to localStorage:", e);
    }
  };

  // Fetch live tasks from Supabase PostgreSQL (or fallback to local cache without network spam)
  const fetchTasks = useCallback(async (forceCheck = false) => {
    if (!forceCheck && typeof window !== "undefined" && sessionStorage.getItem("admin_todos_table_absent") === "true") {
      setIsTableMissing(true);
      const cached = localStorage.getItem("admin_todos_local");
      if (cached) {
        try {
          setTasks(JSON.parse(cached));
        } catch {
          setTasks(INITIAL_OPERATIONAL_TASKS);
          persistLocalTasks(INITIAL_OPERATIONAL_TASKS);
        }
      } else {
        setTasks(INITIAL_OPERATIONAL_TASKS);
        persistLocalTasks(INITIAL_OPERATIONAL_TASKS);
      }
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("admin_todos")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        // Table hasn't been created yet in Supabase
        if (error.code === "42P01" || error.code === "PGRST205") {
          setIsTableMissing(true);
          sessionStorage.setItem("admin_todos_table_absent", "true");
          const cached = localStorage.getItem("admin_todos_local");
          if (cached) {
            try {
              setTasks(JSON.parse(cached));
            } catch {
              setTasks(INITIAL_OPERATIONAL_TASKS);
              persistLocalTasks(INITIAL_OPERATIONAL_TASKS);
            }
          } else {
            setTasks(INITIAL_OPERATIONAL_TASKS);
            persistLocalTasks(INITIAL_OPERATIONAL_TASKS);
          }
        } else {
          console.error("Error fetching admin_todos:", error);
          toast.error("Failed to sync operational tasks");
        }
      } else {
        setIsTableMissing(false);
        sessionStorage.removeItem("admin_todos_table_absent");
        const fetched = (data as AdminTodo[]) || [];
        setTasks(fetched);
        persistLocalTasks(fetched);
      }
    } catch (err: any) {
      console.error("Fetch exception:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();

    // Setup Supabase Realtime channel for live multi-terminal sync
    const channel = supabase
      .channel("admin_todos_realtime_hub")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "admin_todos",
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newTodo = payload.new as AdminTodo;
            setTasks((prev) => {
              const updated = [newTodo, ...prev.filter((t) => t.id !== newTodo.id)];
              persistLocalTasks(updated);
              return updated;
            });
            toast.info(`New ${newTodo.source_terminal} Task: ${newTodo.title}`);
          } else if (payload.eventType === "UPDATE") {
            const updatedTodo = payload.new as AdminTodo;
            setTasks((prev) => {
              const updated = prev.map((t) => (t.id === updatedTodo.id ? updatedTodo : t));
              persistLocalTasks(updated);
              return updated;
            });
          } else if (payload.eventType === "DELETE") {
            const deletedId = (payload.old as { id: string }).id;
            setTasks((prev) => {
              const updated = prev.filter((t) => t.id !== deletedId);
              persistLocalTasks(updated);
              return updated;
            });
          }
        }
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          // Table or realtime publication not ready yet in Supabase
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchTasks]);

  // Handle task status transition
  const handleUpdateStatus = async (taskId: string, newStatus: TodoStatus) => {
    const previous = [...tasks];
    const completedAt = newStatus === "completed" ? new Date().toISOString() : null;

    // Optimistic update
    const nextTasks = tasks.map((t) =>
      t.id === taskId
        ? {
          ...t,
          status: newStatus,
          completed_at: completedAt,
        }
        : t
    );
    setTasks(nextTasks);
    persistLocalTasks(nextTasks);

    if (isTableMissing) {
      toast.success(
        newStatus === "completed"
          ? "Task resolved and cleared from active view"
          : `Task moved to ${newStatus.replace("_", " ")}`
      );
      return;
    }

    try {
      const { error } = await supabase
        .from("admin_todos")
        .update({
          status: newStatus,
          completed_at: completedAt,
        })
        .eq("id", taskId);

      if (error) throw error;
      toast.success(
        newStatus === "completed"
          ? "Task resolved and cleared from active view"
          : `Task moved to ${newStatus.replace("_", " ")}`
      );
    } catch (err: any) {
      console.error("Failed to update status:", err);
      toast.error(err.message || "Failed to update task status");
      setTasks(previous);
      persistLocalTasks(previous);
    }
  };

  // Handle task deletion
  const handleDeleteTask = async (taskId: string) => {
    const previous = [...tasks];
    const nextTasks = tasks.filter((t) => t.id !== taskId);
    setTasks(nextTasks);
    persistLocalTasks(nextTasks);

    if (isTableMissing) {
      toast.success("Operational task deleted");
      return;
    }

    try {
      const { error } = await supabase
        .from("admin_todos")
        .delete()
        .eq("id", taskId);

      if (error) throw error;
      toast.success("Operational task deleted");
    } catch (err: any) {
      console.error("Failed to delete task:", err);
      toast.error(err.message || "Failed to delete task");
      setTasks(previous);
      persistLocalTasks(previous);
    }
  };

  // Handle task creation
  const handleCreateTask = async (input: CreateTodoInput) => {
    const payload: AdminTodo = {
      id: crypto.randomUUID(),
      title: input.title.trim(),
      description: input.description?.trim() || null,
      source_terminal: input.source_terminal,
      category: input.category,
      priority: input.priority,
      status: "pending",
      due_date: input.due_date || null,
      related_entity_id: input.related_entity_id?.trim() || null,
      metadata: input.metadata || {},
      created_at: new Date().toISOString(),
      completed_at: null,
    };

    if (isTableMissing) {
      setTasks((prev) => {
        const updated = [payload, ...prev];
        persistLocalTasks(updated);
        return updated;
      });
      toast.success("Operational task created successfully (Saved locally)");
      return;
    }

    try {
      const { data, error } = await supabase
        .from("admin_todos")
        .insert({
          title: payload.title,
          description: payload.description,
          source_terminal: payload.source_terminal,
          category: payload.category,
          priority: payload.priority,
          status: payload.status,
          due_date: payload.due_date,
          related_entity_id: payload.related_entity_id,
          metadata: payload.metadata,
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        setTasks((prev) => {
          const updated = [data as AdminTodo, ...prev];
          persistLocalTasks(updated);
          return updated;
        });
        toast.success("Operational task created successfully");
      }
    } catch (err: any) {
      console.error("Failed to create task in Supabase:", err);
      // Fallback local persistence
      setTasks((prev) => {
        const updated = [payload, ...prev];
        persistLocalTasks(updated);
        return updated;
      });
      toast.success("Operational task saved locally");
    }
  };

  // Calculate live statistics
  const stats: TodoStats = useMemo(() => {
    let pendingCount = 0;
    let inProgressCount = 0;
    let completedCount = 0;
    let urgentCount = 0;
    let totalCodHeld = 0;

    for (const t of tasks) {
      if (t.status === "pending") pendingCount++;
      if (t.status === "in_progress") inProgressCount++;
      if (t.status === "completed") completedCount++;
      if (t.priority === "Urgent" && t.status !== "completed") urgentCount++;

      if (
        t.category === "CASH_SETTLEMENT" &&
        t.status !== "completed" &&
        t.metadata?.["cod_held"]
      ) {
        totalCodHeld += Number(t.metadata["cod_held"]) || 0;
      }
    }

    return {
      total: tasks.length,
      pending: pendingCount,
      inProgress: inProgressCount,
      completed: completedCount,
      urgentCount: urgentCount,
      cashHeldTotal: totalCodHeld,
    };
  }, [tasks]);

  // Filter tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (!showCompleted && task.status === "completed") {
        return false;
      }
      if (selectedTerminal !== "ALL" && task.source_terminal !== selectedTerminal) {
        return false;
      }
      if (selectedCategory !== "ALL" && task.category !== selectedCategory) {
        return false;
      }
      if (selectedPriority !== "ALL" && task.priority !== selectedPriority) {
        return false;
      }
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = task.title.toLowerCase().includes(query);
        const matchesDesc = task.description?.toLowerCase().includes(query);
        const matchesEntity = task.related_entity_id?.toLowerCase().includes(query);
        if (!matchesTitle && !matchesDesc && !matchesEntity) {
          return false;
        }
      }
      return true;
    });
  }, [tasks, selectedTerminal, selectedCategory, selectedPriority, searchQuery, showCompleted]);

  const hasActiveFilters =
    selectedTerminal !== "ALL" ||
    selectedCategory !== "ALL" ||
    selectedPriority !== "ALL" ||
    searchQuery.trim().length > 0;

  const handleClearFilters = () => {
    setSelectedTerminal("ALL");
    setSelectedCategory("ALL");
    setSelectedPriority("ALL");
    setSearchQuery("");
  };

  return (
    <div className="operational-todo-hub-page">
      {/* Metric Cards & Top Actions Header */}
      <TodoHeader
        stats={stats}
        onAddTask={() => setIsCreateModalOpen(true)}
        onRefresh={() => fetchTasks(true)}
      />

      {/* Filter and View Controls Bar */}
      <TodoFilterBar
        selectedTerminal={selectedTerminal}
        selectedCategory={selectedCategory}
        selectedPriority={selectedPriority}
        searchQuery={searchQuery}
        viewMode={viewMode}
        onSelectTerminal={setSelectedTerminal}
        onSelectCategory={setSelectedCategory}
        onSelectPriority={setSelectedPriority}
        onSearchChange={setSearchQuery}
        onViewModeChange={setViewMode}
        showCompleted={showCompleted}
        onToggleShowCompleted={() => setShowCompleted((prev) => !prev)}
        completedCount={stats.completed}
      />

      {/* Main Task Display Area */}
      {isLoading ? (
        <div className="operational-todo-hub-loading">
          <div className="operational-todo-hub-spinner" />
          <p>Syncing live operational tasks...</p>
        </div>
      ) : filteredTasks.length === 0 ? (
        <TodoEmptyState
          hasFilters={hasActiveFilters}
          onClearFilters={handleClearFilters}
          onAddTask={() => setIsCreateModalOpen(true)}
        />
      ) : viewMode === "kanban" ? (
        <TodoKanbanBoard
          tasks={filteredTasks}
          onStatusChange={handleUpdateStatus}
          onDeleteTask={handleDeleteTask}
          onSelectTask={setDetailTask}
          showCompleted={showCompleted}
        />
      ) : (
        <div className="operational-todo-hub-list-view-container">
          {filteredTasks.map((task) => (
            <TodoCard
              key={task.id}
              task={task}
              onStatusChange={handleUpdateStatus}
              onDelete={handleDeleteTask}
              onSelect={setDetailTask}
            />
          ))}
        </div>
      )}

      {/* Create Task Modal */}
      <CreateTodoModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreateTask={handleCreateTask}
      />

      {/* Detail & Resolve Task Modal */}
      <TodoDetailModal
        task={detailTask}
        isOpen={Boolean(detailTask)}
        onClose={() => setDetailTask(null)}
        onStatusChange={handleUpdateStatus}
        onDeleteTask={handleDeleteTask}
      />
    </div>
  );
}

