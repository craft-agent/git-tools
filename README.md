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
`commit` has a second one, `git-commit-craft`: how to cut a change into
commits, word them and trace where a change came from, by the repository's own
convention. There is one toolset per domain; `repo`, `commit` and `rebase` are on by
default, `worktree` and `push` are opt-in.

| Toolset    | Covers                                                                        |
| ---------- | ----------------------------------------------------------------------------- |
| `repo`     | local reads: status, history, where a change came from, conflicts             |
| `commit`   | staging, the checks before a commit, committing, amending and fixups          |
| `rebase`   | rebasing, stacked branches rebased together, and the rewrite rule             |
| `worktree` | creating, listing and removing worktrees                                      |
| `push`     | pushing one or more branches, against the remote commit each one expects      |
| `grants`   | delegating bounded writes for jobs where no person can answer; off by default |

[`docs/tools.md`](docs/tools.md) lists every tool with what it does and its
write class.

## Documentation

| Document                           | What it covers                                                                |
| ---------------------------------- | ----------------------------------------------------------------------------- |
| [Install](docs/install.md)         | every harness's install steps and what to know after installing               |
| [Tools](docs/tools.md)             | every tool, by toolset, with what it does and its write class                 |
| [Settings](docs/settings.md)       | the settings, their flags and variables, and where each harness reads them    |
| [Permissions](docs/permissions.md) | which calls each harness asks about, and grants for writes no one can approve |
| [Development](docs/development.md) | adding a tool, declaring its options, and the repository's layout             |
| [Conventions](docs/conventions.md) | how the tools are named and how they behave                                   |
| [Releasing](RELEASING.md)          | how a release is made                                                         |
| [Contributing](CONTRIBUTING.md)    | how to propose a change and get it merged                                     |

## License

[AGPL-3.0 with Commons Clause](LICENSE)
