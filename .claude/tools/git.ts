import { z as is } from "zod";
import { $, serve, tool } from "./utility.ts";

const project = is.string().describe("프로젝트 절대 경로");

const TYPE = {
  chore: "동작에 영향을 주지 않는 변경사항",
  docs: "문서, 주석 등 주변 내용 변경사항",
  feat: "chore, docs, fix 이외의 모든 변경사항",
  fix: "의도하지 않은 동작에 대한 수정 변경사항",
} as const;

await serve("git", {
  status: tool({
    args: { project },
    description: "상태 조회",
    execute: ({ project }) => $`cd ${project} && git status --short --branch`,
  }),
  diff: tool({
    args: { project },
    description: "변경사항 조회",
    execute: ({ project }) => $`cd ${project} && git diff HEAD`,
  }),
  log: tool({
    args: { project },
    description: "커밋 기록 조회",
    execute: ({ project }) => $`cd ${project} && git log --oneline -20`,
  }),
  branch: tool({
    args: {
      base: is.string().optional().describe("기반 브랜치 (기본: main)"),
      project,
    },
    description: "브랜치 적용",
    execute: ({ base = "main", project }) =>
      $`cd ${project} && git fetch origin && git checkout ${base} && git pull && if git show-ref --verify --quiet refs/remotes/origin/dev; then git checkout dev; else git checkout -b dev && git push -u origin dev; fi && git pull`,
  }),
  commit: tool({
    args: {
      message: is.string().describe("변경사항 설명"),
      project,
      type: is
        .enum(Object.keys(TYPE) as [keyof typeof TYPE])
        .describe(
          Object.entries(TYPE)
            .map(([type, description]) => `- **${type}**: ${description}`)
            .join("\n"),
        ),
    },
    description: "커밋 생성",
    execute: ({ message, project, type }) =>
      $`cd ${project} && git commit -m ${`${type}: ${message}`}`,
  }),
  push: tool({
    args: { project },
    description: "푸시 (결정권자 확인 후에만)",
    execute: ({ project }) => $`cd ${project} && git push -u origin HEAD 2>&1`,
  }),
});
