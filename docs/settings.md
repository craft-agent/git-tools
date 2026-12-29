# Settings

Every entry point takes the same settings. A flag wins over its environment
variable, and an option or setting wins over the variable too.

| Setting                | Flag                     | Variable                         | Meaning                                                                                                                 |
| ---------------------- | ------------------------ | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `toolsets`             | `--toolsets`             | `GIT_TOOLS_TOOLSETS`             | the toolsets that are on, or `all`; default those `src/project.ts` names                                                |
| `read_only`            | `--read-only`            | `GIT_TOOLS_READ_ONLY`            | registers no tool that writes; wins over every other setting                                                            |
| `unattended`           | `--unattended`           | `GIT_TOOLS_UNATTENDED`           | no person can answer: a write runs only under a grant that covers it; off by default                                    |
| `grants_dir`           | `--grants-dir`           | `GIT_TOOLS_GRANTS_DIR`           | where grants and their use are kept; default `$XDG_STATE_HOME/git-tools/grants`, else `~/.local/state/git-tools/grants` |
| `tools`                | `--tools`                | `GIT_TOOLS_TOOLS`                | single tools to add by ID, whatever their toolset                                                                       |
| `exclude_tools`        | `--exclude-tools`        | `GIT_TOOLS_EXCLUDE_TOOLS`        | single tools to remove by ID; wins over `tools` and `toolsets`                                                          |
| `confirm`              | `--confirm`              | `GIT_TOOLS_CONFIRM`              | MCP server only: `harness` (default) or `elicitation`, as the conventions say                                           |
| `language`             | `--language`             | `GIT_TOOLS_LANGUAGE`             | native plugins only: the approval prompt's language, such as `ja`                                                       |
| `emoji`                | —                        | —                                | Hermes only: the emoji shown beside each toolset, by toolset name (`""` for none)                                       |
| `require_plugins`      | —                        | —                                | Hermes only: the plugins that must be loaded; while one is not, every write is refused before it is approved            |
| `published_text_rules` | `--published-text-rules` | `GIT_TOOLS_PUBLISHED_TEXT_RULES` | the path of a JSON file of published-text rules (see the push toolset); unset, nothing is checked                       |
| `worktree_root`        | `--worktree-root`        | `GIT_TOOLS_WORKTREE_ROOT`        | the path where task worktrees go; unset, `~/worktrees`                                                                  |

`GIT_TOOLS_GRANT_KEY` is a variable only, never a flag or a plugin
option. Use at least 32 characters, for example from `openssl rand -hex 32`,
stored where the host keeps secrets. Without it no write runs while
unattended and no grant can be created. Codex forwards it alongside the
settings' variables, as described below.

A flag that is on or off, such as `--read-only`, means `true` alone;
`--read-only=false` turns off what the variable turns on. After the `=` it
takes `true`, `false`, `1` or `0`, as the variable does.

Lists are comma-separated in a flag or a variable. A package's own settings,
listed in `options` in `src/project.ts`, take a row each here and are read the
same way. A `path` is trimmed; `~` and `~/…` (also with the platform separator)
stand for the home directory (`HOME` when it is absolute, else the account's).
It must then be absolute and reaches the tool normalized, without a filesystem
check. Blank paths count as unset. Refused values are `invalid_argument`, naming
the flag, variable or option and what it must be. Hermes passes paths to the
command line, which checks them. The layout is
`<root>/<repository>/<branch>`, with each `/` of the branch written `-`; the
repository is the last part of `origin`'s URL without `.git`, else the folder
name of the main checkout. Where each harness reads them:

- **OpenCode** takes the plugin `options` shown under
  [OpenCode](install.md#opencode), with lists as arrays and `read_only` as a
  boolean, and falls back to the variables. V2 runs plugins in its background
  service, which keeps the environment it started with: a variable set where
  `opencode run` starts has no effect until the service is restarted in that
  environment (`opencode service restart`). V1 runs plugins in its own process.
- **Hermes** takes `plugins.entries.git-tools.settings` in
  `config.yaml`:

  ```yaml
  plugins:
    entries:
      git-tools:
        settings:
          read_only: false
          exclude_tools: []
          published_text_rules: /home/me/.config/git-tools/published-text.json
          worktree_root: ~/worktrees
  ```

  A setting given there wins over its variable, also when it is `false`, an
  empty list or a blank text (except a blank `language`, which counts as left
  out). Leave a setting out to let its variable apply.

  Without a `language` setting, the approval card follows Hermes's own
  `display.language` (or `HERMES_LANGUAGE`), the language of its approval
  buttons, and else stays in English. The plugin passes its own environment
  to the command line it runs, so the variables work too. A running gateway keeps the environment it started with;
  restart it (`hermes gateway restart`) after changing one.

  Under a gateway that serves several profiles (`gateway.multiplex_profiles`),
  the command line gets the secrets of the profile whose turn calls it, over
  the gateway's own environment. Keep the grant key and the tools' credentials
  in each profile's `.env` or secret source: one set only in the gateway's
  environment reaches no profile but the one the gateway was started for.
  Profiles with different grant keys need a `grants_dir` each, since a grant
  signed with another key counts as tampered with and stops every unattended
  write. Any other variable of the gateway, such as
  `GIT_TOOLS_READ_ONLY`, holds for every profile that does not set it
  itself.

  This describes plugins that run inside the gateway, Hermes's default. With
  `plugins.isolation: host`, Hermes builds the environment of each profile's
  plugins itself: a secret set only in the gateway's environment can then
  reach every profile, and a setting from the `.env` of the profile the
  gateway was started for reaches no other.

- **Claude Code, Grok Build and Antigravity** start the plugin's server without
  flags and pass it the client's environment, so set the variables in the
  environment the harness runs in.
- **Codex** passes a plugin's MCP server only a few basic variables (such as
  `PATH` and `HOME`) and those the plugin's manifest names, which are the
  variables above: set them in the environment Codex runs in. A variable the
  tools read besides the settings belongs in `toolVariables` in
  `src/project.ts`; `pnpm run manifests` adds it to the manifest after the
  settings' variables. To pass flags, or to give the server a variable the
  package does not name, add the server under `[mcp_servers]` in Codex's
  `config.toml` instead of using the plugin: flags go in `args`, `env_vars`
  names the variables to forward from Codex's environment, and `env` sets
  fixed values.

  ```toml
  [mcp_servers.git-tools]
  command = "npx"
  args = ["-y", "@craftsamo/git-tools@<version>", "--read-only"]
  env_vars = ["GIT_TOOLS_TOOLSETS"]
  ```

## Skills and toolsets

A skill names its toolset under `metadata` in its frontmatter
(`metadata: { toolset: commit }`, written as a block). OpenCode V2 and Hermes
register it only when the settings register at least one of that toolset's
tools, so a profile with the toolset off, or with all its tools removed, does
not see it; a skill without a toolset is always registered. Claude Code,
Codex, Grok Build and Antigravity install the skill folder whole and pass the
settings only to the MCP server, so they list every skill whatever the
settings select. OpenCode V1 registers no skills, and its copied skills are
all listed too.
