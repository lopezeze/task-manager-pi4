import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import { sortTasks } from '../utils/tasks';
import {
  createTaskDoc,
  deleteTaskDoc,
  subscribeToUserTasks,
  updateTaskDoc,
} from '../services/taskService';
import type { Task, TaskInput } from '../types/task';

export function useTasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setTasks([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    // La suscripción en tiempo real se cancela al cambiar de usuario o desmontar
    const unsubscribe = subscribeToUserTasks(
      user.uid,
      (list) => {
        setTasks(sortTasks(list));
        setError(null);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setError('No pudimos cargar tus tareas. Recargá la página.');
        setLoading(false);
      },
    );

    return unsubscribe;
  }, [user]);

  const create = useCallback(
    async (input: TaskInput) => {
      if (!user) throw new Error('Tenés que iniciar sesión.');
      try {
        await createTaskDoc(user.uid, input);
      } catch (err) {
        console.error(err);
        throw new Error('No se pudo crear la tarea. Intentá de nuevo.');
      }
    },
    [user],
  );

  const update = useCallback(async (id: string, input: TaskInput) => {
    try {
      await updateTaskDoc(id, input);
    } catch (err) {
      console.error(err);
      throw new Error('No se pudo guardar los cambios.');
    }
  }, []);

  const toggle = useCallback(async (id: string, completed: boolean) => {
    try {
      await updateTaskDoc(id, { completed });
    } catch (err) {
      console.error(err);
      setError('No se pudo actualizar la tarea.');
    }
  }, []);

  const remove = useCallback(async (id: string) => {
    try {
      await deleteTaskDoc(id);
    } catch (err) {
      console.error(err);
      setError('No se pudo eliminar la tarea.');
    }
  }, []);

  return { tasks, loading, error, create, update, toggle, remove };
}
