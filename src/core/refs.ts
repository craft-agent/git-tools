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
