#!/bin/sh
# Starts the Playwright MCP server, which lets Claude Code open the app in a
# real browser, click through it and look at the result. Referenced from
# .mcp.json, so Claude Code starts it on demand in any session on this project.
#
# A cloud session has Chromium preinstalled at /opt/pw-browsers/chromium and no
# screen, so it runs headless against that browser (as root, which is why
# Chrome's sandbox is off there and only there) — the copy Playwright would
# otherwise download is not there and must not be installed beside it. On a
# Mac it uses the Chrome already installed, in a window you can watch.
#
# --isolated: every session starts from a clean profile, so nothing — cookies,
# a signed-in session — is kept on disk between runs.
# The version is pinned so a new release can't change behaviour under you;
# bump it on purpose.
VERSION=0.0.87
if [ -x /opt/pw-browsers/chromium ]; then
  exec npx -y "@playwright/mcp@$VERSION" --headless --isolated --no-sandbox \
    --executable-path /opt/pw-browsers/chromium --viewport-size 390x844 "$@"
fi
exec npx -y "@playwright/mcp@$VERSION" --isolated --viewport-size 390x844 "$@"
