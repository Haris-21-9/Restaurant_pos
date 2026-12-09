import React from "react";
import {
  Search,
  Kanban,
  List,
  Filter,
  Truck,
  Monitor,
  Flame,
  ShieldAlert,
  Server,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { SourceTerminal, TodoCategory, TodoPriority } from "../../types";
import "./TodoFilterBar.css";

interface TodoFilterBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedTerminal: SourceTerminal | "ALL" | string;
  onTerminalChange?: (t: any) => void;
  onSelectTerminal?: (t: any) => void;
  selectedCategory: TodoCategory | "ALL" | string;
  onCategoryChange?: (c: any) => void;
  onSelectCategory?: (c: any) => void;
  selectedPriority: TodoPriority | "ALL" | string;
  onPriorityChange?: (p: any) => void;
  onSelectPriority?: (p: any) => void;
  viewMode: "kanban" | "list";
  onViewModeChange: (m: "kanban" | "list") => void;
  showCompleted?: boolean;
  onToggleShowCompleted?: () => void;
  completedCount?: number;
}

export const TodoFilterBar: React.FC<TodoFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  selectedTerminal,
  onTerminalChange,
  onSelectTerminal,
  selectedCategory,
  onCategoryChange,
  onSelectCategory,
  selectedPriority,
  onPriorityChange,
  onSelectPriority,
  viewMode,
  onViewModeChange,
  showCompleted = false,
  onToggleShowCompleted,
  completedCount = 0,
}) => {
  const handleTerminal = onTerminalChange || onSelectTerminal || (() => {});
  const handleCategory = onCategoryChange || onSelectCategory || (() => {});
  const handlePriority = onPriorityChange || onSelectPriority || (() => {});
  const terminals: { key: string; label: string; icon: React.ReactNode }[] = [
    { key: "ALL", label: "All Terminals", icon: <Filter size={12} /> },
    { key: "DELIVERY", label: "Delivery (Riders)", icon: <Truck size={12} /> },
    { key: "POS", label: "POS Front Desk", icon: <Monitor size={12} /> },
    { key: "KITCHEN", label: "Kitchen (KDS)", icon: <Flame size={12} /> },
    { key: "MANAGER", label: "Manager", icon: <ShieldAlert size={12} /> },
    { key: "SYSTEM", label: "System Triggers", icon: <Server size={12} /> },
  ];

  return (
    <div className="todo-filter-bar-container">
      {/* Top Search, Completed Toggle & View Mode Switcher */}
      <div className="todo-filter-row-top">
        <div className="todo-search-wrap">
          <Search size={15} className="text-slate-400" />
          <input
            type="text"
            placeholder="Search operational tasks, rider name, order #..."
            className="todo-search-input"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="text-xs text-slate-400 hover:text-slate-600"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onToggleShowCompleted && (
            <button
              type="button"
              className={`btn-toggle-completed ${showCompleted ? "active" : ""}`}
              onClick={onToggleShowCompleted}
              title={showCompleted ? "Hide resolved tasks" : "Show resolved/completed tasks"}
            >
              <CheckCircle2 size={13} />
              <span>{showCompleted ? "Hide Completed" : "Show Completed"}</span>
              {completedCount > 0 && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {completedCount}
                </span>
              )}
            </button>
          )}

          <div className="todo-view-mode-toggle">
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === "kanban" ? "active" : ""}`}
              onClick={() => onViewModeChange("kanban")}
            >
              <Kanban size={14} />
              <span>Kanban Board</span>
            </button>
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === "list" ? "active" : ""}`}
              onClick={() => onViewModeChange("list")}
            >
              <List size={14} />
              <span>List Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* Secondary Row: Terminal Filter Pills & Dropdowns */}
      <div className="todo-filter-row-bottom">
        <div className="terminal-pills-group">
          {terminals.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`terminal-pill-btn ${selectedTerminal === t.key ? "active" : ""}`}
              onClick={() => handleTerminal(t.key)}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="filter-select-group">
          <select
            className="filter-select-input"
            value={selectedCategory}
            onChange={(e) => handleCategory(e.target.value)}
          >
            <option value="ALL">All Categories</option>
            <option value="CASH_SETTLEMENT">Cash Settlement</option>
            <option value="TERMINAL_ERROR">Terminal Error</option>
            <option value="INVENTORY_86">Inventory 86</option>
            <option value="SHIFT_APPROVAL">Shift Approval</option>
            <option value="ORDER_OVERRIDE">Order Override</option>
            <option value="CUSTOM_TASK">Custom Task</option>
          </select>

          <select
            className="filter-select-input"
            value={selectedPriority}
            onChange={(e) => handlePriority(e.target.value)}
          >
            <option value="ALL">All Priorities</option>
            <option value="Urgent">Urgent Only</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>
      </div>
    </div>
  );
};

export default TodoFilterBar;

