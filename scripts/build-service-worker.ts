import { createHash } from "node:crypto"
import { readdirSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"

const OUT_DIR = path.join(process.cwd(), "out")
const WORKER = path.join(OUT_DIR, "sw.js")
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? ""
const PLACEHOLDERS = { version: 'const VERSION = "dev"', assets: "const ASSETS = []" }
const UNCACHED = ["sw.js", "agent/"]

const files = readdirSync(OUT_DIR, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => path.relative(OUT_DIR, path.join(entry.parentPath, entry.name)))
  .map((file) => file.split(path.sep).join("/"))
  .filter((file) => !UNCACHED.some((skipped) => file.startsWith(skipped)))
  .sort()

const hash = createHash("sha256")
for (const file of files) hash.update(file).update(readFileSync(path.join(OUT_DIR, file)))

const version = hash.digest("hex").slice(0, 12)
const assets = files.map((file) =>
  encodeURI(`${BASE_PATH}/${file.replace(/(^|\/)index\.html$/, "$1")}`),
)
const worker = readFileSync(WORKER, "utf8")

if (!worker.includes(PLACEHOLDERS.version) || !worker.includes(PLACEHOLDERS.assets)) {
  throw new Error("public/sw.js no longer contains the precache placeholders")
}

writeFileSync(
  WORKER,
  worker
    .replace(PLACEHOLDERS.version, `const VERSION = ${JSON.stringify(version)}`)
    .replace(PLACEHOLDERS.assets, `const ASSETS = ${JSON.stringify(assets)}`),
)
console.log(`Service worker ${version} precaches ${assets.length} files`)
