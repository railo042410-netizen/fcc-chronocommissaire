import { readState, writeState } from './_lib/store.js';
import {
  constantEquals,
  createToken,
  json,
  readBody,
  setSessionCookie,
} from './_lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    json(res, 405, { error: 'Método no permitido' });
    return;
  }

  const body = await readBody(req);
  const role = String(body.role || '').toLowerCase();
  const deviceId = String(body.deviceId || '');
  if (!deviceId) {
    json(res, 400, { error: 'Dispositivo no identificado' });
    return;
  }

  const state = await readState();

  if (role === 'master') {
    const password = process.env.MASTER_PASSWORD || 'RAFAEL2026';
    if (!constantEquals(String(body.password || ''), password)) {
      json(res, 401, { error: 'Código maestro incorrecto' });
      return;
    }
    const token = createToken({ role: 'master', subId: null, deviceId });
    setSessionCookie(res, token);
    json(res, 200, {
      ok: true,
      role: 'master',
      account: { id: state.master.id, name: state.master.name },
    });
    return;
  }

  if (role === 'sub') {
    const code = String(body.code || '').trim().toUpperCase();
    const account = state.subaccounts.find((s) => s.code.toUpperCase() === code);
    if (!account || !account.active) {
      json(res, 403, { error: 'Subcuenta no válida o desactivada' });
      return;
    }

    // La oficina queda vinculada al primer dispositivo que entra.
    let updated = state;
    if (!account.officeDeviceId) {
      updated = {
        ...state,
        subaccounts: state.subaccounts.map((s) =>
          s.id === account.id ? { ...s, officeDeviceId: deviceId } : s
        ),
      };
      await writeState(updated);
    } else if (account.officeDeviceId !== deviceId) {
      json(res, 403, { error: 'Esta subcuenta ya está vinculada a otro dispositivo' });
      return;
    }

    const token = createToken({
      role: 'sub',
      subId: account.id,
      deviceId,
      v: account.version || 1,
    });
    setSessionCookie(res, token);
    json(res, 200, {
      ok: true,
      role: 'sub',
      account: { id: account.id, name: account.name, code: account.code },
    });
    return;
  }

  json(res, 400, { error: 'Tipo de cuenta no válido' });
}
