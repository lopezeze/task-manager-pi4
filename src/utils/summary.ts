export interface SummaryTask {
  title: string;
  description?: string;
  completed: boolean;
}

export interface TaskSummary {
  total: number;
  completed: number;
  pending: number;
  text: string;
}

/**
 * Arma el resumen en texto plano que se envía por email.
 * Se usa tanto en el frontend como en la función serverless (api/send-summary.ts),
 * por eso vive en src/utils y no depende del DOM.
 */
export function buildSummary(tasks: SummaryTask[]): TaskSummary {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const pending = total - completed;

  const detail = tasks.length
    ? tasks.map((task) => `- [${task.completed ? 'x' : ' '}] ${task.title}`)
    : ['(no tenés tareas cargadas)'];

  const text = [
    'Resumen de tus tareas',
    '',
    `Total: ${total}`,
    `Completadas: ${completed}`,
    `Pendientes: ${pending}`,
    '',
    'Detalle:',
    ...detail,
  ].join('\n');

  return { total, completed, pending, text };
}
