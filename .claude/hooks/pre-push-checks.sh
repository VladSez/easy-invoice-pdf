#!/usr/bin/env bash
# Claude Code PreToolUse hook: before Claude runs `git push`, format, lint and run the
# unit tests, and block the push if any of them fails.
#
# Reads the hook's JSON on stdin. Exit 0 lets the command run; exit 2 blocks it and
# hands stderr back to Claude as the reason.

set -uo pipefail

input=$(cat)

command=$(jq -r '.tool_input.command // ""' <<<"$input")

# only `git push`, as a command of its own (also after `&&`, `;` or `|`), not a mention
if ! grep -Eq '(^|[;&|][[:space:]]*|^[[:space:]]*)git([[:space:]]+-[^[:space:]]+)*[[:space:]]+push([[:space:]]|$)' <<<"$command"; then
  exit 0
fi

cwd=$(jq -r '.cwd // empty' <<<"$input")

repo_root=$(git -C "${cwd:-${CLAUDE_PROJECT_DIR:-.}}" rev-parse --show-toplevel 2>/dev/null) || exit 0

cd "$repo_root" || exit 0

# a checkout without dependencies installed can't run any of the checks
if [ ! -d node_modules ]; then
  echo "pre-push checks: node_modules is missing in $repo_root. Run \`pnpm install --frozen-lockfile\` and push again." >&2
  exit 2
fi

log=$(mktemp)

trap 'rm -f "$log"' EXIT

fail() {
  echo "pre-push checks: $1 failed, so the push was blocked. Fix it, commit, and push again." >&2
  echo "--- last lines of output ---" >&2
  tail -n 40 "$log" >&2
  exit 2
}

# 1. format. oxfmt rewrites files, so a file it changes was committed unformatted.
changed_before=$(git diff --name-only)

if ! pnpm format >"$log" 2>&1; then
  fail "pnpm format"
fi

changed_after=$(git diff --name-only)

if [ "$changed_before" != "$changed_after" ]; then
  newly_changed=$(comm -13 <(sort <<<"$changed_before") <(sort <<<"$changed_after"))

  {
    echo "pre-push checks: pnpm format changed files that were committed unformatted, so the push was blocked."
    echo "Review and commit these, then push again:"
    echo "$newly_changed"
  } >&2

  exit 2
fi

# 2. lint. SKIP_ENV_VALIDATION is allowed for lint (CLAUDE.md) and lets it run in a
# checkout that has no .env.local, such as a fresh worktree.
if ! SKIP_ENV_VALIDATION=true pnpm lint >"$log" 2>&1; then
  fail "pnpm lint"
fi

# 3. unit tests
if ! pnpm vitest --run >"$log" 2>&1; then
  fail "pnpm vitest --run"
fi

exit 0
