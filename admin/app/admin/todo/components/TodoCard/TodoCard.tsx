import React from "react";
import {
  Truck,
  Monitor,
  Flame,
  ShieldAlert,
  Server,
  Terminal,
  AlertTriangle,
  Clock,
  Check,
  Play,
  RotateCcw,
  Trash2,
  Eye,
  Banknote,
} from "lucide-react";
import { AdminTodo, SourceTerminal, TodoPriority } from "../../types";
import "./TodoCard.css";

interface TodoCardProps {
  todo?: AdminTodo;
  task?: AdminTodo;
  onUpdateStatus?: (id: string, newStatus: "pending" | "in_progress" | "completed") => Promise<void>;
  onStatusChange?: (id: string, newStatus: "pending" | "in_progress" | "completed") => Promise<void>;
  onDelete: ((todo: AdminTodo) => void) | ((taskId: string) => void) | ((val: any) => void);
  onViewDetails?: (todo: AdminTodo) => void;
  onSelect?: (todo: AdminTodo) => void;
}

export const TodoCard: React.FC<TodoCardProps> = ({
  todo: directTodo,
  task,
  onUpdateStatus,
  onStatusChange,
  onDelete,
  onViewDetails,
  onSelect,
}) => {
  const todo = directTodo || task;
  if (!todo) return null;

  const handleStatusChange = onUpdateStatus || onStatusChange || (async () => {});
  const handleSelect = onViewDetails || onSelect || (() => {});
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (typeof onDelete === "function") {
      (onDelete as any)(todo.id);
    }
  };
  const getTerminalIcon = (t: SourceTerminal) => {
    switch (t) {
      case "DELIVERY":
        return <Truck size={12} />;
      case "POS":
        return <Monitor size={12} />;
      case "KITCHEN":
        return <Flame size={12} />;
      case "MANAGER":
        return <ShieldAlert size={12} />;
      case "SYSTEM":
        return <Server size={12} />;
      default:
        return <Terminal size={12} />;
    }
  };

  const formatTimeAgo = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffSec = Math.floor(diffMs / 1000);
      const diffMin = Math.floor(diffSec / 60);
      const diffHrs = Math.floor(diffMin / 60);
      const diffDays = Math.floor(diffHrs / 24);

      if (diffSec < 60) return "Just now";
      if (diffMin < 60) return `${diffMin}m ago`;
      if (diffHrs < 24) return `${diffHrs}h ago`;
      if (diffDays === 1) return "Yesterday";
      return `${diffDays}d ago`;
    } catch {
      return dateStr;
    }
  };

  const amount = todo.metadata?.["amount"] || todo.metadata?.["cod_held"];

  return (
    <article
      className={`todo-card-item ${todo.status === "completed" ? "completed-task" : ""}`}
      onClick={() => handleSelect(todo)}
    >
      {/* Top Source Terminal & Priority Badges */}
      <div className="card-top-row">
        <span className={`terminal-source-badge ${todo.source_terminal.toLowerCase()}`}>
          {getTerminalIcon(todo.source_terminal)}
          <span>{todo.source_terminal}</span>
        </span>

        <span className={`priority-badge ${todo.priority.toLowerCase()}`}>
          {todo.priority === "Urgent" && <AlertTriangle size={10} />}
          <span>{todo.priority}</span>
        </span>
      </div>

      {/* Title & Description */}
      <div>
        <h3 className="card-title-text">{todo.title}</h3>
        {todo.description && (
          <p className="card-desc-text mt-1">{todo.description}</p>
        )}
      </div>

      {/* Metadata Highlights (COD Amount, Rider, Order #) */}
      {(amount || todo.related_entity_id || todo.metadata?.["rider_name"]) && (
        <div className="card-metadata-box" onClick={(e) => e.stopPropagation()}>
          {amount != null && (
            <span className="cash-highlight">
              Rs. {Number(amount).toLocaleString()}
            </span>
          )}
          {todo.metadata?.["rider_name"] && (
            <span className="entity-highlight">
              Rider: {todo.metadata["rider_name"]}
            </span>
          )}
          {todo.related_entity_id && !todo.metadata?.["rider_name"] && (
            <span className="entity-highlight">
              Ref: {todo.related_entity_id}
            </span>
          )}
        </div>
      )}

      {/* Bottom Row: Timestamp & Quick Action Buttons */}
      <div className="card-footer-row" onClick={(e) => e.stopPropagation()}>
        <div className="card-time-ago">
          <Clock size={11} />
          <span>{formatTimeAgo(todo.created_at)}</span>
        </div>

        <div className="card-actions-group">
          {todo.status === "pending" && (
            <button
              type="button"
              className="card-action-btn start"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                handleStatusChange(todo.id, "in_progress");
              }}
              title="Start task"
            >
              <Play size={10} />
              <span>Start</span>
            </button>
          )}

          {todo.status !== "completed" && (
            <button
              type="button"
              className="card-action-btn complete"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                handleStatusChange(todo.id, "completed");
              }}
              title="Resolve / Mark as Complete"
            >
              <Check size={11} />
              <span>Resolve</span>
            </button>
          )}

          {todo.status === "completed" && (
            <button
              type="button"
              className="card-action-btn reopen"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                handleStatusChange(todo.id, "pending");
              }}
              title="Reopen task"
            >
              <RotateCcw size={10} />
              <span>Reopen</span>
            </button>
          )}

          <button
            type="button"
            className="card-action-btn icon-only"
            onClick={handleDelete}
            title="Delete task"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </article>
  );
};

export default TodoCard;

