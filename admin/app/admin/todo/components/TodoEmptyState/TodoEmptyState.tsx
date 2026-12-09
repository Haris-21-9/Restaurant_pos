import React from "react";
import { CheckCircle2, Plus } from "lucide-react";
import "./TodoEmptyState.css";

interface TodoEmptyStateProps {
  hasFilters: boolean;
  onClearFilters?: () => void;
  onAddTask?: () => void;
}

export const TodoEmptyState: React.FC<TodoEmptyStateProps> = ({
  hasFilters,
  onClearFilters,
  onAddTask,
}) => {
  return (
    <div className="todo-empty-state">
      <div className="todo-empty-state-icon-wrap">
        <CheckCircle2 size={28} />
      </div>
      <h3 className="todo-empty-state-title">
        {hasFilters ? "No Tasks Match Filters" : "All Operational Tasks Clear"}
      </h3>
      <p className="todo-empty-state-desc">
        {hasFilters
          ? "There are no operational tasks matching your active terminal, category, or priority filters."
          : "All terminal requests, COD reconciliations, and kitchen notices are up to date."}
      </p>
      {hasFilters ? (
        <button
          type="button"
          className="todo-empty-state-action-btn"
          onClick={onClearFilters}
        >
          Reset Filters
        </button>
      ) : (
        <button
          type="button"
          className="todo-empty-state-action-btn"
          onClick={onAddTask}
        >
          <Plus size={15} /> Create Operational Task
        </button>
      )}
    </div>
  );
};

