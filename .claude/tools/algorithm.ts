import { z as is } from "zod";
import { $, _, serve, tool } from "./utility.ts";

const project = is.string().describe("프로젝트 절대 경로");

const PLATFORM = {
  baekjoon: "백준",
  leetcode: "리트코드",
} as const;

const TYPE = {
  chore: "코드 길이 줄이기처럼 동작이 같은 재제출",
  fix: "오답을 고친 재제출",
} as const;

await serve("algorithm", {
  init: tool({
    args: {
      number: is.number().int().positive().describe("문제 번호"),
      platform: is
        .enum(Object.keys(PLATFORM) as [keyof typeof PLATFORM])
        .describe(
          Object.entries(PLATFORM)
            .map(
              ([platform, description]) => `- **${platform}**: ${description}`,
            )
            .join("\n"),
        ),
      project,
      slug: is.string().optional().describe("리트코드 문제 슬러그"),
      title: is.string().describe("문제 제목 원문"),
    },
    description: "다음 문제 풀이 파일 생성",
    execute: ({ number, platform, project, slug, title }) =>
      $.pipe(
        _`cd ${project} && id=$(printf %05d ${number}) && file=${platform}/"\${id%???}xxx/$id. "${title.replace(/[\\/:*?"<>|]/g, (character) => String.fromCharCode(character.charCodeAt(0) + 0xfee0))}.py && mkdir -p "$(dirname "$file")" && set -C &&`,
        platform === "leetcode"
          ? _`code=$(jq -n --arg slug ${slug} '{query: "query($slug: String!) { question(titleSlug: $slug) { codeSnippets { langSlug code } } }", variables: {slug: $slug}}' | curl -s -H 'Content-Type: application/json' -d @- https://leetcode.com/graphql | jq -er --arg q "'''" '.data.question.codeSnippets | map({(.langSlug): .code}) | add | .python3 // ([$q, (.mysql | sub("[[:space:]]+$"; "")), "", $q] | join("\\n"))') && printf '%s\\n' "$code" >"$file"`
          : `echo "print()" >"$file"`,
        `&& echo "$file"`,
      ),
  }),
  commit: tool({
    args: {
      file: is.string().describe("프로젝트 기준 풀이 파일 경로"),
      project,
      reason: is.string().optional().describe("재제출 사유 (재제출일 때만)"),
      type: is
        .enum(Object.keys(TYPE) as [keyof typeof TYPE])
        .optional()
        .describe(
          Object.entries(TYPE)
            .map(([type, description]) => `- **${type}**: ${description}`)
            .join("\n"),
        ),
    },
    description:
      "풀이 커밋 (처음 제출이면 feat, 재제출이면 type과 reason 필요)",
    execute: ({ file, project, reason, type }) =>
      $`cd ${project} && file=${file} reason=${reason} type=${type} && name=$(basename "$file") && if git cat-file -e "HEAD:./$file" 2>/dev/null; then [ -n "$reason" ] && [ -n "$type" ] || { echo '재제출: type과 reason 필요' >&2; exit 1; }; message="$type: $name - $reason"; else message="feat: $name"; fi && autopep8 --ignore=E731 --in-place -- "$file" && git add -- "$file" && git commit -m "$message" -- "$file"`,
  }),
});
