import { generateCode, readState, writeState } from './_lib/store.js';
import { json, readBody, readCookie, verifyToken } from './_lib/auth.js';

function requireMaster(req) {
  const payload = verifyToken(readCookie(req));
  return payload && payload.role === 'master' ? payload : null;
}

export default async function handler(req, res) {
  const master = requireMaster(req);
  if (!master) {
    json(res, 403, { error: 'Solo la cuenta maestra puede administrar subcuentas' });
    return;
  }

  const state = await readState();

  if (req.method === 'GET') {
    json(res, 200, {
      subaccounts: state.subaccounts.map(({ officeDeviceId, ...publicFields }) => publicFields),
      master: { id: state.master.id, name: state.master.name },
    });
    return;
  }

  if (req.method === 'POST') {
    const body = await readBody(req);
    const name = String(body.name || '').trim();
    if (!name) {
      json(res, 400, { error: 'El nombre de la subcuenta es obligatorio' });
      return;
    }
    const created = {
      id: `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      code: generateCode(),
      active: true,
      createdAt: Date.now(),
      officeDeviceId: null,
      version: 1,
    };
    await writeState({ ...state, subaccounts: [...state.subaccounts, created] });
    json(res, 201, { ok: true, subaccount: created });
    return;
  }

  if (req.method === 'PATCH') {
    const body = await readBody(req);
    const id = String(body.id || '');
    const target = state.subaccounts.find((s) => s.id === id);
    if (!target) {
      json(res, 404, { error: 'Subcuenta no encontrada' });
      return;
    }
    const active = Boolean(body.active);
    const next = {
      ...state,
      subaccounts: state.subaccounts.map((s) =>
        s.id === id
          ? {
              ...s,
              active,
              version: active ? s.version : (s.version || 1) + 1,
              officeDeviceId: active ? s.officeDeviceId : null,
            }
          : s
      ),
    };
    await writeState(next);
    json(res, 200, {
      ok: true,
      subaccount: {
        ...target,
        active,
        officeDeviceId: next.subaccounts.find((s) => s.id === id).officeDeviceId,
      },
    });
    return;
  }

  if (req.method === 'DELETE') {
    const body = await readBody(req);
    const id = String(body.id || '');
    if (!state.subaccounts.some((s) => s.id === id)) {
      json(res, 404, { error: 'Subcuenta no encontrada' });
      return;
    }
    await writeState({
      ...state,
      subaccounts: state.subaccounts.filter((s) => s.id !== id),
      tokenVersion: state.tokenVersion + 1,
    });
    json(res, 200, { ok: true });
    return;
  }

  json(res, 405, { error: 'Método no permitido' });
}
