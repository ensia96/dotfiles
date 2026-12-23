import { $, serve, tool } from "./utility.ts";

await serve("chrome", {
  quit: tool({
    args: {},
    description: "크롬을 쓰는 작업이 없으면 크롬 종료",
    execute: () => $("sh ~/.claude/hooks/chrome.sh quit"),
  }),
});
