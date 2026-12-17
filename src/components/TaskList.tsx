import { useState } from 'react';
import { TaskForm } from './TaskForm';
import type { Task, TaskInput } from '../types/task';

interface TaskListProps {
  tasks: Task[];
  onToggle: (id: string, completed: boolean) => void;
  onDelete: (id: string) => void;
  onSave: (id: string, input: TaskInput) => Promise<void>;
}

export function TaskList({ tasks, onToggle, onDelete, onSave }: TaskListProps) {
  if (tasks.length === 0) {
    return <p className="empty">Todavía no tenés tareas. Creá la primera arriba.</p>;
  }

  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          onToggle={onToggle}
          onDelete={onDelete}
          onSave={onSave}
        />
      ))}
    </ul>
  );
}

interface TaskItemProps {
  task: Task;
  onToggle: TaskListProps['onToggle'];
  onDelete: TaskListProps['onDelete'];
  onSave: TaskListProps['onSave'];
}

function TaskItem({ task, onToggle, onDelete, onSave }: TaskItemProps) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <li className="task-item">
        <TaskForm
          initial={{ title: task.title, description: task.description }}
          submitLabel="Guardar cambios"
          onSubmit={async (input) => {
            await onSave(task.id, input);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }

  return (
    <li className={task.completed ? 'task-item done' : 'task-item'}>
      <label className="task-title">
        <input
          type="checkbox"
          checked={task.completed}
          onChange={(e) => onToggle(task.id, e.target.checked)}
        />
        <span>{task.title}</span>
      </label>
      {task.description && <p className="task-description">{task.description}</p>}
      <div className="actions">
        <button type="button" className="secondary" onClick={() => setEditing(true)}>
          Editar
        </button>
        <button type="button" className="danger" onClick={() => onDelete(task.id)}>
          Eliminar
        </button>
      </div>
    </li>
  );
}
