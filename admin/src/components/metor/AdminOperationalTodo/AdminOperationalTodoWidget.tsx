import React, { useState, useEffect, useCallback } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import {
  ClipboardCheck,
  Check,
  ArrowRight,
  AlertTriangle,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { AdminTodo } from "../../../../app/admin/todo/types";
import "./AdminOperationalTodoWidget.css";

export const AdminOperationalTodoWidget: React.FC = () => {
  const [tasks, setTasks] = useState<AdminTodo[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const loadFromLocalStorage = () => {
    try {
      const cached = localStorage.getItem("admin_todos_local");
      if (cached) {
        const parsed: AdminTodo[] = JSON.parse(cached);
        setTasks(parsed.filter((t) => t.status === "pending" || t.status === "in_progress"));
      } else {
        setTasks([]);
      }
    } catch {
      setTasks([]);
    }
  };

  const fetchWidgetTasks = useCallback(async () => {
    if (typeof window !== "undefined" && sessionStorage.getItem("admin_todos_table_absent") === "true") {
      loadFromLocalStorage();
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("admin_todos")
        .select("*")
        .in("status", ["pending", "in_progress"])
        .order("created_at", { ascending: false })
        .limit(10);

      if (error) {
        if (error.code === "42P01" || error.code === "PGRST205") {
          sessionStorage.setItem("admin_todos_table_absent", "true");
          loadFromLocalStorage();
        } else {
          console.error("Widget fetch error:", error);
        }
      } else {
        sessionStorage.removeItem("admin_todos_table_absent");
        setTasks((data as AdminTodo[]) || []);
      }
    } catch (e) {
      console.error("Widget fetch exception:", e);
      loadFromLocalStorage();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWidgetTasks();

    const handleLocalUpdate = () => {
      loadFromLocalStorage();
    };

    window.addEventListener("admin_todos_updated", handleLocalUpdate);
    window.addEventListener("storage", handleLocalUpdate);

    const channel = supabase
      .channel("admin_todos_dashboard_widget")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "admin_todos",
        },
        () => {
          fetchWidgetTasks();
        }
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          // Table or realtime publication not ready yet in Supabase
        }
      });

    return () => {
      window.removeEventListener("admin_todos_updated", handleLocalUpdate);
      window.removeEventListener("storage", handleLocalUpdate);
      supabase.removeChannel(channel);
    };
  }, [fetchWidgetTasks]);

  const handleResolveTask = async (taskId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const previous = [...tasks];
    const nextTasks = tasks.filter((t) => t.id !== taskId);
    setTasks(nextTasks);

    // Update localStorage cache
    try {
      const cached = localStorage.getItem("admin_todos_local");
      if (cached) {
        const parsed: AdminTodo[] = JSON.parse(cached);
        const updated = parsed.map((t) =>
          t.id === taskId
            ? { ...t, status: "completed" as const, completed_at: new Date().toISOString() }
            : t
        );
        localStorage.setItem("admin_todos_local", JSON.stringify(updated));
      }
    } catch { }

    try {
      const { error } = await supabase
        .from("admin_todos")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
        })
        .eq("id", taskId);

      if (error && error.code !== "42P01" && error.code !== "PGRST205") throw error;
      toast.success("Operational task marked resolved");
    } catch (err: any) {
      console.error("Error resolving task:", err);
      toast.error(err.message || "Failed to update task");
      setTasks(previous);
    }
  };

  return (
    <div className="admin-op-todo-widget">
      <div className="admin-op-todo-widget-header">
        <div className="admin-op-todo-widget-title-group">
          <div className="admin-op-todo-widget-icon">
            <ClipboardCheck size={18} />
          </div>
          <div>
            <h3 className="admin-op-todo-widget-title">
              Operational Task Hub
              {tasks.length > 0 && (
                <span className="admin-op-todo-widget-count">
                  {tasks.length} Action Needed
                </span>
              )}
            </h3>
          </div>
        </div>

        <div className="admin-op-todo-widget-actions">
          <Link to="/todo" className="admin-op-todo-widget-viewall-btn">
            Open Hub <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="admin-op-todo-widget-empty">
          <RotateCcw size={18} className="animate-spin mx-auto mb-1 text-primary" />
          <span>Syncing operational tasks...</span>
        </div>
      ) : tasks.length === 0 ? (
        <div className="admin-op-todo-widget-empty">
          <Sparkles size={20} className="mx-auto mb-1 text-emerald-500" />
          <p className="font-semibold text-foreground mb-0.5">All Clear</p>
          <span>No pending rider settlements, kitchen 86s, or terminal issues.</span>
        </div>
      ) : (
        <div className="admin-op-todo-widget-list">
          {tasks.map((task) => {
            const codAmount = task.metadata?.["cod_held"];
            return (
              <div key={task.id} className="admin-op-todo-widget-item">
                <button
                  type="button"
                  className="admin-op-todo-widget-check-btn"
                  title="Click to resolve and mark completed"
                  onClick={(e) => handleResolveTask(task.id, e)}
                >
                  <Check size={12} />
                </button>

                <div className="admin-op-todo-widget-content">
                  <div className="admin-op-todo-widget-item-title-row">
                    <h4 className="admin-op-todo-widget-item-title" title={task.title}>
                      {task.title}
                    </h4>
                  </div>

                  {task.description && (
                    <p className="admin-op-todo-widget-item-desc">
                      {task.description}
                    </p>
                  )}

                  <div className="admin-op-todo-widget-meta-row">
                    <span
                      className={`admin-op-todo-widget-badge-terminal ${task.source_terminal.toLowerCase()}`}
                    >
                      {task.source_terminal}
                    </span>

                    {task.priority === "Urgent" && (
                      <span className="text-[10px] font-bold text-rose-500 flex items-center gap-0.5">
                        <AlertTriangle size={10} /> Urgent
                      </span>
                    )}

                    {codAmount && (
                      <span className="admin-op-todo-widget-amount-pill">
                        Rs. {Number(codAmount).toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

