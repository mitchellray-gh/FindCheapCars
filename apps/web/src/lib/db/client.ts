import { drizzle } from 'drizzle-orm/libsql';
import { createClient, type Client } from '@libsql/client';
import { mkdirSync } from 'node:fs';
import { unlink } from 'node:fs/promises';
import { dirname } from 'node:path';
import * as schema from './schema';
import { ensureSchema, seedReferenceData } from './bootstrap';
import { blobConfigured, download, upload } from './blob-store';

type Db = ReturnType<typeof drizzle>;

/** How long a server may show its own copy before checking for a newer saved one. */
const REFRESH_MS = 60_000;

let _client: Client | null = null;
let _db: Db | null = null;
let _initPromise: Promise<Db> | null = null;
let _etag: string | null = null;
let _checkedAt = 0;
let _writers = 0;
let _copies = 0;

/** On Vercel without Turso, the database is a file in /tmp that is saved to Blob storage. */
const usesBlob = () => !process.env.TURSO_DATABASE_URL && !!process.env.VERCEL;

async function open(url: string, authToken?: string): Promise<Db> {
  const client = createClient({ url, authToken });
  const db = drizzle(client, { schema });
  await ensureSchema(client);
  await seedReferenceData(db);
  _client = client;
  _db = db;
  return db;
}

async function openLocalOrTurso(): Promise<Db> {
  // Hosted: Turso (libSQL over HTTP).
  const tursoUrl = process.env.TURSO_DATABASE_URL;
  if (tursoUrl) return open(tursoUrl, process.env.TURSO_AUTH_TOKEN);

  // Local dev: a plain SQLite file. libSQL file URLs use forward slashes even on Windows.
  const path = (process.env.DATABASE_PATH || `${process.cwd()}/data/autofind.db`).replace(/\\/g, '/');
  mkdirSync(dirname(path), { recursive: true });
  return open(`file:${path}`);
}

async function openFromBlob(): Promise<Db> {
  if (!blobConfigured()) {
    throw new Error('No database. Connect a Vercel Blob store, or set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN, in the Vercel project settings.');
  }
  // A new file each time, so requests still reading the old copy are not disturbed.
  const file = `/tmp/autofind-${process.pid}-${_copies++}.db`;
  const etag = await download(file, _etag);
  _checkedAt = Date.now();
  if (!etag && _db) return _db;
  const db = await open(`file:${file}`);
  if (etag) _etag = etag;
  return db;
}

export async function initDatabase(): Promise<Db> {
  const stale = usesBlob() && _writers === 0 && Date.now() - _checkedAt > REFRESH_MS;
  if (_db && !stale) return _db;
  if (_initPromise) return _initPromise;

  _initPromise = (usesBlob() ? openFromBlob() : openLocalOrTurso())
    .catch((err) => {
      if (!_db) throw err;
      console.error('[db] refresh failed, using the current copy', err);
      return _db;
    })
    .finally(() => { _initPromise = null; });
  return _initPromise;
}

export function getDb() {
  if (!_db) throw new Error('Database not initialized. Call initDatabase() first.');
  return _db;
}

export function getClient() {
  if (!_client) throw new Error('Database not initialized. Call initDatabase() first.');
  return _client;
}

/** Run a job that changes the database, then save the result. Only matters for Blob storage. */
export async function withSave<T>(job: () => Promise<T>): Promise<T> {
  if (!usesBlob()) {
    await initDatabase();
    return job();
  }
  if (_writers === 0) _checkedAt = 0; // start from the latest saved copy
  await initDatabase();
  _writers++;
  try {
    const result = await job();
    const snapshot = `/tmp/autofind-snapshot-${process.pid}-${_copies++}.db`;
    await getClient().execute(`VACUUM INTO '${snapshot}'`);
    _etag = await upload(snapshot);
    await unlink(snapshot).catch(() => {});
    return result;
  } finally {
    _writers--;
  }
}
