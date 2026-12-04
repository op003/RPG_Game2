// The bundled Linux browser keeps tests runnable in network-restricted environments.
const { spawnSync } = require("node:child_process");
const path = require("node:path");
(async () => {
  const env = { ...process.env };
  if (process.platform === "linux") {
    const { default: chromium, inflate } = require("@sparticuz/chromium");
    env.CHROMIUM_PATH = await chromium.executablePath();
    const root = path.join(
      path.dirname(require.resolve("@sparticuz/chromium")),
      "..",
    );
    const libs = await inflate(path.join(root, "bin/al2023.tar.br"));
    env.LD_LIBRARY_PATH = `${path.join(libs, "lib")}:${env.LD_LIBRARY_PATH || ""}`;
  }
  const result = spawnSync(
    process.execPath,
    [
      path.join(
        path.dirname(require.resolve("playwright/package.json")),
        "cli.js",
      ),
      "test",
      ...process.argv.slice(2),
    ],
    { env, stdio: "inherit" },
  );
  process.exit(result.status ?? 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
