import { readState } from './_lib/store.js';
import { json, readCookie, verifyToken } from './_lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    json(res, 405, { error: 'Método no permitido' });
    return;
  }

  const payload = verifyToken(readCookie(req));
  if (!payload) {
    json(res, 200, { authenticated: false });
    return;
  }

  const state = await readState();

  if (payload.role === 'master') {
    json(res, 200, {
      authenticated: true,
      role: 'master',
      account: { id: state.master.id, name: state.master.name },
    });
    return;
  }

  if (payload.role === 'sub') {
    const account = state.subaccounts.find((s) => s.id === payload.subId);
    if (!account || !account.active || (account.officeDeviceId && account.officeDeviceId !== payload.deviceId)) {
      json(res, 200, { authenticated: false });
      return;
    }
    if ((account.version || 1) !== (payload.v || 1)) {
      json(res, 200, { authenticated: false });
      return;
    }
    json(res, 200, {
      authenticated: true,
      role: 'sub',
      account: { id: account.id, name: account.name, code: account.code },
    });
    return;
  }

  json(res, 200, { authenticated: false });
}
