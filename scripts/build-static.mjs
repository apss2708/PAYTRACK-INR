/**
 * Static-export build (host the out/ folder anywhere static).
 *
 * Next.js cannot export route handlers that read the incoming Request
 * (see node_modules/next/dist/docs/.../static-exports.md), so this script
 * temporarily moves src/app/api aside for the duration of the build and
 * always restores it afterwards. In static mode the browser talks to
 * Horizon/FX providers directly (see src/lib/clientData.ts).
 *
 * Usage: npm run build:static
 * Optional env: NEXT_BASE_PATH=/<repo> when served from a subpath.
 *
 * NOTE: stop any running dev/prod server first — Next's build output
 * directory is shared and rebuilding under a live server corrupts it.
 */
import { spawn } from "node:child_process";
import { existsSync, renameSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const apiDir = path.join(root, "src", "app", "api");
const backupDir = path.join(root, ".api-backup-static");

if (existsSync(backupDir)) {
  console.error(
    `Backup already exists at ${backupDir} — a previous static build may have been interrupted. Restore src/app/api manually, then retry.`
  );
  process.exit(1);
}

renameSync(apiDir, backupDir);
console.log("[build-static] moved src/app/api aside for static export");

const restore = () => {
  if (existsSync(backupDir) && !existsSync(apiDir)) {
    renameSync(backupDir, apiDir);
    console.log("[build-static] restored src/app/api");
  }
};

const child = spawn("npm", ["run", "build"], {
  cwd: root,
  stdio: "inherit",
  shell: process.platform === "win32",
  env: {
    ...process.env,
    NEXT_STATIC_EXPORT: "1",
    NEXT_PUBLIC_STATIC_EXPORT: "1",
  },
});

const onSignal = (signal) => {
  child.kill(signal);
};
process.on("SIGINT", onSignal);
process.on("SIGTERM", onSignal);

child.on("exit", (code) => {
  restore();
  process.exit(code ?? 1);
});
child.on("error", (error) => {
  console.error("[build-static] failed to start build:", error);
  restore();
  process.exit(1);
});
