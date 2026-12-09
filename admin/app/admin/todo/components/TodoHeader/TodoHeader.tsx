import React from "react";
import {
  CheckSquare,
  Plus,
  RefreshCw,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Banknote,
  Activity,
  Layers,
} from "lucide-react";
import { TodoStats } from "../../types";
import "./TodoHeader.css";

interface TodoHeaderProps {
  stats?: TodoStats;
  onRefresh: () => void;
  onOpenCreateModal?: () => void;
  onAddTask?: () => void;
  isRefreshing?: boolean;
}

export const TodoHeader: React.FC<TodoHeaderProps> = ({
  stats,
  onRefresh,
  onOpenCreateModal,
  onAddTask,
  isRefreshing,
}) => {
  const handleOpenAdd = onOpenCreateModal || onAddTask || (() => {});
  const safeStats = {
    total: stats?.total ?? 0,
    pending: stats?.pending ?? 0,
    inProgress: stats?.inProgress ?? 0,
    completed: stats?.completed ?? 0,
    urgentCount: stats?.urgentCount ?? 0,
    cashHeldTotal: stats?.cashHeldTotal ?? 0,
  };
  return (
    <div className="todo-header-container">
      {/* Top Heading & Action Buttons */}
      <div className="todo-header-top">
        <div>
          <div className="todo-breadcrumbs">
            <span>System</span>
            <span>&gt;</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Operations Hub
            </span>
          </div>

          <div className="todo-title-row">
            <div className="todo-title-icon-wrap">
              <CheckSquare size={20} />
            </div>
            <div>
              <h1 className="todo-main-heading">Operational Tasks Hub</h1>
              <p className="todo-subtitle">
                Real-time operational queue synced across POS, Kitchen, Delivery, and Manager terminals.
              </p>
            </div>
          </div>
        </div>

        <div className="todo-action-group">
          <button
            type="button"
            className="btn-todo-refresh"
            onClick={onRefresh}
            title="Refresh tasks"
          >
            <RefreshCw size={14} className={isRefreshing ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            className="btn-add-todo"
            onClick={handleOpenAdd}
          >
            <Plus size={16} />
            <span>+ Add Operational Task</span>
          </button>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="todo-metrics-grid">
        {/* 1. Urgent / Critical Alert */}
        <div className="todo-metric-card">
          <div className="metric-icon-wrap urgent">
            <AlertTriangle size={20} />
          </div>
          <div className="metric-content">
            <span className="metric-label">Urgent Alerts</span>
            <div className="metric-number-row">
              <span className="metric-value">{safeStats.urgentCount}</span>
              {safeStats.urgentCount > 0 && <span className="pulsing-dot" />}
            </div>
          </div>
        </div>

        {/* 2. Pending Action */}
        <div className="todo-metric-card">
          <div className="metric-icon-wrap pending">
            <Clock size={20} />
          </div>
          <div className="metric-content">
            <span className="metric-label">Pending Action</span>
            <span className="metric-value">{safeStats.pending}</span>
          </div>
        </div>

        {/* 3. In Progress */}
        <div className="todo-metric-card">
          <div className="metric-icon-wrap progress">
            <Activity size={20} />
          </div>
          <div className="metric-content">
            <span className="metric-label">In Progress</span>
            <span className="metric-value">{safeStats.inProgress}</span>
          </div>
        </div>

        {/* 4. Resolved / Completed */}
        <div className="todo-metric-card">
          <div className="metric-icon-wrap completed">
            <CheckCircle2 size={20} />
          </div>
          <div className="metric-content">
            <span className="metric-label">Resolved</span>
            <span className="metric-value">{safeStats.completed}</span>
          </div>
        </div>

        {/* 5. COD Cash to Settle */}
        <div className="todo-metric-card">
          <div className="metric-icon-wrap cash">
            <Banknote size={20} />
          </div>
          <div className="metric-content">
            <span className="metric-label">COD Held in Field</span>
            <span className="metric-value font-mono">
              Rs. {safeStats.cashHeldTotal.toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TodoHeader;

