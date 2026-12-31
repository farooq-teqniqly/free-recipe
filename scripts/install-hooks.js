// Runs from the npm `prepare` script: points git at the versioned hooks. Outside a git
// checkout (a tarball, a CI cache restore) there is nothing to configure, so a failure is
// reported and swallowed instead of failing `npm install`.
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";

// Only configure a repository rooted at this project. A project folder nested inside some
// other repository (a monorepo subfolder) must not repoint that repository's hooks.
const top = spawnSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" });
const isOwnRepo =
  top.status === 0 && realpathSync(top.stdout.trim()) === realpathSync(process.cwd());

const result = isOwnRepo
  ? spawnSync("git", ["config", "core.hooksPath", ".githooks"], { stdio: "ignore" })
  : { status: 1 };

if (result.status !== 0) {
  console.warn("install-hooks: not the root of a git checkout, core.hooksPath left unset.");
}
