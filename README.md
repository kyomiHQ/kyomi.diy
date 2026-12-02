# Pages

a personal reading inbox for RSS.

## layout

```text
apps/
  api/     Bun/Elysia backend.
  mobile/  NitroUI client for iOS and Android.
  web/     TanStack Start web client.
packages/
  catalog/  offline feed catalog pipeline.
  db/       Drizzle schema and migrations.
  reader/   article rendering.
  ui/       React UI primitives.
  ingest/   queue, ingestion, favicon, sanitization.
tests/       api and web integration suites.
docker/      local Postgres, Redis, search, and storage.
```

product code lives inside its owning app or package. runtime code shared across apps belongs in `packages/*`. cross-app tests mirror the source tree under `tests/`.

## releases

The repository and product rename is documented in [docs/pages-rename.md](docs/pages-rename.md).

Release versions and publication steps are documented in [docs/releasing.md](docs/releasing.md).

## setup

```sh
git clone https://github.com/mthdOS/pages.git
cd pages
bun install
bun run bootstrap
```

for catalog enrichment and import, use `bun run bootstrap:full`.

env is loaded from `docker/.env` and each app's local `.env`. copy the matching `.env.example` to start.

## commands

run from the repository root unless noted.

| command                | purpose                                                    |
| ---------------------- | ---------------------------------------------------------- |
| `bun run dev`          | start web and api together.                                |
| `bun run dev:web`      | start the web app.                                         |
| `bun run dev:api`      | follow api, worker, and scheduler Docker logs.             |
| `bun run dev:api:host` | run api, worker, and scheduler locally with file watching. |
| `bun run docker:up`    | start local infrastructure.                                |
| `bun run docker:down`  | stop local infrastructure.                                 |
| `bun run db:migrate`   | apply database migrations.                                 |
| `bun run typecheck`    | type-check every workspace.                                |
| `bun run lint`         | lint every workspace.                                      |
| `bun run fmt:check`    | check formatting.                                          |
| `bun run test`         | run web and api integration tests.                         |
| `bun run catalog:sync` | export, import, and smoke-test the feed catalog.           |

## contributions

contributions are welcome: bug reports, documentation improvements, and pull requests.
for larger changes, open an issue first to discuss the approach.

follow the setup above, keep changes focused, and run `bun run fmt:check`,
`bun run lint`, `bun run typecheck:app`, and the relevant tests before opening a pull
request. include a short description of the change and how you verified it.
