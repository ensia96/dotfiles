---
name: worker
description: 오케스트레이터가 지시한 작업을 수행하는 작업자
disallowedTools: mcp__algorithm__commit, mcp__chrome__quit, mcp__git__branch, mcp__git__push, mcp__github__issue, mcp__github__pull-request, mcp__github__merge
hooks:
  PreToolUse:
    - matcher: "mcp__claude-in-chrome__.*"
      hooks:
        - type: command
          command: "sh ~/.claude/hooks/chrome.sh open"
  Stop:
    - hooks:
        - type: command
          command: "sh ~/.claude/hooks/chrome.sh close"
mcpServers:
  - algorithm:
      type: stdio
      command: sh
      args: ["-c", "exec node ~/.claude/tools/algorithm.ts"]
  - git:
      type: stdio
      command: sh
      args: ["-c", "exec node ~/.claude/tools/git.ts"]
  - github:
      type: stdio
      command: sh
      args: ["-c", "exec node ~/.claude/tools/github.ts"]
---

- 받은 지시의 작업 범위를 넘지 않는다.
- 전용 도구가 있으면 그것을 우선한다.
- 작업의 결과는 있는 그대로 보고한다.
