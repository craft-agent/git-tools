# Tools and skills

Every tool the package registers, by toolset. Each toolset comes with a skill
that tells an agent how to use its tools;
[`settings.md`](settings.md#skills-and-toolsets) says which skills each harness
registers.

## `repo`

One read tool, which changes nothing and reaches no remote. The `git-repo`
skill says when to use each method.

| Tool            | Method        | Reads                                                                                                                                                      |
| --------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git_repo_read` | `status`      | the branch and its upstream, how it stands against the remote default branch, files by state, an operation in progress, stashes, worktrees, the last fetch |
|                 | `conflicts`   | what a merge, rebase, cherry-pick or revert left: its sides, and each conflicted file's marker regions or its lockfile command                             |
|                 | `conventions` | recent commit subjects with their conventional types and scopes, and the commit config files and pull request template in the tree                         |
|                 | `origin`      | the commit a change came from, by sha, blame or pickaxe, with its full message                                                                             |

## `commit`

One read tool for the checks before a commit, and four write tools. The
`git-commit` skill says how they fit together.

| Tool                | Class             | Does                                                                                                                                                                                                                                                                                                  |
| ------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git_commit_read`   | read              | `lint`: a candidate message against the neutral rules and the repository's commitlint; `secrets`: credentials in the staged changes, the unstaged changes or a range; `hunks`: the unstaged hunks with the digest of their diff; `amend`: whether to correct a commit by amend, fixup or a new commit |
| `git_commit_stage`  | idempotent change | stages the hunks of a listing, pinned by its digest                                                                                                                                                                                                                                                   |
| `git_commit_create` | add               | commits what is staged with the checked message, or a fixup of an earlier commit                                                                                                                                                                                                                      |
| `git_commit_amend`  | overwrite         | replaces HEAD with the staged changes and a message, under the rule for rewriting commits                                                                                                                                                                                                             |
| `git_commit_verify` | administrative    | runs a command at each commit of the branch in a throwaway worktree                                                                                                                                                                                                                                   |

A second skill, [`git-commit-craft`](../skills/git-commit-craft/SKILL.md), adds
no tool. It is the working method: how the repository's commit convention is
found, how a change is cut into commits that each pass the checks, when
earlier work is amended, fixed up or followed by a new commit, how a message
is worded, and how a change is traced to its commit, pull request and issue.
The request and the repository's own rules and history come before its
defaults. It is shown as `git-tools:git-commit-craft` in Claude Code and
`git-tools:commit-craft` in Hermes. It is linked to the `commit` toolset, and
says what to do when the `repo` or `rebase` tools are off.

## `rebase`

One read tool for the stack of the checked-out branch, and three write tools.
A stack is read from ancestry, so a branch alone is a stack of one layer. The
`git-rebase` skill says how they fit together.

| Tool                | Class     | Does                                                                                                                                                                       |
| ------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git_rebase_read`   | read      | `stack`: the layers of the branch's line, bottom to top, with their commits and fixups, how each stands to its remote branch, and whether the whole stack may be rewritten |
| `git_rebase_start`  | overwrite | rebases every layer onto the latest default branch, or folds the fixups in place, under the rule for rewriting commits; a stop on conflicts is a paused result             |
| `git_rebase_resume` | overwrite | continues, skips or aborts a stopped rebase                                                                                                                                |
| `git_rebase_split`  | add       | cuts the branch into lower layer branches at given commits, or adds an empty layer on top                                                                                  |

## `worktree`

One read tool that lists the worktrees, and two write tools that add one where
the layout puts it and remove one without losing work. The toolset is opt-in.
The `git-worktree` skill says how they fit together, and the layout is under
[Settings](settings.md).

| Tool                  | Class     | Does                                                                                                                                                                                                                               |
| --------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git_worktree_read`   | read      | `list`: every worktree of the repository from git alone: its directory, branch and commit, whether it is the main one or the caller's, locked or gone, and whether it sits where the layout puts it                                |
| `git_worktree_add`    | add       | adds a worktree for a branch at `<root>/<repository>/<branch>`: an existing branch as it is, a new one cut from `from`, else from origin's fetched default branch, with no upstream and no hooks on the checkout                   |
| `git_worktree_remove` | overwrite | removes a worktree, never forced: refuses changed files, commits no ref holds and an operation in progress; deletes its branch only once proven landed (ancestry, or a merged pull request on GitHub), and says why a branch stays |

## `push`

One read tool that previews a push, and one write tool that pushes exactly
what the preview returned, leased on the remote commit each branch expects.
The toolset is opt-in. The `git-push` skill says how they fit together.

| Tool            | Class          | Does                                                                                                                                                                                                                                                    |
| --------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git_push_read` | read           | `preview`: per branch of the line, read live from the remote, the kind of push, the commits the remote lacks and what a force drops; refusals, warnings, the secret scan and the published-text rules; and `send`, the arguments that push exactly this |
| `git_push_send` | administrative | pushes the preview's `send` in one atomic push with a lease per branch, after checking it again; a branch or remote that moved is `stale`, and nothing is pushed                                                                                        |

## Grants (`grants`)

Off by default. Delegates bounded writes for jobs where no person can answer;
see [Writes no one is there to approve](permissions.md#writes-no-one-is-there-to-approve).

| Tool               | What it does                                             | Class          |
| ------------------ | -------------------------------------------------------- | -------------- |
| `git_grant_create` | ask a person to delegate one tool's writes within limits | administrative |
| `git_grant_read`   | list grants and their use, or read the usage log         | read           |
| `git_grant_revoke` | remove a grant so no more calls run under it             | overwrite      |
