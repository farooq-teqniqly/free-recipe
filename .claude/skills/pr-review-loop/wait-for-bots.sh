#!/usr/bin/env bash
# Waits until the bots and CI have reported on a pull request's head commit.
# Usage: wait-for-bots.sh <pr-number> [timeout-seconds] [poll-seconds]
# Exit 0: everything has reported (passing or not; read it with bot-findings.sh).
# Exit 1: timed out; prints what is still missing.
set -euo pipefail

pr="${1:?usage: wait-for-bots.sh <pr-number> [timeout-seconds] [poll-seconds]}"
timeout="${2:-540}"
interval="${3:-30}"
reviewers_file="$(dirname "$0")/reviewers.txt"

# Prints "true" when reviewers.txt lists the bot, for use as a jq argument.
uses() {
  if grep -qx "$1" "$reviewers_file"; then echo true; else echo false; fi
}
qodo="$(uses qodo)"
sonarcloud="$(uses sonarcloud)"
gitguardian="$(uses gitguardian)"

# Prints one line per thing still missing for the head commit, and nothing when all is in.
missing() {
  local sha current comments workflows runs statuses
  sha="$(gh api "repos/{owner}/{repo}/pulls/$pr" --jq .head.sha)" || return 1
  comments="$(gh api --paginate "repos/{owner}/{repo}/issues/$pr/comments")" || return 1
  workflows="$(gh api --paginate "repos/{owner}/{repo}/actions/runs?head_sha=$sha")" || return 1
  runs="$(gh api --paginate "repos/{owner}/{repo}/commits/$sha/check-runs")" || return 1
  statuses="$(gh api --paginate "repos/{owner}/{repo}/commits/$sha/statuses")" || return 1

  # Qodo edits its comments in place and may not review a follow-up push again: "Review updated
  # until" then stays on the old commit, and only the summary's "Assessed commit" moves. A bare
  # link to the head is not enough, since finding updates carry one too.
  jq -rs --arg sha "$sha" --argjson qodo "$qodo" '
    select($qodo)
    | [add // [] | .[] | select(.user.type == "Bot" and (.user.login | test("qodo"; "i"))) | .body] as $bodies
    | (if any($bodies[]; test("Assessed commit <a href=\"[^\"]*/commit/" + $sha)) then empty
        else "Qodo assessment of \($sha)" end),
      (if any($bodies[]; contains("Code Review by Qodo")) then empty else "Qodo code review" end)
  ' <<<"$comments" || return 1

  # A job that waits on another has no check run until its turn, so the check runs alone can all
  # be complete between two jobs. The workflow run stays open until its last job is done.
  jq -rs '
    [.[].workflow_runs[]] as $workflows
    | (select($workflows == []) | "no workflow run has started"),
      ($workflows[] | select(.status != "completed") | "workflow \(.name): \(.status)")
  ' <<<"$workflows" || return 1

  # SonarCloud posts no check at all when sonarqube-analysis is skipped.
  jq -rs --argjson sonarcloud "$sonarcloud" --argjson gitguardian "$gitguardian" '
    [.[].check_runs[]] as $runs
    | ($runs[] | select(.status != "completed") | "check \(.name): \(.status)"),
      ((if $gitguardian then "GitGuardian Security Checks" else empty end),
        (if $sonarcloud then "sonarqube-analysis" else empty end)
        | . as $name
        | select(all($runs[]; .name != $name)) | "check \($name): not started"),
      (select($sonarcloud
          and any($runs[]; .name == "sonarqube-analysis" and .conclusion == "success")
          and all($runs[]; .name != "SonarCloud Code Analysis"))
        | "check SonarCloud Code Analysis: not started")
  ' <<<"$runs" || return 1

  jq -rs 'add // [] | group_by(.context) | map(max_by(.updated_at)) | .[]
    | select(.state == "pending") | "status \(.context): pending"' <<<"$statuses" || return 1

  # A push during the reads above would turn them into an all-clear for the old commit.
  current="$(gh api "repos/{owner}/{repo}/pulls/$pr" --jq .head.sha)" || return 1
  if [ "$current" != "$sha" ]; then
    echo "head moved to $current"
  fi
}

SECONDS=0
while true; do
  if left="$(missing)"; then
    if [ -z "$left" ]; then
      echo "Everything has reported on PR $pr after ${SECONDS}s."
      exit 0
    fi
  else
    left="a GitHub read failed (see the error above)"
  fi
  if [ "$SECONDS" -ge "$timeout" ]; then
    printf 'Timed out after %ss. Still missing:\n%s\n' "$SECONDS" "$left" >&2
    printf 'If this repo does not use one of these bots, remove it from %s.\n' "$reviewers_file" >&2
    exit 1
  fi
  sleep "$interval"
done
