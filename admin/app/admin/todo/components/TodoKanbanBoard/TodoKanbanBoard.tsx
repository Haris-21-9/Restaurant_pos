import React from "react";
import { Clock, Activity, CheckCircle2 } from "lucide-react";
import { AdminTodo, TodoStatus } from "../../types";
import { TodoCard } from "../TodoCard/TodoCard";
import "./TodoKanbanBoard.css";

interface TodoKanbanBoardProps {
  todos?: AdminTodo[];
  tasks?: AdminTodo[];
  onUpdateStatus?: (id: string, newStatus: TodoStatus) => Promise<void>;
  onStatusChange?: (id: string, newStatus: TodoStatus) => Promise<void>;
  onDelete?: ((todo: AdminTodo) => void) | ((taskId: string) => void) | ((val: any) => void);
  onDeleteTask?: ((taskId: string) => Promise<void>) | ((val: any) => void);
  onViewDetails?: (todo: AdminTodo) => void;
  onSelectTask?: (todo: AdminTodo) => void;
  showCompleted?: boolean;
}

export const TodoKanbanBoard: React.FC<TodoKanbanBoardProps> = ({
  todos,
  tasks,
  onUpdateStatus,
  onStatusChange,
  onDelete,
  onDeleteTask,
  onViewDetails,
  onSelectTask,
  showCompleted = false,
}) => {
  const allTasks = todos || tasks || [];
  const handleStatusChange = onUpdateStatus || onStatusChange || (async () => {});
  const handleDelete = (taskOrId: AdminTodo | string) => {
    const fn = onDelete || onDeleteTask;
    const id = typeof taskOrId === "string" ? taskOrId : taskOrId?.id;
    if (fn && id) (fn as any)(id);
  };
  const handleSelect = onViewDetails || onSelectTask || (() => {});
  const allColumns: {
    status: TodoStatus;
    title: string;
    icon: React.ReactNode;
    emptyText: string;
  }[] = [
    {
      status: "pending",
      title: "Pending Action",
      icon: <Clock size={16} className="text-amber-500" />,
      emptyText: "No pending tasks. Operational queue is clear!",
    },
    {
      status: "in_progress",
      title: "In Progress",
      icon: <Activity size={16} className="text-blue-500" />,
      emptyText: "No tasks actively being worked on.",
    },
    {
      status: "completed",
      title: "Resolved / Completed",
      icon: <CheckCircle2 size={16} className="text-emerald-500" />,
      emptyText: "Completed tasks will appear here.",
    },
  ];

  const columns = showCompleted
    ? allColumns
    : allColumns.filter((col) => col.status !== "completed");

  return (
    <div className="todo-kanban-grid">
      {columns.map((col) => {
        const colTodos = allTasks.filter((t) => t.status === col.status);

        return (
          <section key={col.status} className={`kanban-column ${col.status}`}>
            {/* Column Header */}
            <div className="kanban-column-header">
              <div className="column-title-group">
                {col.icon}
                <h2 className="column-title-text">{col.title}</h2>
              </div>
              <span className="column-count-badge">{colTodos.length}</span>
            </div>

            {/* Task Cards Stack */}
            <div className="kanban-cards-stack">
              {colTodos.length === 0 ? (
                <div className="column-empty-placeholder">
                  <p>{col.emptyText}</p>
                </div>
              ) : (
                colTodos.map((todo) => (
                  <TodoCard
                    key={todo.id}
                    todo={todo}
                    onStatusChange={handleStatusChange}
                    onDelete={handleDelete}
                    onSelect={handleSelect}
                  />
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
};

export default TodoKanbanBoard;

