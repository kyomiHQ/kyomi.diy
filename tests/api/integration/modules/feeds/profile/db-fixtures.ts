import { Effect, Exit, Layer } from "effect";
import { sql } from "drizzle-orm";
import { Db } from "@adapters/db/service";
import { AppLogger } from "@adapters/logger/service";
import type { JobQueue } from "@adapters/queue/service";
import { FeedSearch } from "@adapters/search/service";
import type { AppConfig } from "@config/env/service";
import { rowsFromExecute } from "@shared/db/rows";
import { fakeQueue, realDb, recordingLogger, testConfig } from "@api-tests/support/layers";

/** What the code under test asks of its environment; the layers below provide every one. */
type ProfileTestServices = Db | AppConfig | AppLogger | FeedSearch | JobQueue;

/**
 * Feed profile regression suite against a real Postgres. It checks what fakes cannot: the real
 * upsert SQL, the CHECK constraints, the partial index, and the whole lifecycle (automatic build,
 * manual override, release, category backfill, catalog backfill) end to end.
 *
 * Opt in with PROFILE_TEST_DATABASE_URL (a migrated database; the fixtures are TEMP tables on one
 * connection, so nothing persists and nothing in the real tables is read or written):
 *   PROFILE_TEST_DATABASE_URL=postgres://... bun test tests/api/integration/modules/feeds/profile/lifecycle.test.ts tests/api/integration/modules/feeds/profile/maintenance.test.ts
 */
export const url = process.env.PROFILE_TEST_DATABASE_URL;
export const ADMIN = "admin-1";
export const HEADERS = new Headers();

export type Row = Record<string, unknown>;

function environment() {
  const published: unknown[][] = [];
  const layer = Layer.mergeAll(
    realDb({ DATABASE_URL: url ?? "", DATABASE_POOL_MAX: "1" }),
    testConfig({ FEED_ADMIN_USER_IDS: ADMIN }),
    fakeQueue({
      xadd: async (...args: unknown[]) => {
        published.push(args);
        return `1-${published.length}`;
      },
    }),
    Layer.succeed(
      FeedSearch,
      FeedSearch.of({
        isConfigured: () => false,
        upsert: () => Effect.void,
        updateProfile: () => Effect.succeed(0),
        remove: () => Effect.void,
        search: () => Effect.succeed([]),
      }),
    ),
    recordingLogger().layer,
  );
  return { layer, published };
}

/** Run `body` on a fresh connection whose TEMP tables mirror the real ones (checks and indexes kept). */
export function withTables<A>(
  body: (helpers: Helpers) => Effect.Effect<A, unknown, ProfileTestServices>,
) {
  const { layer, published } = environment();
  const program = Effect.gen(function* () {
    const db = yield* Db;
    const query = (sqlText: ReturnType<typeof sql>) =>
      db
        .use("profile.test", (client) => client.execute(sqlText))
        .pipe(Effect.map(rowsFromExecute<Row>));
    for (const table of ["feeds", "categories", "feed_category_assignments", "feed_profiles"]) {
      yield* query(sql.raw(`CREATE TEMP TABLE ${table} (LIKE public.${table} INCLUDING ALL)`));
    }
    // A failed statement run on the pool destroys the connection, and with it the TEMP tables:
    // the next query would then reach the real tables. Inside a transaction the failure rolls back
    // and the connection (and its fixtures) survives, so assertions after it still read the fixtures.
    const attempt = (statement: ReturnType<typeof sql>) =>
      Effect.exit(
        db.use("profile.test.attempt", (client) =>
          client.transaction((tx) => tx.execute(statement)),
        ),
      );
    const helpers: Helpers = {
      query,
      attempt,
      published,
      feed: (id, description = "Weekly reporting on software.") =>
        query(sql`INSERT INTO feeds(id,url,title,description,site_url)
                  VALUES (${id}, ${`https://${id}.example.com/rss`}, ${`Feed ${id}`}, ${description}, ${`https://${id}.example.com`})`),
      label: (feedId, labelText, extra = {}) => {
        const id = `${feedId}-${labelText}`;
        return query(sql`INSERT INTO categories(id,slug,label,provenance)
                         VALUES (${`cat-${labelText}`}, ${labelText.toLowerCase().replaceAll(" ", "-")}, ${labelText}, 'feed')
                         ON CONFLICT (id) DO NOTHING`).pipe(
          Effect.andThen(
            query(sql`INSERT INTO feed_category_assignments(id,feed_id,category_id,provenance,model_id,updated_at)
                      VALUES (${id}, ${feedId}, ${`cat-${labelText}`}, ${extra.provenance ?? "feed"}, ${extra.modelId ?? null}, ${extra.updatedAt ?? new Date()})`),
          ),
        );
      },
      profile: (feedId) =>
        query(sql`SELECT * FROM feed_profiles WHERE feed_id = ${feedId}`).pipe(
          Effect.map((rows) => rows[0]),
        ),
    };
    return yield* body(helpers);
  });
  return Effect.runPromise(program.pipe(Effect.provide(layer)) as Effect.Effect<A>);
}

export type Helpers = {
  /** Run a statement that is expected to fail, without losing the connection's TEMP tables. */
  attempt: (
    statement: ReturnType<typeof sql>,
  ) => Effect.Effect<Exit.Exit<unknown, unknown>, never, Db>;
  query: (statement: ReturnType<typeof sql>) => Effect.Effect<Row[], unknown, Db>;
  published: unknown[][];
  feed: (id: string, description?: string | null) => Effect.Effect<Row[], unknown, Db>;
  label: (
    feedId: string,
    label: string,
    extra?: { provenance?: string; modelId?: string; updatedAt?: Date },
  ) => Effect.Effect<Row[], unknown, Db>;
  profile: (feedId: string) => Effect.Effect<Row | undefined, unknown, Db>;
};
