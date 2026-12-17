import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock del SDK de AWS: no se envía ningún email real durante los tests
const sesSend = vi.fn();
vi.mock('@aws-sdk/client-ses', () => ({
  SESClient: vi.fn(() => ({ send: sesSend })),
  SendEmailCommand: vi.fn((input: unknown) => ({ input })),
}));

import handler from '../api/send-summary';
import { parseTasksPayload, verifyFirebaseToken } from '../api/_summaryEmail';

function makeRes() {
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    headers: {} as Record<string, string>,
    setHeader(name: string, value: string) {
      this.headers[name] = value;
    },
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(body: unknown) {
      this.body = body;
    },
  };
  return res;
}

const validBody = { tasks: [{ title: 'Entregar PI', description: '', completed: false }] };

describe('parseTasksPayload', () => {
  it('rechaza un body sin lista de tareas', () => {
    expect(parseTasksPayload({ foo: 1 })).toBeNull();
  });

  it('rechaza una tarea con tipos incorrectos', () => {
    expect(parseTasksPayload({ tasks: [{ title: 'x', completed: 'si' }] })).toBeNull();
  });

  it('acepta un body válido enviado como string JSON', () => {
    expect(parseTasksPayload(JSON.stringify(validBody))).toEqual([
      { title: 'Entregar PI', description: '', completed: false },
    ]);
  });
});

describe('verifyFirebaseToken', () => {
  it('devuelve el email del token verificado', async () => {
    const fakeFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ users: [{ localId: 'uid-1', email: 'eze@mail.com' }] }),
    });

    await expect(verifyFirebaseToken('tok', 'key', fakeFetch as unknown as typeof fetch)).resolves.toEqual({
      uid: 'uid-1',
      email: 'eze@mail.com',
    });
  });

  it('devuelve null si Firebase rechaza el token', async () => {
    const fakeFetch = vi.fn().mockResolvedValue({ ok: false });
    await expect(verifyFirebaseToken('malo', 'key', fakeFetch as unknown as typeof fetch)).resolves.toBeNull();
  });
});

describe('handler /api/send-summary', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.FIREBASE_API_KEY = 'fake-key';
    process.env.SES_FROM_EMAIL = 'no-reply@ejemplo.com';
    process.env.AWS_REGION = 'us-east-1';
    sesSend.mockReset();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ users: [{ localId: 'uid-1', email: 'eze@mail.com' }] }),
      }),
    );
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.unstubAllGlobals();
  });

  it('responde 405 si el método no es POST', async () => {
    const res = makeRes();
    await handler({ method: 'GET', headers: {} }, res);
    expect(res.statusCode).toBe(405);
  });

  it('responde 401 si no viene el token', async () => {
    const res = makeRes();
    await handler({ method: 'POST', headers: {}, body: validBody }, res);
    expect(res.statusCode).toBe(401);
    expect(sesSend).not.toHaveBeenCalled();
  });

  it('responde 400 si el body es inválido', async () => {
    const res = makeRes();
    await handler(
      { method: 'POST', headers: { authorization: 'Bearer tok' }, body: { tasks: 'no' } },
      res,
    );
    expect(res.statusCode).toBe(400);
  });

  it('envía el email a la dirección del token verificado (no a la del body)', async () => {
    const res = makeRes();
    sesSend.mockResolvedValue({});

    await handler({ method: 'POST', headers: { authorization: 'Bearer tok' }, body: validBody }, res);

    expect(res.statusCode).toBe(200);
    const command = sesSend.mock.calls[0][0] as { input: { Destination: { ToAddresses: string[] } } };
    expect(command.input.Destination.ToAddresses).toEqual(['eze@mail.com']);
  });

  it('responde 502 si SES falla', async () => {
    const res = makeRes();
    sesSend.mockRejectedValue(new Error('SES caído'));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await handler({ method: 'POST', headers: { authorization: 'Bearer tok' }, body: validBody }, res);

    expect(res.statusCode).toBe(502);
    expect(res.body).toEqual({ error: 'No se pudo enviar el email. Intentá más tarde.' });
  });
});
