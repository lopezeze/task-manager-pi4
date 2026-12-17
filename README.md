# Gestor de tareas: Proyecto Integrador 4

SPA de gestión de tareas construida con React + TypeScript. Permite registrarse, iniciar sesión, administrar tareas en tiempo real (persistidas en Firestore, visibles solo para su dueño) y recibir un resumen por email enviado con AWS SES desde una función serverless.

**URL de producción:** `https://<tu-proyecto>.vercel.app` *(completar después del deploy)*
**Repositorio:** `https://github.com/lopezeze/task-manager-pi4`

## Stack

- **Frontend:** React 18 + TypeScript + React Router 6 + Vite
- **Autenticación y base de datos:** Firebase Auth (email/contraseña y Google) + Cloud Firestore
- **Email:** AWS SES, invocado desde una Vercel Function (`api/send-summary.ts`)
- **Tests:** Vitest + React Testing Library + jsdom
- **Deploy:** Vercel

## Estructura

```
src/
  components/   UI reutilizable (TaskForm, TaskList)
  pages/        Vistas (AuthPage, TasksPage)
  routes/       Rutas privadas (ProtectedRoute)
  hooks/        Estado compartido y lógica de React (useAuth, useTasks)
  services/     Integraciones externas (Firebase Auth, Firestore, llamada a la función)
  utils/        Validaciones, resumen, mensajes de error (sin dependencias de React)
  types/        Tipos compartidos (Task, TaskInput)
api/
  send-summary.ts   Función serverless: verifica al usuario y envía el email con SES
  _summaryEmail.ts  Lógica auxiliar de la función (verificación de token, validación)
tests/          Unit tests, tests de componentes y de la función con mocks
firestore.rules Reglas de seguridad de Firestore
```

## Decisiones de arquitectura

- **Separación por capas.** Los componentes solo describen qué se muestra. Los datos vienen de `hooks/` y las llamadas a Firebase o a la API viven en `services/`. Así, cambiar de Firestore a otra base no obliga a tocar la UI.
- **Carpeta `api/` en lugar de `functions/`.** La consigna sugería `functions/`, pero Vercel solo detecta funciones serverless dentro de `api/`. Por eso la función está ahí.
- **Las credenciales de AWS nunca llegan al frontend.** El navegador llama a `/api/send-summary`, y la función usa las variables de entorno del servidor para hablar con SES.
- **La función verifica al usuario.** El frontend envía el ID token de Firebase en el header `Authorization`. La función lo valida contra Firebase (`accounts:lookup`) y toma el email de ahí, nunca del body. Así nadie puede pedir que se envíe un resumen a una dirección ajena.
- **Seguridad en Firestore.** Las reglas en `firestore.rules` permiten leer, editar y borrar solo las tareas cuyo `userId` coincide con el usuario autenticado, y validan tipos y largos al crear o editar.
- **Suscripción en tiempo real.** `useTasks` usa `onSnapshot` y cancela la suscripción al cambiar de usuario o desmontar el componente, para evitar memory leaks.
- **Estado de carga antes de redirigir.** `ProtectedRoute` no manda al login mientras Firebase todavía no confirmó la sesión, así no hay redirecciones falsas al recargar.
- **Errores de Firebase traducidos.** `utils/errors.ts` convierte códigos como `auth/wrong-password` en mensajes comprensibles.

## Flujo del envío de email

1. El usuario toca **Enviar resumen por email**.
2. `TasksPage` arma la lista de tareas y llama a `sendSummaryEmail` (`services/emailService.ts`).
3. El servicio obtiene el ID token del usuario y hace `POST /api/send-summary` con `Authorization: Bearer <token>`.
4. La función verifica el token con Firebase y obtiene el email del usuario.
5. Valida el body, arma el texto del resumen (`utils/summary.ts`) y lo envía con `SendEmailCommand` de AWS SES.
6. Responde `200` si se envió, o un error claro (`401`, `400`, `502`) si algo falló. La UI muestra cada estado (cargando, éxito, error).

## Variables de entorno

Copiá `.env.example` a `.env` y completá los valores. **El archivo `.env` nunca se sube al repositorio.**

| Variable | Dónde se usa | Descripción |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | Frontend | API key web de Firebase |
| `VITE_FIREBASE_AUTH_DOMAIN` | Frontend | Dominio de autenticación de Firebase |
| `VITE_FIREBASE_PROJECT_ID` | Frontend | ID del proyecto de Firebase |
| `VITE_FIREBASE_STORAGE_BUCKET` | Frontend | Bucket de Storage (no se usa, pero Firebase lo pide) |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Frontend | Sender ID de Firebase |
| `VITE_FIREBASE_APP_ID` | Frontend | App ID de Firebase |
| `FIREBASE_API_KEY` | Función | Misma API key, para verificar tokens |
| `AWS_REGION` | Función | Región de SES, por ejemplo `us-east-1` |
| `AWS_ACCESS_KEY_ID` | Función | Access key de un usuario IAM con permiso `ses:SendEmail` |
| `AWS_SECRET_ACCESS_KEY` | Función | Secret key del mismo usuario IAM |
| `SES_FROM_EMAIL` | Función | Email verificado en SES que envía el resumen |

Las variables del frontend empiezan con `VITE_` para que Vite las exponga al navegador. Las de la función no llevan ese prefijo, así quedan solo en el servidor.

## Instalación y ejecución local

```bash
npm install
cp .env.example .env     # completar los valores
npm run dev              # frontend en http://localhost:5173
npm test                 # tests
npm run build            # chequeo de tipos + build de producción
```

Para probar la función de email en local hace falta Vercel CLI, porque `npm run dev` no sirve `/api`:

```bash
npx vercel dev
```

## Tests

```bash
npm test
```

- **Unit tests** (`tests/utils.test.ts`): validaciones, traducción de errores, armado del resumen y orden de tareas.
- **Componentes** (`tests/components.test.tsx`): `TaskForm`, `TaskList` y la protección de rutas. El hook de autenticación está mockeado.
- **Función serverless** (`tests/summaryEmail.test.ts`): casos de error (405, 401, 400, 502) y el envío correcto. `fetch` y el cliente de SES están mockeados, así que ningún test manda emails ni llama a Firebase de verdad.

## Configuración de Firebase

1. En la consola de Firebase, crear un proyecto y registrar una app web.
2. En **Authentication**, habilitar **Email/Password** y **Google**.
3. En **Firestore Database**, crear la base y publicar las reglas de `firestore.rules`.
4. Copiar la configuración web a las variables `VITE_FIREBASE_*`.

## Configuración de AWS SES

1. Verificar el email remitente en **SES → Verified identities**.
2. Mientras la cuenta esté en modo sandbox, SES solo envía a emails verificados. Verificar también el email de prueba.
3. Crear un usuario en IAM con una política que permita `ses:SendEmail` y generar sus access keys.

## Deploy en Vercel

1. Importar el repositorio desde Vercel.
2. Cargar todas las variables de la tabla en **Settings → Environment Variables**.
3. Deploy. Cada push a `main` vuelve a desplegar.
4. Verificar en producción: registro, login, crear, editar, completar, eliminar, enviar el resumen por email y cerrar sesión.

## Uso de IA

*Sección pendiente de completar por el autor con sus propios prompts reales.* Hay que documentar:

- Qué prompts se usaron, copiados tal como se escribieron.
- Cómo influyeron las respuestas en la implementación.
- Qué decisiones se tomaron a partir de esas respuestas, y cuáles se cambiaron o descartaron.

Este proyecto se desarrolló con asistencia de Claude (Anthropic). El código fue revisado, probado y ajustado por el autor.

## Scripts

| Script | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Chequeo de tipos y build de producción |
| `npm run preview` | Sirve el build localmente |
| `npm test` | Corre los tests una vez |
| `npm run test:watch` | Tests en modo watch |
