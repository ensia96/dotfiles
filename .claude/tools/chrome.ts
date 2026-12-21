import { $, serve, tool } from "./utility.ts";

await serve("chrome", {
  open: tool({
    args: {},
    description: "브라우저 작업 전에 크롬 열기",
    execute: () =>
      $`open -a "Google Chrome" --args --profile-directory="Default" && sleep 5`,
  }),
  quit: tool({
    args: {},
    description: "브라우저 작업 후에 모든 탭을 닫고 크롬 종료",
    execute: () => $`if pgrep -xq "Google Chrome"; then osascript -e '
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
    '; fi`,
  }),
});
