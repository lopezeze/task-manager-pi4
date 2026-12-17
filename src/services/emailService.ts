import type { SummaryTask } from '../utils/summary';
import { getCurrentIdToken } from './authService';

/**
 * Pide a la función serverless que envíe el resumen por email.
 * El frontend nunca toca AWS: solo llama a /api/send-summary con el token del usuario.
 */
export async function sendSummaryEmail(tasks: SummaryTask[]): Promise<void> {
  const token = await getCurrentIdToken();
  if (!token) {
    throw new Error('Tenés que iniciar sesión para enviar el resumen.');
  }

  let response: Response;
  try {
    response = await fetch('/api/send-summary', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ tasks }),
    });
  } catch {
    throw new Error('Sin conexión. Revisá tu internet e intentá de nuevo.');
  }

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? 'No se pudo enviar el resumen.');
  }
}
