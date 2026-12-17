import type { Task } from '../types/task';

/** Pendientes primero, y dentro de cada grupo, las más recientes arriba. */
export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort(
    (a, b) => Number(a.completed) - Number(b.completed) || b.createdAt - a.createdAt,
  );
}
