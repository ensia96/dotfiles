import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { z as is } from "zod";
import { $, serve, tool } from "./utility.ts";

const TYPE = {
  feedback: "작업 피드백",
  project: "진행 중인 일",
  reference: "외부 자료 위치",
  user: "사용자",
} as const;

await serve("memory", {
  save: tool({
    args: {
      content: is.string().describe("기억할 내용"),
      name: is
        .string()
        .regex(/^(?!memory$)[a-z0-9-]+$/)
        .describe("영어 케밥 케이스 이름"),
      summary: is.string().describe("한 줄 요약"),
      title: is.string().describe("제목"),
      type: is
        .enum(Object.keys(TYPE) as [keyof typeof TYPE])
        .describe(
          Object.entries(TYPE)
            .map(([type, description]) => `- **${type}**: ${description}`)
            .join("\n"),
        ),
    },
    description: "메모리 저장 (같은 이름이 있으면 교체)",
    execute: ({ content, name, summary, title, type }) => {
      const project = $`git rev-parse --show-toplevel 2>/dev/null || pwd`;
      const directory = `${homedir()}/.claude/projects/${project.replace(/[^a-zA-Z0-9]/g, "-")}/memory`;
      const index = `${directory}/MEMORY.md`;
      const lines = existsSync(index)
        ? readFileSync(index, "utf-8").trimEnd().split("\n")
        : [];
      const link = `(${name}.md)`;
      const line = `- [${title}]${link} — ${summary}`;
      const position = lines.findIndex((line) => line.includes(link));
      if (position < 0) lines.push(line);
      else lines[position] = line;
      mkdirSync(directory, { recursive: true });
      writeFileSync(
        `${directory}/${name}.md`,
        `---\nname: ${name}\ndescription: ${JSON.stringify(summary)}\nmetadata:\n  modified: ${$`TZ=Asia/Seoul date '+%Y-%m-%d %H:%M:%S'`}\n  type: ${type}\n---\n\n${content}\n`,
      );
      writeFileSync(index, `${lines.join("\n")}\n`);
      return `${directory}/${name}.md`;
    },
  }),
});
