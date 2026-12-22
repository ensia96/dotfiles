#!/bin/sh

mark="${TMPDIR:-/tmp}/claude-chrome-$(jq -r '.agent_id // .session_id // "default"')"

case "$1" in
  open)
    pgrep -xq "Google Chrome" && exit 0
    open -a "Google Chrome" --args --profile-directory=Default
    touch "$mark"
    for _ in $(seq 40); do
      pgrep -fq -- --chrome-native-host && break
      sleep 0.5
    done
    sleep 3
    ;;
  close)
    [ -f "$mark" ] || exit 0
    rm "$mark"
    pgrep -xq "Google Chrome" || exit 0
    osascript -e '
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
    '
    ;;
esac
