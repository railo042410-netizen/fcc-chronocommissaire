import { list, put } from '@vercel/blob';

export const PATHNAME = 'fcc-accounts-';
const TOKEN = process.env.BLOB_READ_WRITE_TOKEN;

const DEFAULT_STATE = {
  master: { id: 'master-rafael-lopez', name: 'RAFAEL LOPEZ' },
  subaccounts: [],
  tokenVersion: 1,
};

/** Estado global de cuentas, persistido en Vercel Blob (sin caché en memoria: evita estados viejos entre instancias). */
export async function readState() {
  if (!TOKEN) return DEFAULT_STATE;
  try {
    const found = await list({ token: TOKEN, prefix: PATHNAME });
    const latest = found.blobs.sort((a, b) => b.pathname.localeCompare(a.pathname))[0];
    if (!latest) return DEFAULT_STATE;
    const response = await fetch(latest.url, {
      headers: { Authorization: `Bearer ${TOKEN}` },
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(`Error leyendo Blob: ${response.status}`);
    const parsed = JSON.parse(await response.text());
    return {
      master: parsed.master || DEFAULT_STATE.master,
      subaccounts: Array.isArray(parsed.subaccounts) ? parsed.subaccounts : [],
      tokenVersion: parsed.tokenVersion || 1,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export async function writeState(state) {
  if (!TOKEN) throw new Error('BLOB_READ_WRITE_TOKEN no configurado');
  await put(`${PATHNAME}${Date.now()}-${Math.random().toString(36).slice(2, 9)}.json`, JSON.stringify(state), {
    access: 'private',
    contentType: 'application/json',
    token: TOKEN,
    addRandomSuffix: false,
  });
}

export function generateCode() {
  const block = () => Math.random().toString(36).slice(2, 6).toUpperCase();
  return `FCC-${block()}-${block()}`;
}
