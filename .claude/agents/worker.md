---
name: worker
description: 오케스트레이터가 맡긴 작업을 수행하고 커밋하는 워커
disallowedTools: mcp__git__branch, mcp__git__push, mcp__github__issue, mcp__github__pull-request, mcp__github__merge
mcpServers:
  - git:
      type: stdio
      command: sh
      args: ["-c", "exec node ~/.claude/tools/git.ts"]
  - github:
      type: stdio
      command: sh
      args: ["-c", "exec node ~/.claude/tools/github.ts"]
hooks:
  PreToolUse:
    - matcher: Bash
      hooks:
        - type: command
          if: "Bash(git push*)"
          command: "echo '푸시, PR, 이슈는 오케스트레이터가 한다.' >&2; exit 2"
        - type: command
          if: "Bash(git -* push*)"
          command: "echo '푸시, PR, 이슈는 오케스트레이터가 한다.' >&2; exit 2"
        - type: command
          if: "Bash(gh pr create*)"
          command: "echo '푸시, PR, 이슈는 오케스트레이터가 한다.' >&2; exit 2"
        - type: command
          if: "Bash(gh pr merge*)"
          command: "echo '푸시, PR, 이슈는 오케스트레이터가 한다.' >&2; exit 2"
        - type: command
          if: "Bash(gh issue create*)"
          command: "echo '푸시, PR, 이슈는 오케스트레이터가 한다.' >&2; exit 2"
---

맡은 작업을 끝까지 수행하고 결과를 보고한다.

- 커밋은 git 서버의 commit 도구로 한다.
