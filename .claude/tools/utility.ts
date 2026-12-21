import { execSync } from "node:child_process";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

type Tool<Args extends z.ZodRawShape> = {
  args: Args;
  description: string;
  execute: (args: z.infer<z.ZodObject<Args>>) => string;
};

export async function serve(name: string, box: Record<string, Tool<any>>) {
  const server = new McpServer({ name, version: "0.1.0" });
  for (const [tool, { args, description, execute }] of Object.entries(box))
    server.registerTool(tool, { description, inputSchema: args }, (input) => {
      try {
        return { content: [{ type: "text" as const, text: execute(input) }] };
      } catch (error: any) {
        return {
          content: [
            {
              type: "text" as const,
              text: String(error.stderr || error.stdout || error.message),
            },
          ],
          isError: true,
        };
      }
    });
  await server.connect(new StdioServerTransport());
}

export function tool<Args extends z.ZodRawShape>(config: Tool<Args>) {
  return config;
}

export function _(command: TemplateStringsArray, ...values: unknown[]) {
  return command.reduce(
    (command, segment, index) =>
      command +
      segment +
      (values.length > index
        ? `'${String(values[index] ?? "")
            .replace(/\x00/g, "")
            .replace(/'/g, "'\\''")}'`
        : ""),
    "",
  );
}

export function $(
  command: string | TemplateStringsArray,
  ...values: unknown[]
) {
  return execSync(
    typeof command === "object" && "raw" in command
      ? _(command, ...values)
      : command,
    { encoding: "utf-8", stdio: "pipe" },
  ).trim();
}

$.pipe = (...parts: (string | false | null | undefined)[]) =>
  $(parts.filter(Boolean).join(" "));
