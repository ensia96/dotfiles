import { z as is } from "zod";
import { $, _, serve, tool } from "./utility.ts";

const project = is.string().describe("프로젝트 절대 경로");

const title = () =>
  `[${$`gh api user --jq .login`}] ${$`TZ=Asia/Seoul date '+%Y-%m-%d %H:%M:%S'`}`;

await serve("github", {
  issue: tool({
    args: { body: is.string().describe("기록할 내용"), project },
    description: "이슈 생성",
    execute: ({ body, project }) =>
      $`cd ${project} && gh issue create --title ${title()} --body ${body} --assignee @me`,
  }),
  "pull-request": tool({
    args: {
      base: is.string().optional().describe("기반 브랜치 (기본: main)"),
      checklist: is
        .object({ item: is.string(), passed: is.boolean() })
        .array()
        .describe("검증 항목"),
      project,
    },
    description: "풀 리퀘스트 생성",
    execute: ({ base = "main", checklist, project }) =>
      $`cd ${project} && gh pr create --base ${base} --head dev --title ${title()} --body ${checklist
        .map(({ item, passed }) => `- [${passed ? "x" : " "}] ${item}`)
        .join("\n")} --assignee @me`,
  }),
  merge: tool({
    args: { project },
    description: "풀 리퀘스트 병합",
    execute: ({ project }) => $`cd ${project} && gh pr merge --merge`,
  }),
  "workflow-list": tool({
    args: {
      branch: is.string().optional().describe("브랜치 이름"),
      project,
    },
    description: "워크플로우 목록 조회",
    execute: ({ branch, project }) =>
      $.pipe(
        _`cd ${project} && gh run list`,
        branch && _`--branch ${branch}`,
        _`--limit 5 --json databaseId,displayTitle,status,conclusion,headBranch`,
      ),
  }),
  "workflow-status": tool({
    args: {
      project,
      runId: is.number().describe("워크플로우 실행 ID"),
    },
    description: "워크플로우 상태 조회",
    execute: ({ project, runId }) =>
      $`cd ${project} && gh run watch ${runId} --exit-status`,
  }),
});
