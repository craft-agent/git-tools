import { gitResult } from "./git"

/** The namespace git keeps the local branches in, without a trailing slash, as `for-each-ref` takes it. */
export const LOCAL_BRANCH_NAMESPACE = "refs/heads"

/** What the full ref of a local branch starts with. */
export const LOCAL_BRANCH_PREFIX = `${LOCAL_BRANCH_NAMESPACE}/`

/** What the full ref of a remote-tracking branch starts with. */
export const REMOTE_REFS_PREFIX = "refs/remotes/"

const FULL_COMMIT_ID_PATTERN = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/

/**
 * Whether `value` is a commit id written out in full: 40 hex digits, or 64 in a
 * repository that uses SHA-256. Only lowercase counts, as git prints ids,
 * unless `anyCase`.
 */
export function isFullCommitId(value: string, options: { anyCase?: boolean } = {}): boolean {
  return FULL_COMMIT_ID_PATTERN.test(options.anyCase ? value.toLowerCase() : value)
}

/**
 * Whether git accepts `name` as a branch name as it is written. A shorthand
 * such as `@{-1}`, which git expands to another name, does not count.
 */
export async function isBranchName(root: string, name: string, signal?: AbortSignal): Promise<boolean> {
  const checked = await gitResult(["check-ref-format", "--branch", name], { cwd: root, signal })
  return checked.code === 0 && checked.stdout.trim() === name
}

/**
 * The full id of the commit `ref` names (for an annotated tag, the commit it
 * points at), or null when it names none here.
 */
export async function findCommit(root: string, ref: string, signal?: AbortSignal): Promise<string | null> {
  const found = await gitResult(["rev-parse", "--verify", "--quiet", "--end-of-options", `${ref}^{commit}`], {
    cwd: root,
    signal,
  })
  return found.code === 0 ? found.stdout.trim() : null
}
