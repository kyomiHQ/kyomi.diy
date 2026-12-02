// Physical-device counterpart of NitroUI 0.2.1 src/buildIOS.ts: same Xcode target
// selection, using Apple's `devicectl` install/launch commands instead of simctl.
import { join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { z } from "zod";
import config from "../app.json";

const root = fileURLToPath(new URL("../", import.meta.url));
const { values } = parseArgs({
  args: process.argv.slice(2),
  options: {
    device: { type: "string" },
    "build-only": { type: "boolean" },
    release: { type: "boolean" },
  },
});
if (!values.device && !values["build-only"]) {
  throw new Error(
    "Pass --device <iPhone UDID>, or --build-only. List devices with xcrun devicectl list devices.",
  );
}
async function run(command: string[]) {
  const child = Bun.spawn(command, {
    cwd: root,
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
  });
  if ((await child.exited) !== 0) throw new Error(`${command[0]} failed`);
}
await run([process.execPath, "run", "prepare:native"]);
const arguments_ = [
  "xcodebuild",
  "-project",
  resolve(root, config.ios.project),
  "-scheme",
  config.ios.scheme,
  "-configuration",
  values.release ? "Release" : "Debug",
  "-destination",
  values.device ? `platform=iOS,id=${values.device}` : "generic/platform=iOS",
  "-derivedDataPath",
  join(root, ".nitro/build-device"),
];
await run([...arguments_, "build"]);
if (!values["build-only"] && values.device) {
  const query = Bun.spawn([...arguments_, "-showBuildSettings", "-json", "-quiet"], {
    cwd: root,
    stdout: "pipe",
    stderr: "inherit",
  });
  const settings = z
    .array(
      z.object({
        target: z.string(),
        buildSettings: z.object({
          PRODUCT_TYPE: z.string().optional(),
          PRODUCT_BUNDLE_IDENTIFIER: z.string().optional(),
          TARGET_BUILD_DIR: z.string(),
          FULL_PRODUCT_NAME: z.string(),
        }),
      }),
    )
    .parse(await new Response(query.stdout).json());
  if ((await query.exited) !== 0) throw new Error("Could not read the built device app settings");
  const apps = settings.filter(
    (item) =>
      item.target === config.ios.target &&
      item.buildSettings.PRODUCT_TYPE === "com.apple.product-type.application",
  );
  const app = apps[0]?.buildSettings;
  if (apps.length !== 1 || !app?.PRODUCT_BUNDLE_IDENTIFIER)
    throw new Error("Could not identify the Pages application target");
  await run([
    "xcrun",
    "devicectl",
    "device",
    "install",
    "app",
    "--device",
    values.device,
    join(app.TARGET_BUILD_DIR, app.FULL_PRODUCT_NAME),
  ]);
  const launch = [
    "xcrun",
    "devicectl",
    "device",
    "process",
    "launch",
    "--device",
    values.device,
    "--terminate-existing",
    app.PRODUCT_BUNDLE_IDENTIFIER,
  ];
  if (!values.release && process.env.NITRO_DEV_SERVER_URL)
    launch.push("--", "-NitroUIDevServerURL", process.env.NITRO_DEV_SERVER_URL);
  await run(launch);
}
