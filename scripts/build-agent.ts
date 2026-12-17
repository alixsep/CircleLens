import { execFileSync } from "node:child_process"
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import { packExtension } from "@anthropic-ai/mcpb"
import { build } from "esbuild"

const ROOT = process.cwd()
const OUT_DIR = path.join(ROOT, "out", "agent")
const REPOSITORY = "https://github.com/alixsep/CircleLens"
const DESCRIPTION =
  "Lets your AI agent read and update your CircleLens map while it is open in your browser."
const NODE_VERSION = ">=20"
const { version, license } = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8"))

const stage = mkdtempSync(path.join(tmpdir(), "circlelens-agent-"))
const server = path.join(stage, "server.js")

function place(file: string, from: string) {
  mkdirSync(path.dirname(file), { recursive: true })
  copyFileSync(from, file)
}

function writeJson(file: string, value: unknown) {
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify(value, null, 2))
}

await build({
  entryPoints: [path.join(ROOT, "mcp", "server.ts")],
  outfile: server,
  bundle: true,
  minify: true,
  platform: "node",
  format: "esm",
  target: "node20",
  banner: {
    js: '#!/usr/bin/env node\nimport { createRequire } from "node:module";const require = createRequire(import.meta.url);',
  },
})
mkdirSync(OUT_DIR, { recursive: true })

const npmPackage = path.join(stage, "package")
place(path.join(npmPackage, "server.js"), server)
writeJson(path.join(npmPackage, "package.json"), {
  name: "circlelens-mcp",
  version,
  description: DESCRIPTION,
  license,
  repository: REPOSITORY,
  type: "module",
  bin: { "circlelens-mcp": "server.js" },
  engines: { node: NODE_VERSION },
})
execFileSync("npm", ["pack", "--silent", "--pack-destination", OUT_DIR], { cwd: npmPackage })
renameSync(
  path.join(OUT_DIR, `circlelens-mcp-${version}.tgz`),
  path.join(OUT_DIR, "circlelens-mcp.tgz"),
)

const extension = path.join(stage, "extension")
place(path.join(extension, "server", "index.js"), server)
place(path.join(extension, "icon.png"), path.join(ROOT, "public", "icons", "icon-512.png"))
writeJson(path.join(extension, "manifest.json"), {
  manifest_version: "0.4",
  name: "circlelens",
  display_name: "CircleLens",
  version,
  description: DESCRIPTION,
  author: { name: "alixsep", url: "https://github.com/alixsep" },
  repository: { type: "git", url: REPOSITORY },
  homepage: "https://alixsep.github.io/CircleLens/",
  license,
  icon: "icon.png",
  server: {
    type: "node",
    entry_point: "server/index.js",
    mcp_config: { command: "node", args: ["${__dirname}/server/index.js"] },
  },
  tools_generated: true,
  compatibility: { platforms: ["darwin", "win32", "linux"], runtimes: { node: NODE_VERSION } },
})
const packed = await packExtension({
  extensionPath: extension,
  outputPath: path.join(OUT_DIR, "CircleLens.mcpb"),
  silent: true,
})

rmSync(stage, { recursive: true, force: true })
if (!packed) throw new Error("The CircleLens.mcpb extension failed to pack")
console.log(`Agent connector ${version} built in out/agent`)
