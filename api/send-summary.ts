import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import { buildSummary } from '../src/utils/summary';
import { parseTasksPayload, verifyFirebaseToken } from './_summaryEmail';

// Tipos mínimos de los objetos req/res de Vercel (evita depender de @vercel/node)
interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ApiResponse {
  setHeader(name: string, value: string): void;
  status(code: number): ApiResponse;
  json(body: unknown): void;
}

/**
 * POST /api/send-summary
 * Headers: Authorization: Bearer <Firebase ID token>
 * Body: { tasks: [{ title, description?, completed }] }
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método no permitido.' });
  }

  const apiKey = process.env.FIREBASE_API_KEY;
  const fromEmail = process.env.SES_FROM_EMAIL;
  const region = process.env.AWS_REGION;
  if (!apiKey || !fromEmail || !region) {
    console.error('Faltan variables de entorno del servidor');
    return res.status(500).json({ error: 'El servidor no está configurado correctamente.' });
  }

  const header = req.headers.authorization;
  const token = typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) {
    return res.status(401).json({ error: 'Tenés que iniciar sesión.' });
  }

  const user = await verifyFirebaseToken(token, apiKey);
  if (!user) {
    return res.status(401).json({ error: 'Tu sesión expiró. Volvé a iniciar sesión.' });
  }

  const tasks = parseTasksPayload(req.body);
  if (!tasks) {
    return res.status(400).json({ error: 'Los datos de las tareas no son válidos.' });
  }

  const summary = buildSummary(tasks);

  try {
    // Las credenciales de AWS se leen de variables de entorno del servidor, nunca llegan al navegador
    const ses = new SESClient({ region });
    await ses.send(
      new SendEmailCommand({
        Source: fromEmail,
        Destination: { ToAddresses: [user.email] },
        Message: {
          Subject: { Data: 'Resumen de tus tareas' },
          Body: { Text: { Data: summary.text } },
        },
      }),
    );
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Error al enviar el email con SES', error);
    return res.status(502).json({ error: 'No se pudo enviar el email. Intentá más tarde.' });
  }
}
