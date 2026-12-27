// draws public/og.jpg from og.html. needs Google Chrome and macOS
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const temp = mkdtempSync(join(tmpdir(), "og-"));
const png = join(temp, "og.png");
execFileSync(process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
  "--headless=new", `--user-data-dir=${temp}/chrome`, "--no-first-run", "--hide-scrollbars", "--allow-file-access-from-files",
  "--window-size=1200,630", "--virtual-time-budget=4000", `--screenshot=${png}`, new URL("og.html", import.meta.url).href,
], { stdio: "ignore", timeout: 45_000 });
execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "82", png, "--out", here("../public/og.jpg")], { stdio: "ignore" });
rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
