import React from "react";
import { createPortal } from "react-dom";
import {
  X,
  CheckSquare,
  Clock,
  Check,
  Play,
  RotateCcw,
  Trash2,
  Calendar,
  AlertTriangle,
  Banknote,
} from "lucide-react";
import { AdminTodo, TodoStatus } from "../../types";
import "./TodoDetailModal.css";

interface TodoDetailModalProps {
  todo?: AdminTodo | null;
  task?: AdminTodo | null;
  isOpen?: boolean;
  onClose: () => void;
  onUpdateStatus?: (id: string, newStatus: TodoStatus) => Promise<void>;
  onStatusChange?: (id: string, newStatus: TodoStatus) => Promise<void>;
  onDelete?: ((todo: AdminTodo) => void) | ((id: string) => void) | ((val: any) => void);
  onDeleteTask?: ((taskId: string) => Promise<void>) | ((val: any) => void);
}

export const TodoDetailModal: React.FC<TodoDetailModalProps> = ({
  todo: directTodo,
  task,
  isOpen,
  onClose,
  onUpdateStatus,
  onStatusChange,
  onDelete,
  onDeleteTask,
}) => {
  const todo = directTodo || task;
  if (!todo || (isOpen !== undefined && !isOpen)) return null;

  const handleStatusChange = onUpdateStatus || onStatusChange || (async () => {});
  const handleDelete = () => {
    const fn = onDelete || onDeleteTask;
    if (fn) (fn as any)(todo.id);
    onClose();
  };

  const amount = todo.metadata?.["amount"] || todo.metadata?.["cod_held"];

  return createPortal(
    <div className="detail-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="detail-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="detail-modal-header">
          <h3>
            <CheckSquare size={18} className="text-blue-500" />
            <span>Task Operational Details</span>
          </h3>
          <button type="button" className="btn-modal-close" onClick={onClose} title="Close modal">
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="detail-modal-body">
          {/* Badges */}
          <div className="detail-badges-row">
            <span className={`terminal-source-badge ${todo.source_terminal.toLowerCase()}`}>
              {todo.source_terminal}
            </span>
            <span className={`priority-badge ${todo.priority.toLowerCase()}`}>
              {todo.priority === "Urgent" && <AlertTriangle size={10} />}
              {todo.priority} Priority
            </span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {todo.category.replace(/_/g, " ")}
            </span>
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded ${
                todo.status === "completed"
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : todo.status === "in_progress"
                  ? "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                  : "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
              }`}
            >
              {todo.status === "completed" ? "Completed" : todo.status === "in_progress" ? "In Progress" : "Pending"}
            </span>
          </div>

          {/* Title */}
          <h2 className="detail-title">{todo.title}</h2>

          {/* Description */}
          {todo.description && (
            <div className="detail-desc-box">
              <p className="m-0 whitespace-pre-wrap">{todo.description}</p>
            </div>
          )}

          {/* Grid Stats */}
          <div className="detail-grid">
            {amount != null && (
              <div className="detail-stat-box">
                <span className="stat-label">Associated Cash</span>
                <span className="stat-val font-mono text-emerald-600">
                  Rs. {Number(amount).toLocaleString()}
                </span>
              </div>
            )}

            {todo.related_entity_id && (
              <div className="detail-stat-box">
                <span className="stat-label">Reference ID</span>
                <span className="stat-val">{todo.related_entity_id}</span>
              </div>
            )}

            <div className="detail-stat-box">
              <span className="stat-label">Created At</span>
              <span className="stat-val text-xs">
                {new Date(todo.created_at).toLocaleString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>

            {todo.due_date && (
              <div className="detail-stat-box">
                <span className="stat-label">Due Date</span>
                <span className="stat-val text-xs">
                  {new Date(todo.due_date).toLocaleString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="detail-modal-footer">
          <button
            type="button"
            className="card-action-btn icon-only"
            onClick={handleDelete}
            title="Delete task"
          >
            <Trash2 size={16} />
            <span className="text-xs">Delete</span>
          </button>

          <div className="footer-action-group">
            {todo.status === "pending" && (
              <button
                type="button"
                className="card-action-btn start"
                onClick={async () => {
                  await handleStatusChange(todo.id, "in_progress");
                  onClose();
                }}
              >
                <Play size={12} />
                <span>Mark In Progress</span>
              </button>
            )}

            {todo.status !== "completed" && (
              <button
                type="button"
                className="card-action-btn complete font-bold px-3 py-1.5"
                onClick={async () => {
                  await handleStatusChange(todo.id, "completed");
                  onClose();
                }}
              >
                <Check size={14} />
                <span>Resolve Task</span>
              </button>
            )}

            {todo.status === "completed" && (
              <button
                type="button"
                className="card-action-btn reopen"
                onClick={async () => {
                  await handleStatusChange(todo.id, "pending");
                  onClose();
                }}
              >
                <RotateCcw size={12} />
                <span>Reopen</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default TodoDetailModal;

