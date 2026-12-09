'use client';

import React, { useMemo } from 'react';
import { useTodos } from '@/context/TodoContext';
import TodoKanbanColumn from './TodoKanbanColumn';
import styles from './TodoKanbanBoard.module.css';

export default function TodoKanbanBoard() {
  const { filteredTodos } = useTodos();

  const pendingTodos = useMemo(
    () => filteredTodos.filter((t) => t.status === 'pending'),
    [filteredTodos]
  );

  const inProgressTodos = useMemo(
    () => filteredTodos.filter((t) => t.status === 'in_progress'),
    [filteredTodos]
  );

  const completedTodos = useMemo(
    () => filteredTodos.filter((t) => t.status === 'completed'),
    [filteredTodos]
  );

  return (
    <div className={styles.kanbanGrid}>
      <TodoKanbanColumn
        status="pending"
        title="Pending Dispatch"
        todos={pendingTodos}
      />
      <TodoKanbanColumn
        status="in_progress"
        title="In Progress / Actioning"
        todos={inProgressTodos}
      />
      <TodoKanbanColumn
        status="completed"
        title="Completed & Audited"
        todos={completedTodos}
      />
    </div>
  );
}

