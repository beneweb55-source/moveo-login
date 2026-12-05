import {getCloudflareContext} from "@opennextjs/cloudflare";
import {Pool, type PoolConfig, type PoolClient} from "pg";

type HyperdriveBinding = {connectionString: string};
type RuntimeBindings = {
  HYPERDRIVE?: HyperdriveBinding;
  SCRAPER_HYPERDRIVE?: HyperdriveBinding;
};

/**
 * Resolve database configuration per request. Cloudflare Workers bindings are
 * request/runtime scoped; do not construct a module-global pg pool there or
 * reuse a checked-out socket across requests. Hyperdrive owns the shared pool
 * at Cloudflare's edge, while each operation gets a short-lived pg Pool.
 *
 * Local Node / conventional hosting continues to use DATABASE_URL and
 * SCRAPER_DATABASE_URL exactly as before.
 */
function connectionStringFor(primary: "DATABASE_URL" | "SCRAPER_DATABASE_URL"): string {
  try {
    const {env} = getCloudflareContext();
    const bindings = env as unknown as RuntimeBindings;
    const hyperdrive = primary === "DATABASE_URL" ? bindings.HYPERDRIVE : bindings.SCRAPER_HYPERDRIVE;
    if (hyperdrive?.connectionString) return hyperdrive.connectionString;
  } catch {
    // Outside a Cloudflare request (local Next, tests, build), use process.env.
  }
  const value = process.env[primary];
  if (!value) throw new Error(`${primary} is not configured. Set it as a Cloudflare secret or provide the matching Hyperdrive binding.`);
  return value;
}

function newPool(primary: "DATABASE_URL" | "SCRAPER_DATABASE_URL"): Pool {
  const config: PoolConfig = {
    connectionString: connectionStringFor(primary),
    ssl: {rejectUnauthorized: false},
    // Pools must be request-local on Workers. Hyperdrive maintains the
    // persistent upstream pool; this client is intentionally short-lived.
    max: 1,
    idleTimeoutMillis: 1,
    connectionTimeoutMillis: 10_000,
  };
  return new Pool(config);
}

/**
 * Preserve the existing `pool.query()` / `pool.connect()` call sites while
 * allocating a request-safe underlying pg pool per operation. This keeps auth,
 * watch history, settings and other existing DB features on the same API.
 */
function requestPool(primary: "DATABASE_URL" | "SCRAPER_DATABASE_URL"): Pool {
  return new Proxy({} as Pool, {
    get(_target, property) {
      if (property === "query") {
        return async (...args: any[]) => {
          const pool = newPool(primary);
          try {
            return await (pool.query as (...values: any[]) => Promise<any>)(...args);
          } finally {
            await pool.end();
          }
        };
      }
      if (property === "connect") {
        return async (...args: any[]) => {
          const pool = newPool(primary);
          try {
            const client = await (pool.connect as (...values: any[]) => Promise<PoolClient>)(...args);
            const release = client.release.bind(client);
            let released = false;
            client.release = (error?: Error | boolean) => {
              if (released) return;
              released = true;
              release(error);
              void pool.end();
            };
            return client;
          } catch (error) {
            await pool.end();
            throw error;
          }
        };
      }
      if (property === "end") return async () => undefined;
      return undefined;
    },
  });
}

const pool = requestPool("DATABASE_URL");
export const scraperPool = requestPool("SCRAPER_DATABASE_URL");
export default pool;
