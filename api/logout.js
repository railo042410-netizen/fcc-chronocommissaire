import { clearSessionCookie, json } from './_lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    json(res, 405, { error: 'Método no permitido' });
    return;
  }
  clearSessionCookie(res);
  json(res, 200, { ok: true });
}
