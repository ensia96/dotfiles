#!/bin/sh

directory=/tmp/claude-chrome
lock="$directory/.lock"
mkdir -p "$directory"

case "$1" in
  open | close) mark="$directory/$(jq -r '"\(.session_id)-\(.agent_id // "main")"')" ;;
esac

case "$1" in
  open)
    owner=$PPID
    while [ "${owner:-0}" -gt 1 ] &&
      [ "$(basename "$(ps -o comm= -p "$owner")")" != claude ]; do
      owner=$(ps -o ppid= -p "$owner" | tr -d ' ')
    done
    [ "${owner:-0}" -gt 1 ] || owner=
    lockf -k "$lock" sh -c 'echo "$1" > "$2"' _ "$owner" "$mark"
    pgrep -xq "Google Chrome" && exit 0
    open -a "Google Chrome" --args --profile-directory=Default
    for _ in $(seq 40); do
      pgrep -fq -- --chrome-native-host && break
      sleep 0.5
    done
    sleep 3
    ;;
  close | quit)
    [ "$1" = quit ] || [ -f "$mark" ] || exit 0
    exec lockf -k "$lock" sh "$0" sweep "$mark"
    ;;
  sweep)
    [ -z "$2" ] || rm -f "$2"
    for mark in "$directory"/*; do
      [ -f "$mark" ] || continue
      owner=$(cat "$mark")
      if [ -n "$(find "$mark" -mmin +60)" ] ||
        { [ -n "$owner" ] && ! kill -0 "$owner" 2>/dev/null; }; then
        rm "$mark"
      fi
    done
    if ! pgrep -xq "Google Chrome"; then
      echo "크롬이 이미 꺼져 있음"
      exit 0
    fi
    count=$(find "$directory" -type f ! -name .lock | wc -l | tr -d ' ')
    if [ "$count" -gt 0 ]; then
      echo "작업 ${count}개가 크롬을 쓰는 중이라 끄지 않음"
      exit 0
    fi
    if ! error=$(osascript -e '
      tell application "Google Chrome"
        repeat with target in windows
          tell target
            make new tab at end of tabs
            repeat while (count of tabs) > 1
              close tab 1
            end repeat
          end tell
        end repeat
        delay 1
        quit
      end tell
    ' 2>&1 >/dev/null); then
      echo "탭 정리 실패: $error" >&2
      failed=1
    fi
    for try in $(seq 20); do
      pgrep -xq "Google Chrome" || break
      if [ "$try" -eq 10 ]; then
        pkill -x "Google Chrome"
        echo "정상 종료되지 않아 강제 종료함" >&2
        failed=1
      fi
      sleep 0.5
    done
    if pgrep -xq "Google Chrome"; then
      echo "크롬 종료 실패" >&2
      exit 1
    fi
    echo "크롬 종료"
    [ -z "$failed" ] || exit 1
    ;;
esac
