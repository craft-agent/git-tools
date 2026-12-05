# Install

| Harness        | Delivery                                       | Pinned by                      |
| -------------- | ---------------------------------------------- | ------------------------------ |
| OpenCode V2    | native plugin (npm package, with skills)       | the version in the package     |
| OpenCode V1    | native plugin (npm package, no skills)         | the version in the package     |
| Claude Code    | plugin: MCP server and skills                  | the release tag, as the ref    |
| Codex          | plugin: MCP server and skills                  | the release tag, as the ref    |
| Grok Build     | plugin: MCP server and skills                  | the release tag, as `@ref`     |
| Antigravity    | plugin: MCP server and skills                  | the release tag's tree URL     |
| Hermes Agent   | native plugin (Python, calls the command line) | the release commit, as the SHA |
| other MCP host | MCP server from npm                            | the version in the package     |

The tools need [Node.js](https://nodejs.org/) 24 or later and `git`. Where
`origin` is on GitHub, a few safety checks also read it, authenticated as you.

Install from a release, never from the default branch: a release is a tag whose
commit carries the built `dist/`, and the default branch does not. In the
commands below, `<version>` is a release's version (`1.2.3`) and `<sha>` is the
commit its tag names:

```sh
gh api repos/craft-agent/git-tools/commits/v<version> --jq .sha
```

## OpenCode

OpenCode V2 takes the package and its options in `opencode.json`:

```json
{
  "plugins": [{ "package": "@craftsamo/git-tools@<version>", "options": { "read_only": false } }],
  "permissions": [{ "action": "git_*", "resource": "*", "effect": "ask" }]
}
```

OpenCode V1 takes the package as a string, or as a pair with its options:

```json
{
  "plugin": [["@craftsamo/git-tools@<version>", { "read_only": false }]],
  "permission": { "git_*": "ask" }
}
```

OpenCode allows any action no rule names, so the plugin's request is granted
silently unless a rule says `ask`. Read tools never ask, so the `git_*` glob
is safe.

With the `worktree` toolset on and the profile not read-only, the V2 plugin
also registers a worktree strategy, so OpenCode's own new worktree and removal
follow the layout and the landed rule of the worktree tools: the name OpenCode
asks for becomes the branch, and a removal git refuses for changed files offers
OpenCode's force prompt where the harness supports it, while the tools
themselves never force. After `git_worktree_add` or `git_worktree_remove` the
plugin refreshes OpenCode's worktree list, so the change shows at once.
OpenCode's built-in worktree tools are left as they are; turn them off with
permission rules. V1 has no worktree strategies.

V1 registers no skills. Unpack the package and copy its `skills/*` folders into
`~/.config/opencode/skills/`:

```sh
npm pack @craftsamo/git-tools@<version>
tar -xzf craftsamo-git-tools-<version>.tgz
mkdir -p ~/.config/opencode/skills
cp -r package/skills/* ~/.config/opencode/skills/
rm -rf package craftsamo-git-tools-<version>.tgz
```

## Claude Code

```sh
claude plugin marketplace add craft-agent/plugins
claude plugin install git-tools@craft-agent
```

[craft-agent/plugins](https://github.com/craft-agent/plugins) lists every
craft-agent package at its latest release. To pin this package to a release
instead, add its own marketplace at the tag, and do not install it from both:

```sh
claude plugin marketplace add craft-agent/git-tools#v<version>
claude plugin install git-tools@git-tools
```

If you added this repository as the `craft-agent` marketplace before, remove
it first: `claude plugin marketplace remove craft-agent`.

## Codex

```sh
codex plugin marketplace add craft-agent/plugins
codex plugin add git-tools@craft-agent
```

[craft-agent/plugins](https://github.com/craft-agent/plugins) lists every
craft-agent package at its latest release. To pin this package to a release
instead, add its own marketplace at the tag, and do not install it from both:

```sh
codex plugin marketplace add craft-agent/git-tools --ref v<version>
codex plugin add git-tools@git-tools
```

If you added this repository as the `craft-agent` marketplace before, remove
it first: `codex plugin marketplace remove craft-agent`.

Codex turns `-` into `_` in server names, so it shows the tools as
`mcp__git_tools__git_*`. It starts the MCP server in the plugin's
install directory and passes no roots, so the server takes each call's directory
from what Codex sends with the call: its sandbox state, which the server asks
for, else the one workspace it names.

The plugin declares `default_tools_approval_mode = "writes"`: Codex asks before
every tool not marked read-only. A user's
`[plugins."<plugin>".mcp_servers.<server>]` setting can only tighten it. Setting
`auto` there yields `prompt` (reads asked too), since Codex treats `auto` and
`writes` as incomparable.

## Grok Build

```sh
grok plugin install craft-agent/git-tools@v<version> --trust
```

Grok starts the MCP server in the session's working directory.

## Antigravity

Install from the tree of the release tag, never from the default branch, which
has no built `dist/`; Antigravity clones the tag into
`~/.gemini/config/plugins/git-tools`.

```sh
agy plugin install https://github.com/craft-agent/git-tools/tree/v<version>
```

## Hermes Agent

Hermes installs a commit, not a tag, and the plugin installs disabled:

```sh
hermes plugins install craft-agent/git-tools --ref <sha>
hermes plugins enable git-tools
```

If a Hermes gateway is already running, restart it (`hermes gateway restart`) to
load the plugin.

The plugin runs the Node it found when Hermes started. If a version manager
removes that version while Hermes runs, a call looks for Node again; when it
finds none, restart Hermes from a shell where `node` runs.

When the package's writes depend on another Hermes plugin, such as a guard
that blocks writes no one is there to approve, name it in `require_plugins`.
Hermes keeps loading this plugin when that one fails to import or register,
and treats a manifest's `requires_plugins` as advisory. With the setting,
while a named plugin is not loaded, every write is refused before it is
approved, even under `--yolo`, `approvals.mode: off` or a remembered answer,
naming the plugin that is missing. Reads still run.

```yaml
plugins:
  entries:
    git-tools:
      settings:
        require_plugins: [write-guard]
```

## Any other MCP host

Add the server to the host's MCP configuration. Flags go in `args`:

```json
{
  "mcpServers": {
    "git-tools": {
      "command": "npx",
      "args": ["-y", "@craftsamo/git-tools@<version>", "--read-only"]
    }
  }
}
```
