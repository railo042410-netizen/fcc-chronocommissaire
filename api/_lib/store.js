import { get, put } from '@vercel/blob';

const PATHNAME = 'fcc-chrono-accounts.json';
const TOKEN = process.env.BLOB_READ_WRITE_TOKEN;

const DEFAULT_STATE = {
  master: { id: 'master-rafael-lopez', name: 'RAFAEL LOPEZ' },
  subaccounts: [],
  tokenVersion: 1,
};

let cache = null;
let cacheAt = 0;

/** Estado global de cuentas, persistido en Vercel Blob. */
export async function readState() {
  if (cache && Date.now() - cacheAt < 2000) return cache;
  if (!TOKEN) {
    cache = DEFAULT_STATE;
    cacheAt = Date.now();
    return cache;
  }
  try {
    const blob = await get(PATHNAME, { token: TOKEN });
    const text = await blob.text();
    const parsed = JSON.parse(text);
    cache = {
      master: parsed.master || DEFAULT_STATE.master,
      subaccounts: Array.isArray(parsed.subaccounts) ? parsed.subaccounts : [],
      tokenVersion: parsed.tokenVersion || 1,
    };
  } catch {
    cache = DEFAULT_STATE;
  }
  cacheAt = Date.now();
  return cache;
}

export async function writeState(state) {
  if (!TOKEN) throw new Error('BLOB_READ_WRITE_TOKEN no configurado');
  await put(PATHNAME, JSON.stringify(state), {
    access: 'private',
    contentType: 'application/json',
    token: TOKEN,
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  cache = state;
  cacheAt = Date.now();
}

export function generateCode() {
  const block = () => Math.random().toString(36).slice(2, 6).toUpperCase();
  return `FCC-${block()}-${block()}`;
}
