import { Console, Effect } from "effect";
import {
  parseProfileBackfillArgs,
  runProfileBackfill,
  summarizeProfileBackfill,
} from "@modules/feeds/profile/backfill";
import { InvalidArguments } from "@modules/catalog/errors";
import { AppLive } from "../runtime";
import { runMain } from "../setup/main";
import { ensureDatabaseReady } from "../setup/ready";

const backfill = Effect.gen(function* () {
  const args = yield* Effect.try({
    try: () => parseProfileBackfillArgs(process.argv),
    catch: (cause) =>
      new InvalidArguments({ message: cause instanceof Error ? cause.message : String(cause) }),
  });
  yield* ensureDatabaseReady({ commandName: "feeds:profile-backfill", ensureSchema: true });
  const stats = yield* runProfileBackfill(args);
  yield* Console.log(summarizeProfileBackfill(stats));
});

// The layer scope closes Postgres and Redis once the run ends, or on SIGINT/SIGTERM.
runMain(backfill.pipe(Effect.provide(AppLive)));
