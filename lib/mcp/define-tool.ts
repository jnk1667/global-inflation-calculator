import type { McpServer } from "@modelcontextprotocol/server"
import type { z } from "zod"

type ToolServer = Pick<McpServer, "registerTool">

type LooseRegister = (
  name: string,
  config: {
    title: string
    description: string
    inputSchema: z.ZodType
    annotations: { readOnlyHint: boolean; destructiveHint: boolean; openWorldHint: boolean }
  },
  cb: (args: never) => Promise<{
    isError?: boolean
    content: { type: "text"; text: string }[]
    structuredContent?: Record<string, unknown>
  }>,
) => void

export function defineTool<S extends z.ZodType>(
  server: ToolServer,
  name: string,
  config: { title: string; description: string; inputSchema: S },
  handle: (input: z.infer<S>) => { text: string; data: Record<string, unknown> } | { error: string },
) {
  const register = server.registerTool.bind(server) as unknown as LooseRegister
  register(
    name,
    {
      title: config.title,
      description: config.description,
      inputSchema: config.inputSchema,
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    },
    async (args) => {
      try {
        const result = handle(args as z.infer<S>)
        if ("error" in result) {
          return { isError: true, content: [{ type: "text" as const, text: result.error }] }
        }
        return {
          content: [{ type: "text" as const, text: result.text }],
          structuredContent: result.data,
        }
      } catch {
        return {
          isError: true,
          content: [{ type: "text" as const, text: "The tool could not complete that request." }],
        }
      }
    },
  )
}
