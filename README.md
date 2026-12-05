# git-tools

Git tools for coding agents: state, commits, rewrites and stacked branches, worktrees and pushing.

The tools cover the state of a working tree, commits, history rewrites and
stacked branches, worktrees and pushing, against any git remote. Pull requests
and native stacks on GitHub are
[github-tools](https://github.com/craft-agent/github-tools)'. The toolsets are
listed under [Tools and skills](#tools-and-skills).

It runs in OpenCode, Claude Code, Codex, Grok Build, Antigravity, Hermes Agent
and any other MCP host. The tools need [Node.js](https://nodejs.org/) 24 or
later and `git`. Where `origin` is on GitHub, a few safety checks also read
it, authenticated as you.

## Install

Install from a release, never from the default branch: only a release tag
carries the built `dist/`. In the commands below, `<version>` is a release's
version (`1.2.3`).

OpenCode takes the package in `opencode.json`:

```json
{
  "plugins": [{ "package": "@craftsamo/git-tools@<version>" }],
  "permissions": [{ "action": "git_*", "resource": "*", "effect": "ask" }]
}
```

The other harnesses install it as a plugin:

```sh
# Claude Code
claude plugin marketplace add craft-agent/plugins
claude plugin install git-tools@craft-agent

# Codex
codex plugin marketplace add craft-agent/plugins
codex plugin add git-tools@craft-agent

# Grok Build
grok plugin install craft-agent/git-tools@v<version> --trust

# Antigravity
agy plugin install https://github.com/craft-agent/git-tools/tree/v<version>

# Hermes Agent installs a commit: <sha> is the one the release tag names
gh api repos/craft-agent/git-tools/commits/v<version> --jq .sha
hermes plugins install craft-agent/git-tools --ref <sha>
hermes plugins enable git-tools
```

[`docs/install.md`](docs/install.md) covers OpenCode V1, pinning Claude Code
and Codex to a release, any other MCP host, and what each harness needs to
know after installing.

## Tools and skills

Each toolset comes with a skill that tells an agent how to use its tools.
There is one toolset per domain; `repo`, `commit` and `rebase` are on by
default, `worktree` and `push` are opt-in.

[`docs/settings.md`](docs/settings.md#skills-and-toolsets) says which skills
each harness registers.

| Toolset    | Covers                                                                   |
| ---------- | ------------------------------------------------------------------------ |
| `repo`     | local reads: status, history, where a change came from, conflicts        |
| `commit`   | staging, the checks before a commit, committing, amending and fixups     |
| `rebase`   | rebasing, stacked branches rebased together, and the rewrite rule        |
| `worktree` | creating, listing and removing worktrees                                 |
| `push`     | pushing one or more branches, against the remote commit each one expects |

### `repo`

One read tool, which changes nothing and reaches no remote. The `git-repo`
skill says when to use each method.

| Tool            | Method        | Reads                                                                                                                                                      |
| --------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git_repo_read` | `status`      | the branch and its upstream, how it stands against the remote default branch, files by state, an operation in progress, stashes, worktrees, the last fetch |
|                 | `conflicts`   | what a merge, rebase, cherry-pick or revert left: its sides, and each conflicted file's marker regions or its lockfile command                             |
|                 | `conventions` | recent commit subjects with their conventional types and scopes, and the commit config files and pull request template in the tree                         |
|                 | `origin`      | the commit a change came from, by sha, blame or pickaxe, with its full message                                                                             |

### `commit`

One read tool for the checks before a commit, and four write tools. The
`git-commit` skill says how they fit together.

| Tool                | Class             | Does                                                                                                                                                                                                                                                                                                  |
| ------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git_commit_read`   | read              | `lint`: a candidate message against the neutral rules and the repository's commitlint; `secrets`: credentials in the staged changes, the unstaged changes or a range; `hunks`: the unstaged hunks with the digest of their diff; `amend`: whether to correct a commit by amend, fixup or a new commit |
| `git_commit_stage`  | idempotent change | stages the hunks of a listing, pinned by its digest                                                                                                                                                                                                                                                   |
| `git_commit_create` | add               | commits what is staged with the checked message, or a fixup of an earlier commit                                                                                                                                                                                                                      |
| `git_commit_amend`  | overwrite         | replaces HEAD with the staged changes and a message, under the rule for rewriting commits                                                                                                                                                                                                             |
| `git_commit_verify` | administrative    | runs a command at each commit of the branch in a throwaway worktree                                                                                                                                                                                                                                   |

### `rebase`

One read tool for the stack of the checked-out branch, and three write tools.
A stack is read from ancestry, so a branch alone is a stack of one layer. The
`git-rebase` skill says how they fit together.

| Tool                | Class     | Does                                                                                                                                                                       |
| ------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git_rebase_read`   | read      | `stack`: the layers of the branch's line, bottom to top, with their commits and fixups, how each stands to its remote branch, and whether the whole stack may be rewritten |
| `git_rebase_start`  | overwrite | rebases every layer onto the latest default branch, or folds the fixups in place, under the rule for rewriting commits; a stop on conflicts is a paused result             |
| `git_rebase_resume` | overwrite | continues, skips or aborts a stopped rebase                                                                                                                                |
| `git_rebase_split`  | add       | cuts the branch into lower layer branches at given commits, or adds an empty layer on top                                                                                  |

### `worktree`

One read tool that lists the worktrees, and two write tools that add one where
the layout puts it and remove one without losing work. The toolset is opt-in.
The `git-worktree` skill says how they fit together, and the layout is under
[Settings](docs/settings.md).

| Tool                  | Class     | Does                                                                                                                                                                                                                               |
| --------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git_worktree_read`   | read      | `list`: every worktree of the repository from git alone: its directory, branch and commit, whether it is the main one or the caller's, locked or gone, and whether it sits where the layout puts it                                |
| `git_worktree_add`    | add       | adds a worktree for a branch at `<root>/<repository>/<branch>`: an existing branch as it is, a new one cut from `from`, else from origin's fetched default branch, with no upstream and no hooks on the checkout                   |
| `git_worktree_remove` | overwrite | removes a worktree, never forced: refuses changed files, commits no ref holds and an operation in progress; deletes its branch only once proven landed (ancestry, or a merged pull request on GitHub), and says why a branch stays |

### `push`

One read tool that previews a push, and one write tool that pushes exactly
what the preview returned, leased on the remote commit each branch expects.
The toolset is opt-in. The `git-push` skill says how they fit together.

| Tool            | Class          | Does                                                                                                                                                                                                                                                    |
| --------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git_push_read` | read           | `preview`: per branch of the line, read live from the remote, the kind of push, the commits the remote lacks and what a force drops; refusals, warnings, the secret scan and the published-text rules; and `send`, the arguments that push exactly this |
| `git_push_send` | administrative | pushes the preview's `send` in one atomic push with a lease per branch, after checking it again; a branch or remote that moved is `stale`, and nothing is pushed                                                                                        |

### Grants (`grants`)

Off by default. Delegates bounded writes for jobs where no person can answer;
see [Writes no one is there to approve](docs/permissions.md#writes-no-one-is-there-to-approve).

| Tool               | What it does                                             | Class          |
| ------------------ | -------------------------------------------------------- | -------------- |
| `git_grant_create` | ask a person to delegate one tool's writes within limits | administrative |
| `git_grant_read`   | list grants and their use, or read the usage log         | read           |
| `git_grant_revoke` | remove a grant so no more calls run under it             | overwrite      |

Every write tool can be granted for its targets, calls per hour and expiry.
A tool adds what a grant can also limit by declaring `bounds` and giving
`measure(args, context)` in its spec: a ceiling (`max`), a yes or no
(`allow`), values from a list (`oneOf`) or the paths a value must sit under
(`prefix`); see the
[conventions](docs/conventions.md#writes-no-one-is-there-to-approve).
No tool of this package declares `bounds` yet.

## Adding a tool

1. Write the spec in `src/core/<domain>/<verb>.ts` with `defineTool`: an ID
   `<prefix>_<domain>_<verb>`, a title and description, the Zod argument and
   output schemas, its toolset and write class, and `execute(args, context)`.
   A write tool also gives `targets(args, context)`: what the call writes to,
   as a permission rule should name it. A tool whose settings can put some
   calls out of reach whatever the person answers gives
   `gate(args, context)`, which throws for such a call; it is refused before
   anyone is asked, and before `execute`.
2. Test it beside the spec (`<verb>.test.ts`), calling it through `invoke` as
   the entry points do. A tool that runs a program is tested against a fake of
   that program on `PATH`; no test reaches a real service.
3. List it in `src/tools.ts`. A new toolset goes into `toolsets` in
   `src/project.ts` (and `defaultToolsets` when it is on by default), a
   setting of the package's own into `options` (and `OPTIONS` in `project.py`
   with `config_schema` in `plugin.yaml`), and a variable the tool reads
   besides the settings into `toolVariables`.
4. Add or update the toolset's skill, `skills/<prefix>-<toolset>/SKILL.md`,
   whose frontmatter names the toolset under `metadata`.
5. Run `pnpm run build && pnpm run manifests` to list the tool in
   `plugin.yaml` and its variables in Codex's manifest, then describe it under
   "Tools and skills".

[`docs/conventions.md`](docs/conventions.md) has the rules each step follows.

## Layout

- `src/project.ts` — the package's name, tool ID prefix, setting prefix,
  toolsets, tool options and the other variables its tools read.
- `src/core/` — the tool contract and the tools, free of any harness and of
  the project's names.
- `src/tools.ts` — the list of every tool, which each entry point registers.
- `src/words.ts` — the translations of the tools' words, per language, which
  the native plugins use in their approval prompts.
- `src/mcp/` — the MCP server, built to `dist/mcp.js` and run by
  `git-tools`.
- `src/opencode/` — the OpenCode plugin, built to `dist/opencode.js`.
- `src/cli/` — the command line the Hermes plugin calls, built to `dist/cli.js`
  and run by `git-tools-cli`.
- `src/hermes/`, `plugin.yaml` and `__init__.py` — the Hermes plugin.
- `skills/` — one skill per toolset, `skills/<name>/SKILL.md`, which every
  harness that takes skills loads from the package or plugin root; the native
  plugins load only those of the toolsets that are on.
- `.claude-plugin/`, `.codex-plugin/`, `.agents/plugins/`, `.mcp.json`,
  `.antigravity-plugin/` and `mcp_config.json` — the plugin manifests of the
  other harnesses. Codex reads `.codex-plugin/plugin.json`; a root
  `plugin.json` would make it load the plugin as an Agent Plugin, whose tool
  budget hides tools past a fixed size. The root `.mcp.json` is the
  configuration Grok Build reads (with `${CLAUDE_PLUGIN_ROOT}`, the variable
  both Grok Build and Claude Code expand); when working on this repository in
  Claude Code, decline the project MCP server it offers from that file.
- `opencode.jsonc` — OpenCode's configuration for working on this repository,
  not part of the package: it references the starter it was made from and
  github-tools, so an agent can read them beside this code.

How a release is made is in [`RELEASING.md`](RELEASING.md).

## Documentation

| Document                           | What it covers                                                                |
| ---------------------------------- | ----------------------------------------------------------------------------- |
| [Install](docs/install.md)         | every harness's install steps and what to know after installing               |
| [Settings](docs/settings.md)       | the settings, their flags and variables, and where each harness reads them    |
| [Permissions](docs/permissions.md) | which calls each harness asks about, and grants for writes no one can approve |
| [Conventions](docs/conventions.md) | how the tools are named and how they behave                                   |
| [Releasing](RELEASING.md)          | how a release is made                                                         |
| [Contributing](CONTRIBUTING.md)    | how to propose a change and get it merged                                     |

## License

[AGPL-3.0 with Commons Clause](LICENSE)
