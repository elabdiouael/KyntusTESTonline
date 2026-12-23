import 'server-only';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Pool, type QueryResultRow } from 'pg';
import type { Attempt } from '@/types/attempt';

/** Tout ce que l'application garde côté serveur. */
export interface Store {
  readAttempt(id: string): Promise<Attempt | null>;
  /** Crée ou met à jour. Un test déjà terminé n'est jamais modifié. */
  writeAttempt(attempt: Attempt): Promise<void>;
  removeAttempt(id: string): Promise<void>;
  allAttempts(): Promise<readonly Attempt[]>;
  setWithExpiry(key: string, value: string, seconds: number): Promise<void>;
  exists(key: string): Promise<boolean>;
  del(key: string): Promise<void>;
  /** Compteur qui repart de zéro à la fin de la fenêtre. */
  countInWindow(key: string, seconds: number): Promise<number>;
}

/** Aucune base n'est reliée au projet : l'espace recruteur explique comment en ajouter une. */
export class StoreNotConfiguredError extends Error {
  override name = 'StoreNotConfiguredError';
}

// Le verrou évite que deux fonctions démarrées ensemble créent les tables en même temps.
const SCHEMA = `
  SELECT pg_advisory_xact_lock(724501);
  CREATE SCHEMA IF NOT EXISTS kyntus;
  ALTER TABLE IF EXISTS public.kyntus_attempts SET SCHEMA kyntus;
  ALTER TABLE IF EXISTS public.kyntus_keys SET SCHEMA kyntus;
  CREATE TABLE IF NOT EXISTS kyntus.kyntus_attempts (
    id text PRIMARY KEY,
    data jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS kyntus.kyntus_keys (
    key text PRIMARY KEY,
    value text NOT NULL,
    expires_at timestamptz NOT NULL
  );
`;

/**
 * Neon, Prisma Postgres ou tout autre PostgreSQL. Les tables sont créées à la première
 * utilisation, dans leur propre schéma : la base peut déjà servir à un autre projet.
 */
function createPostgresStore(connectionString: string): Store {
  const pool = new Pool({
    connectionString,
    max: 3,
    idleTimeoutMillis: 5000,
    // Une base Neon endormie met quelques secondes à se réveiller.
    connectionTimeoutMillis: 15_000,
  });
  // Neon ferme les connexions inactives : sans écouteur, l'erreur arrêterait le processus.
  pool.on('error', (error) => console.error('Connexion PostgreSQL perdue', error.message));

  let ready: Promise<unknown> | null = null;
  const query = async <Row extends QueryResultRow>(text: string, values: readonly unknown[] = []) => {
    ready ??= pool.query(SCHEMA).catch((error: unknown) => {
      ready = null;
      throw error;
    });
    await ready;
    return (await pool.query<Row>(text, [...values])).rows;
  };
  type AttemptRow = { data: Attempt };

  return {
    readAttempt: async (id) =>
      (await query<AttemptRow>('SELECT data FROM kyntus.kyntus_attempts WHERE id = $1', [id]))[0]?.data ?? null,
    writeAttempt: async (attempt) => {
      await query(
        `INSERT INTO kyntus.kyntus_attempts (id, data) VALUES ($1, $2)
         ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()
         WHERE kyntus_attempts.data->>'stage' <> 'results'`,
        [attempt.id, JSON.stringify(attempt)],
      );
    },
    removeAttempt: async (id) => {
      await query('DELETE FROM kyntus.kyntus_attempts WHERE id = $1', [id]);
    },
    allAttempts: async () =>
      (await query<AttemptRow>('SELECT data FROM kyntus.kyntus_attempts')).map((row) => row.data),
    setWithExpiry: async (key, value, seconds) => {
      await query('DELETE FROM kyntus.kyntus_keys WHERE expires_at < now()');
      await query(
        `INSERT INTO kyntus.kyntus_keys (key, value, expires_at)
         VALUES ($1, $2, now() + make_interval(secs => $3))
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, expires_at = EXCLUDED.expires_at`,
        [key, value, seconds],
      );
    },
    exists: async (key) =>
      (await query('SELECT 1 FROM kyntus.kyntus_keys WHERE key = $1 AND expires_at > now()', [key])).length > 0,
    del: async (key) => {
      await query('DELETE FROM kyntus.kyntus_keys WHERE key = $1', [key]);
    },
    countInWindow: async (key, seconds) => {
      const rows = await query<{ value: string }>(
        `INSERT INTO kyntus.kyntus_keys AS k (key, value, expires_at)
         VALUES ($1, '1', now() + make_interval(secs => $2))
         ON CONFLICT (key) DO UPDATE SET
           value = CASE WHEN k.expires_at > now() THEN (k.value::int + 1)::text ELSE '1' END,
           expires_at = CASE WHEN k.expires_at > now() THEN k.expires_at ELSE EXCLUDED.expires_at END
         RETURNING value`,
        [key, seconds],
      );
      return Number(rows[0]?.value ?? 1);
    },
  };
}

interface FileData {
  attempts: Record<string, Attempt>;
  keys: Record<string, { value: string; expiresAt: number }>;
}

/** En local, sans rien configurer : un fichier JSON, ignoré par git. */
function createFileStore(file: string): Store {
  let queue: Promise<unknown> = Promise.resolve();

  const read = async (): Promise<FileData> => {
    try {
      return JSON.parse(await readFile(file, 'utf8')) as FileData;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { attempts: {}, keys: {} };
      throw error;
    }
  };
  // Une opération à la fois, et un renommage atomique : jamais de fichier à moitié écrit.
  const exclusive = <T>(task: (data: FileData) => T, write = true): Promise<T> => {
    const next = queue.then(async () => {
      const data = await read();
      const result = task(data);
      if (write) {
        await mkdir(path.dirname(file), { recursive: true });
        await writeFile(`${file}.tmp`, JSON.stringify(data), { mode: 0o600 });
        await rename(`${file}.tmp`, file);
      }
      return result;
    });
    queue = next.catch(() => undefined);
    return next;
  };
  const alive = (data: FileData, key: string) => {
    const entry = data.keys[key];
    return entry && entry.expiresAt > Date.now() ? entry : null;
  };

  return {
    readAttempt: (id) => exclusive((data) => data.attempts[id] ?? null, false),
    writeAttempt: (attempt) =>
      exclusive((data) => {
        if (data.attempts[attempt.id]?.stage !== 'results') data.attempts[attempt.id] = attempt;
      }),
    removeAttempt: (id) =>
      exclusive((data) => {
        delete data.attempts[id];
      }),
    allAttempts: () => exclusive((data) => Object.values(data.attempts), false),
    setWithExpiry: (key, value, seconds) =>
      exclusive((data) => {
        data.keys[key] = { value, expiresAt: Date.now() + seconds * 1000 };
      }),
    exists: (key) => exclusive((data) => alive(data, key) !== null, false),
    del: (key) =>
      exclusive((data) => {
        delete data.keys[key];
      }),
    countInWindow: (key, seconds) =>
      exclusive((data) => {
        const entry = alive(data, key);
        const count = Number(entry?.value ?? 0) + 1;
        const expiresAt = entry?.expiresAt ?? Date.now() + seconds * 1000;
        data.keys[key] = { value: String(count), expiresAt };
        return count;
      }),
  };
}

// Next peut charger ce module dans plusieurs paquets : la file d'attente doit rester unique.
const shared = globalThis as typeof globalThis & { __kyntusStore?: Store };

/**
 * Vercel écrit DATABASE_URL ou POSTGRES_URL, avec un préfixe si on en a choisi un. Prisma ajoute
 * des adresses `prisma+postgres://` réservées à son propre client : elles sont ignorées.
 */
function findConnectionString(): string | undefined {
  const { env } = process;
  const prefixed = Object.keys(env).filter((key) => /_(DATABASE|POSTGRES)_URL$/.test(key));
  return ['DATABASE_URL', 'POSTGRES_URL', ...prefixed.sort()]
    .map((key) => env[key])
    .find((value) => value !== undefined && /^postgres(ql)?:\/\//.test(value));
}

export function getStore(): Store {
  if (shared.__kyntusStore) return shared.__kyntusStore;
  const connectionString = findConnectionString();
  if (connectionString) return (shared.__kyntusStore = createPostgresStore(connectionString));
  // Le disque d'une fonction Vercel est éphémère : y écrire perdrait les résultats en silence.
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    throw new StoreNotConfiguredError('Aucune base PostgreSQL reliée au projet.');
  }
  return (shared.__kyntusStore = createFileStore(path.join(process.cwd(), '.data', 'store.json')));
}
