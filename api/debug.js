import { get, list, put } from '@vercel/blob';
import { json } from './_lib/auth.js';
import { readState, PATHNAME } from './_lib/store.js';

export default async function handler(req, res) {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  const info = { hasToken: Boolean(token), pathname: PATHNAME };
  try {
    const found = await list({ token, prefix: PATHNAME });
    info.listCount = found.blobs.length;
    info.blobs = found.blobs.map((b) => ({ pathname: b.pathname, url: b.url, uploadedAt: b.uploadedAt }));
    if (found.blobs[0]) {
      const blob = await get(found.blobs[0].url, { token, access: 'private' });
      info.text = (await blob.text()).slice(0, 2000);
    }
  } catch (e) {
    info.listError = e.message;
  }
  try {
    info.state = await readState();
  } catch (e) {
    info.stateError = e.message;
  }
  json(res, 200, info);
}
