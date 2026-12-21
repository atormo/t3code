#!/usr/bin/env bash
# Checks that keep the fork's own features working after an upstream merge.
# Typechecks every package the fork touches and runs the tests that cover fork code.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

echo "==> Format, lint and typecheck"
# t3code has no per-package typecheck task; this checks the whole workspace in one pass.
vp run check

echo "==> Browser for the browser tests"
# Upstream bumps Playwright now and then; fetch the browser that version needs (no-op when present).
apps/web/node_modules/.bin/playwright install chromium-headless-shell

echo "==> Fork tests"
vp test run \
  apps/server/src/notes/Notes.test.ts \
  apps/web/src/uiStateStore.test.ts \
  apps/web/src/components/Sidebar.logic.test.ts \
  apps/server/src/ws.test.ts \
  apps/web/src/fork/statusbar/KeepAwake.browser.test.tsx \
  apps/web/src/fork/sidebar/projectOrganization.test.ts \
  apps/web/src/fork/sidebar/subprojects.logic.test.ts \
  apps/web/src/fork/sidebar/cards.logic.test.ts \
  apps/web/src/fork/inprogress/inProgress.logic.test.ts \
  apps/web/src/components/files/FilePreviewPanel.browser.test.tsx \
  apps/web/src/rightPanelStore.test.ts \
  apps/desktop/src/fork/forkUpdates.test.ts \
  apps/desktop/src/ipc/methods/appIcon.test.ts \
  apps/server/src/mcpStatus apps/server/src/skills/McpStatus.test.ts \
  apps/web/src/fork/statusbar/mcpStatus.logic.test.ts \
  apps/web/src/fork/statusbar/activity.logic.test.ts \
  apps/web/src/fork/board/board.logic.test.ts \
  apps/web/src/fork/chatview/disclosureDefaults.test.ts \
  apps/web/src/fork/chatview/screenshotMedia.test.ts \
  apps/web/src/fork/chatview/CopyableInlineCode.browser.test.tsx \
  apps/web/src/lib/imageCompression.test.ts \
  apps/web/src/components/chat/MessagesTimeline.logic.test.ts \
  apps/server/src/skills/skillRemoval.test.ts \
  apps/server/src/skills/skillAuthors.test.ts \
  apps/web/src/fork/skills/skillsSection.logic.test.ts \
  apps/web/src/fork/skills/skillCatalog.test.ts \
  apps/server/src/telemetry/forkTelemetryOptIn.test.ts \
  packages/shared/src/otelEnvironment.test.ts

echo "==> Lint fork code"
vp lint apps/web/src/fork apps/server/src/notes apps/server/src/mcpStatus apps/server/src/skills apps/desktop/src/ipc/methods/keepAwake.ts apps/desktop/src/ipc/methods/appIcon.ts apps/desktop/src/fork

echo "Fork checks passed."
