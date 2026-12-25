import { isToolError, ToolError } from "./errors"
import { git, gitResult } from "./git"
import { LOCAL_BRANCH_PREFIX, REMOTE_REFS_PREFIX } from "./refs"

/** How long the read of the remote may take. */
const LS_REMOTE_TIMEOUT_MS = 30_000

/** The line `git ls-remote --symref` prints for the branch the remote's `HEAD` names. */
const HEAD_SYMREF_PATTERN = new RegExp(`^ref: ${LOCAL_BRANCH_PREFIX}(.+)\\tHEAD$`)

/** What the remote holds now. */
export type RemoteHeads = {
  /** The full commit id of each asked-for branch the remote has, by branch name. */
  heads: Map<string, string>
  /** The remote's default branch; null when neither the remote nor this repository's record of it says. */
  defaultBranch: string | null
}

/** The names of the remotes this repository has. */
export async function remoteNames(root: string, signal?: AbortSignal): Promise<string[]> {
  const out = await git(["remote"], { cwd: root, signal })
  return out
    .split("\n")
    .map((name) => name.trim())
    .filter(Boolean)
}

/**
 * The default branch this repository recorded for `remote`
 * (`refs/remotes/<remote>/HEAD`), as `<remote>/<branch>`; null when it recorded
 * none. Reads no remote.
 */
export async function recordedDefault(root: string, remote: string, signal?: AbortSignal): Promise<string | null> {
  const head = await gitResult(["symbolic-ref", "--quiet", "--short", `${REMOTE_REFS_PREFIX}${remote}/HEAD`], {
    cwd: root,
    signal,
  })
  return head.code === 0 ? head.stdout.trim() || null : null
}

/** The name alone of the branch `recordedDefault` gives (`main`, not `origin/main`), or null. */
async function recordedDefaultBranch(root: string, remote: string, signal?: AbortSignal): Promise<string | null> {
  const target = await recordedDefault(root, remote, signal)
  return target?.startsWith(`${remote}/`) ? target.slice(remote.length + 1) : null
}

/**
 * Reads the remote's `branches` and its default branch live, with one
 * `git ls-remote --symref`. A failure keeps the runner's code and names the
 * remote. The default branch falls back to the one this repository recorded
 * when the remote does not say.
 */
export async function readRemote(
  root: string,
  remote: string,
  branches: string[],
  signal?: AbortSignal,
): Promise<RemoteHeads> {
  let output: string
  try {
    output = await git(
      ["ls-remote", "--symref", remote, "HEAD", ...branches.map((name) => `${LOCAL_BRANCH_PREFIX}${name}`)],
      { cwd: root, signal, timeoutMs: LS_REMOTE_TIMEOUT_MS },
    )
  } catch (error) {
    if (!isToolError(error)) throw error
    throw new ToolError(error.code, `Could not read ${remote}: ${error.message}`, { cause: error })
  }

  const asked = new Set(branches)
  const heads = new Map<string, string>()
  let defaultBranch: string | null = null
  for (const line of output.split("\n")) {
    const symref = HEAD_SYMREF_PATTERN.exec(line)
    if (symref) {
      defaultBranch = symref[1]!
      continue
    }
    const [sha = "", ref = ""] = line.split("\t")
    const name = ref.startsWith(LOCAL_BRANCH_PREFIX) ? ref.slice(LOCAL_BRANCH_PREFIX.length) : undefined
    // A pattern also matches the tail of a longer ref name; only the exact branch counts.
    if (name !== undefined && asked.has(name)) heads.set(name, sha)
  }
  return { heads, defaultBranch: defaultBranch ?? (await recordedDefaultBranch(root, remote, signal)) }
}
