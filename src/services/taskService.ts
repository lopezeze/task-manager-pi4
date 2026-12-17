import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase';
import type { Task, TaskInput } from '../types/task';

const TASKS_COLLECTION = 'tasks';

/** Escucha en tiempo real solo las tareas del usuario indicado. */
export function subscribeToUserTasks(
  userId: string,
  onChange: (tasks: Task[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  const q = query(collection(db, TASKS_COLLECTION), where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const tasks = snapshot.docs.map(
        (document) => ({ ...(document.data() as Omit<Task, 'id'>), id: document.id }),
      );
      onChange(tasks);
    },
    onError,
  );
}

export async function createTaskDoc(userId: string, input: TaskInput): Promise<void> {
  const now = Date.now();
  await addDoc(collection(db, TASKS_COLLECTION), {
    userId,
    title: input.title,
    description: input.description,
    completed: false,
    createdAt: now,
    updatedAt: now,
  });
}

export async function updateTaskDoc(
  id: string,
  patch: Partial<TaskInput> & { completed?: boolean },
): Promise<void> {
  await updateDoc(doc(db, TASKS_COLLECTION, id), { ...patch, updatedAt: Date.now() });
}

export async function deleteTaskDoc(id: string): Promise<void> {
  await deleteDoc(doc(db, TASKS_COLLECTION, id));
}
