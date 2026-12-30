import { get, put } from '@vercel/blob';
import { readFile, writeFile } from 'node:fs/promises';

/**
 * Keeps the SQLite file in private Vercel Blob storage, for deployments without Turso.
 * Each server works on its own copy in /tmp and uploads it after a search.
 * If two searches finish at once, the last one wins, which is fine for one household.
 */
const PATHNAME = 'autofind.db';

export const blobConfigured = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

/** Download the saved database if it changed since `etag`. Null means there is nothing new. */
export async function download(toFile: string, etag: string | null): Promise<string | null> {
  const res = await get(PATHNAME, { access: 'private', useCache: false, ifNoneMatch: etag ?? undefined });
  if (!res || res.statusCode !== 200 || !res.stream) return null;
  await writeFile(toFile, Buffer.from(await new Response(res.stream).arrayBuffer()));
  return res.blob.etag;
}

export async function upload(fromFile: string): Promise<string> {
  const res = await put(PATHNAME, await readFile(fromFile), {
    access: 'private', allowOverwrite: true, contentType: 'application/x-sqlite3', cacheControlMaxAge: 60,
  });
  return res.etag;
}
