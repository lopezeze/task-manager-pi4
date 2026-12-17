import type { SummaryTask } from '../src/utils/summary';

export const MAX_TASKS = 500;
const TITLE_MAX = 120;
const DESCRIPTION_MAX = 1000;

export interface VerifiedUser {
  uid: string;
  email: string;
}

/**
 * Verifica el ID token de Firebase llamando al endpoint accounts:lookup.
 * Así no hace falta una service account: el email que se usa sale del token verificado,
 * nunca del body del request.
 */
export async function verifyFirebaseToken(
  idToken: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<VerifiedUser | null> {
  const response = await fetchImpl(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    },
  );

  if (!response.ok) return null;

  const data = (await response.json()) as { users?: { localId?: string; email?: string }[] };
  const user = data.users?.[0];
  if (!user?.email) return null;

  return { uid: user.localId ?? '', email: user.email };
}

/** Valida el body recibido y devuelve las tareas, o null si el formato no es válido. */
export function parseTasksPayload(body: unknown): SummaryTask[] | null {
  let parsed = body;
  if (typeof body === 'string') {
    try {
      parsed = JSON.parse(body);
    } catch {
      return null;
    }
  }

  if (typeof parsed !== 'object' || parsed === null) return null;
  const tasks = (parsed as { tasks?: unknown }).tasks;
  if (!Array.isArray(tasks) || tasks.length > MAX_TASKS) return null;

  const result: SummaryTask[] = [];
  for (const item of tasks) {
    if (typeof item !== 'object' || item === null) return null;
    const { title, description, completed } = item as Record<string, unknown>;

    if (typeof title !== 'string' || title.trim().length === 0 || title.length > TITLE_MAX) return null;
    if (description !== undefined && (typeof description !== 'string' || description.length > DESCRIPTION_MAX)) return null;
    if (typeof completed !== 'boolean') return null;

    result.push({
      title: title.trim(),
      description: typeof description === 'string' ? description : undefined,
      completed,
    });
  }

  return result;
}
