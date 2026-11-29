#!/usr/bin/env bash
# Claude Code PreToolUse hook: before Claude runs `git push`, fetch origin/main and warn
# when the branch is missing commits from it.
#
# CI checks a PR as if merged into the latest main, so a branch can pass every local
# check and still fail there (a sibling PR that landed meanwhile left a constant unused).
# The warning lists what landed and whether merging would conflict, and asks before the
# push goes ahead: being behind is not always wrong, so this asks rather than blocks.
#
# Reads the hook's JSON on stdin. Silence and exit 0 let the command run; a JSON
# `permissionDecision: "ask"` puts the warning in front of the user. Needs jq and
# python3, both on macOS by default.

set -uo pipefail

input=$(cat)

command=$(jq -r '.tool_input.command // ""' <<<"$input")

cwd=$(jq -r '.cwd // empty' <<<"$input")

# Find the folder the push runs in, or nothing when the command does not push. The
# command is split into its parts at `&&`, `||`, `;` and `|`; a `cd <dir>` part moves
# the folder for the parts after it, and git's `-C <dir>` moves it for that git call.
# Options that take a value (`-C`, `-c`) are skipped with it, so `git -C . push` and
# `git -c k=v push` count; a mention such as `echo "git push"` does not.
push_dir=$(
  COMMAND="$command" START_DIR="${cwd:-${CLAUDE_PROJECT_DIR:-.}}" python3 -I - <<'PY'
import os, re, shlex

command = os.environ["COMMAND"]
folder = os.environ["START_DIR"]

for part in re.split(r"&&|\|\||;|\||\n", command):
    try:
        words = shlex.split(part)
    except ValueError:
        continue
    if not words:
        continue
    if words[0] == "cd" and len(words) > 1:
        folder = os.path.join(folder, os.path.expanduser(words[1]))
        continue
    if words[0] != "git":
        continue
    target = folder
    i = 1
    while i < len(words) and words[i].startswith("-"):
        if words[i] in ("-C", "-c") and i + 1 < len(words):
            if words[i] == "-C":
                target = os.path.join(target, os.path.expanduser(words[i + 1]))
            i += 2
        else:
            i += 1
    if i < len(words) and words[i] == "push":
        print(os.path.normpath(target))
        break
PY
)

if [ -z "$push_dir" ]; then
  exit 0
fi

repo_root=$(git -C "$push_dir" rev-parse --show-toplevel 2>/dev/null) || exit 0

cd "$repo_root" || exit 0

branch=$(git rev-parse --abbrev-ref HEAD 2>/dev/null) || exit 0

# main itself, or a detached HEAD, has nothing to be behind
if [ "$branch" = "main" ] || [ "$branch" = "HEAD" ]; then
  exit 0
fi

# fail open: no network or no remote must never stop a push
GIT_TERMINAL_PROMPT=0 git fetch --quiet origin main 2>/dev/null || exit 0

behind=$(git rev-list --count HEAD..origin/main 2>/dev/null) || exit 0

if [ "$behind" -eq 0 ]; then
  exit 0
fi

landed=$(git log --format='- %h %s' HEAD..origin/main | head -n 5)

if [ "$behind" -gt 5 ]; then
  landed="$landed
- ...and $((behind - 5)) more"
fi

# --write-tree exits 1 when the merge would conflict, and lists the files after the tree
if conflicts=$(git merge-tree --write-tree --name-only HEAD origin/main 2>/dev/null); then
  merge_note="A trial merge shows no conflicts."
else
  conflicted_files=$(sed -n '2,6p' <<<"$conflicts" | sed '/^$/d; s/^/  /')
  merge_note="A trial merge would conflict in:
$conflicted_files"
fi

reason="$branch is $behind commit(s) behind origin/main:
$landed

$merge_note
CI checks the PR merged into the latest main, so it can fail on things that pass locally. Consider \`git merge origin/main\` and re-running the checks before pushing."

jq -n --arg reason "$reason" '{
  hookSpecificOutput: {
    hookEventName: "PreToolUse",
    permissionDecision: "ask",
    permissionDecisionReason: $reason
  }
}'

exit 0
