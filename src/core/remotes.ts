import { git, gitResult } from "./git"
import { REMOTE_REFS_PREFIX } from "./refs"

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
