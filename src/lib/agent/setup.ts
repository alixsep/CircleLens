export const AGENT_CLIENTS = ["claudeDesktop", "claudeCode", "cursor", "vscode", "other"] as const
export type AgentClient = (typeof AGENT_CLIENTS)[number]

export const AGENT_CLIENT_NAMES = {
  claudeDesktop: "Claude Desktop",
  claudeCode: "Claude Code",
  cursor: "Cursor",
  vscode: "VS Code",
} as const satisfies Record<Exclude<AgentClient, "other">, string>

const DOWNLOADS = {
  bundle: "agent/CircleLens.mcpb",
  package: "agent/circlelens-mcp.tgz",
} as const

const SERVER_NAME = "circlelens"

export function getAgentSetup(appUrl: string) {
  const packageUrl = new URL(DOWNLOADS.package, appUrl).href
  const server = { command: "npx", args: ["-y", packageUrl] }

  return {
    bundleUrl: new URL(DOWNLOADS.bundle, appUrl).href,
    command: `claude mcp add --scope user ${SERVER_NAME} -- npx -y ${packageUrl}`,
    cursorLink: `cursor://anysphere.cursor-deeplink/mcp/install?name=${SERVER_NAME}&config=${btoa(JSON.stringify(server))}`,
    vscodeLink: `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: SERVER_NAME, ...server }))}`,
    config: JSON.stringify({ mcpServers: { [SERVER_NAME]: server } }, null, 2),
  }
}
