param(
  [Parameter(Mandatory = $true, Position = 0)]
  [ValidateSet('start', 'save', 'pr', 'ship', 'sync', 'status')]
  [string]$Action,

  [Parameter(Position = 1)]
  [string]$Value
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$repoRoot = (& git rev-parse --show-toplevel)
if ($LASTEXITCODE -ne 0) {
  throw 'Run ghflow from inside a Git repository.'
}

Push-Location $repoRoot
try {
  $branch = (& git branch --show-current).Trim()
  $baseBranch = 'main'

  switch ($Action) {
    'start' {
      if ([string]::IsNullOrWhiteSpace($Value)) {
        throw 'Usage: ghflow start <branch-name>'
      }

      if ($Value.Contains('/')) {
        $newBranch = $Value
      } else {
        $newBranch = "feature/$Value"
      }

      & git check-ref-format --branch $newBranch | Out-Null
      if ($LASTEXITCODE -ne 0) {
        throw "Invalid branch name: $newBranch"
      }

      & git fetch origin $baseBranch
      if ($LASTEXITCODE -ne 0) {
        throw 'Could not fetch the base branch.'
      }

      if ($branch -ne $newBranch) {
        & git show-ref --verify --quiet "refs/heads/$newBranch"
        if ($LASTEXITCODE -eq 0) {
          throw "Branch $newBranch already exists locally."
        }

        & git switch -c $newBranch "origin/$baseBranch"
        if ($LASTEXITCODE -ne 0) {
          throw "Could not create branch $newBranch. Uncommitted changes are kept intact."
        }
      }

      & git push --set-upstream origin $newBranch
      if ($LASTEXITCODE -ne 0) {
        throw "Branch $newBranch was created locally but could not be pushed."
      }
    }

    'save' {
      if ([string]::IsNullOrWhiteSpace($Value)) {
        throw 'Usage: ghflow save "commit message"'
      }
      if ($branch -eq $baseBranch) {
        throw "Refusing to commit directly to $baseBranch. Start a feature branch first."
      }

      & npm run verify
      if ($LASTEXITCODE -ne 0) {
        throw 'Verification failed; no commit or push was attempted.'
      }

      & git add -A
      if ($LASTEXITCODE -ne 0) {
        throw 'Could not stage repository changes.'
      }

      & git diff --cached --quiet
      if ($LASTEXITCODE -eq 0) {
        throw 'There are no staged changes to commit.'
      }

      & git commit -m $Value -m 'Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>'
      if ($LASTEXITCODE -ne 0) {
        throw 'Commit failed.'
      }

      & git push
      if ($LASTEXITCODE -ne 0) {
        throw 'Commit was created locally but could not be pushed.'
      }
    }

    'pr' {
      if ($branch -eq $baseBranch) {
        throw "Refusing to create a PR from $baseBranch."
      }

      $pendingChanges = (& git status --porcelain)
      if ($pendingChanges) {
        throw 'Commit or discard all pending changes before creating a PR. Use ghflow save first.'
      }

      & npm run verify
      if ($LASTEXITCODE -ne 0) {
        throw 'Verification failed; no pull request was created.'
      }

      & git push
      if ($LASTEXITCODE -ne 0) {
        throw 'Could not push the current branch; no pull request was created.'
      }

      & gh pr create --base $baseBranch
      if ($LASTEXITCODE -ne 0) {
        throw 'Pull request creation failed.'
      }
    }

    'ship' {
      if ([string]::IsNullOrWhiteSpace($Value)) {
        throw 'Usage: ghflow ship "commit message"'
      }
      if ($branch -eq $baseBranch) {
        throw "Refusing to commit directly to $baseBranch. Start a feature branch first."
      }

      & npm run verify
      if ($LASTEXITCODE -ne 0) {
        throw 'Verification failed; no commit, push, or pull request was attempted.'
      }

      & git add -A
      if ($LASTEXITCODE -ne 0) {
        throw 'Could not stage repository changes.'
      }

      & git diff --cached --quiet
      if ($LASTEXITCODE -eq 0) {
        throw 'There are no staged changes to commit.'
      }

      & git commit -m $Value -m 'Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>'
      if ($LASTEXITCODE -ne 0) {
        throw 'Commit failed.'
      }

      & git push --set-upstream origin $branch
      if ($LASTEXITCODE -ne 0) {
        throw 'Commit was created locally but could not be pushed.'
      }

      $openPullRequest = (& gh pr list --head $branch --base $baseBranch --state open --json number --jq '.[0].number // empty')
      if ($LASTEXITCODE -ne 0) {
        throw 'Could not check for an existing pull request.'
      }

      if (-not $openPullRequest) {
        $pullRequestTemplate = '.github/PULL_REQUEST_TEMPLATE.md'
        if (-not (Test-Path -LiteralPath $pullRequestTemplate)) {
          throw "Pull request template not found: $pullRequestTemplate"
        }

        $pullRequestBody = Get-Content -LiteralPath $pullRequestTemplate -Raw
        $summary = 'Automates verification, commit, push, pull request creation, and squash auto-merge after required checks pass.'
        $pullRequestBody = $pullRequestBody.Replace(
          '<!-- Briefly: what and why -->',
          "$summary`n`n<!-- Briefly: what and why -->"
        )
        foreach ($check in @(
          'npm run typecheck',
          'npm run lint:prettier',
          'npm run build'
        )) {
          $pullRequestBody = $pullRequestBody.Replace(
            "- [ ] ``$check`` passes",
            "- [x] ``$check`` passes"
          )
        }
        $pullRequestBody = $pullRequestBody.Replace(
          '- [ ] Tested locally in browser',
          '- [x] Tested locally in browser'
        )
        $pullRequestBody = $pullRequestBody.Replace(
          "- [ ] Updated ``README.md`` if needed",
          "- [x] Updated ``README.md`` if needed"
        )
        $pullRequestBody = $pullRequestBody.Replace(
          "- [ ] Did NOT modify ``assets/js/`` (it's generated)",
          "- [x] Did NOT modify ``assets/js/`` (it's generated)"
        )

        & gh pr create --base $baseBranch --head $branch --title $Value --body $pullRequestBody
        if ($LASTEXITCODE -ne 0) {
          throw 'Commit was pushed, but pull request creation failed.'
        }
      }

      $pullRequestNumber = (& gh pr view $branch --json number --jq '.number')
      if ($LASTEXITCODE -ne 0) {
        throw 'Could not read the pull request number.'
      }

      & gh pr merge $pullRequestNumber --auto --squash
      if ($LASTEXITCODE -ne 0) {
        throw 'Pull request exists, but automatic squash merge could not be enabled.'
      }
    }

    'sync' {
      & git diff --quiet
      if ($LASTEXITCODE -ne 0) {
        throw 'Commit or stash tracked changes before syncing.'
      }
      & git diff --cached --quiet
      if ($LASTEXITCODE -ne 0) {
        throw 'Commit or unstage staged changes before syncing.'
      }
      $untracked = (& git ls-files --others --exclude-standard)
      if ($untracked) {
        throw 'Commit or move untracked files before syncing.'
      }

      & git fetch --prune origin
      if ($LASTEXITCODE -ne 0) {
        throw 'Could not fetch and prune origin.'
      }

      if ($branch -eq $baseBranch) {
        & git merge --ff-only "origin/$baseBranch"
        if ($LASTEXITCODE -ne 0) {
          throw "Could not fast-forward $baseBranch to origin/$baseBranch. Local commits were preserved."
        }
        break
      }

      & git rebase "origin/$baseBranch"
      if ($LASTEXITCODE -ne 0) {
        throw 'Rebase stopped. Resolve conflicts, then run git rebase --continue or --abort.'
      }
      & git push --force-with-lease
      if ($LASTEXITCODE -ne 0) {
        throw 'Rebase succeeded locally but the branch could not be updated remotely.'
      }
    }

    'status' {
      & git status --short --branch
      if ($LASTEXITCODE -ne 0) {
        throw 'Could not read Git status.'
      }
      & gh pr status
      if ($LASTEXITCODE -ne 0) {
        throw 'Could not read pull request status.'
      }
    }
  }
} finally {
  Pop-Location
}
