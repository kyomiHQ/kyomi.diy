# Pages repository and product rename

Pages lives at `git@github.com:mthdOS/pages.git`. The product display name is
`Pages`, the workspace scope is `@pages/*`, and local commands, storage prefixes,
Compose resources, and the mobile URL scheme use `pages`.

## Existing checkouts

Git linked worktrees share the remote configuration. Set it once from any checkout:

```sh
git remote set-url origin git@github.com:mthdOS/pages.git
git fetch origin
```

The local main checkout is `Projects/pages`, and linked checkouts are under
`Projects/pages-wt`. Their branches and uncommitted work are preserved. Compatibility
symlinks at the former checkout paths keep running sessions and absolute package
links usable; new sessions should use the Pages paths. The rename commit belongs
on the migration branch; other branches receive the source changes when they merge
or rebase onto it after landing.

After updating a branch, run `bun install --frozen-lockfile` to refresh workspace
links. For iOS, reinstall CocoaPods dependencies before building the `Pages` scheme
from `apps/mobile/ios/Pages.xcworkspace`. The app bundle identifier stays the same.

## Existing data and services

New Compose resources use the `pages` project, container, network, and named-volume
prefixes. New environment examples use the `pages` database. Existing encrypted
environment files and their keys are preserved: updating this branch does not
rename a running database, provision external services, or copy/delete volumes.

Before starting the renamed stack against existing data, back up the database and
object storage, stop the previous stack using its original Compose configuration,
and explicitly migrate its volumes or map the new Compose volume declarations to
the existing volume names in a local override. Keep `POSTGRES_DB` and `DATABASE_URL`
consistent with the actual database name. Do not remove old volumes until the
migration has been verified. Rolling back requires restoring the previous code and
configuration against those preserved volumes.

Browser caches, persisted queries, mobile storage keys, and authentication cookie
prefixes use the Pages namespace. Existing local preferences/cache entries are not
copied automatically, and users may need to sign in again. Mobile links now use
`pages://`; update external redirect registrations before deploying the mobile app.
Existing domains, provider accounts, encrypted credentials, registry permissions,
and CI service connections need their own service-side configuration; the source
rename does not provision them. Feed fetchers identify the project using its GitHub
URL rather than assuming ownership of a new domain.

## Stored article markup

The renamed compiler markers change the sanitizer contract to `article-html-v5`
(and the derived document compiler version to `article-html-v5+kdm.5`). Historical
corpus snapshots keep their original version and names; the current snapshots are
regenerated with the Pages compiler. Existing stored documents must be rebuilt
from their retained raw source before serving the renamed reader in production.

Review a dry run of each existing backfill, then run with `--apply` against the
intended database after taking a backup:

```sh
bun run content:sanitizer-backfill
bun run content:document-backfill
# After reviewing the dry-run reports:
bun run content:sanitizer-backfill -- --apply
bun run content:document-backfill -- --apply
```

These are deployment steps; this PR does not run a backfill against existing data.
