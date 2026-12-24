/** The namespace git keeps the local branches in, without a trailing slash, as `for-each-ref` takes it. */
export const LOCAL_BRANCH_NAMESPACE = "refs/heads"

/** What the full ref of a local branch starts with. */
export const LOCAL_BRANCH_PREFIX = `${LOCAL_BRANCH_NAMESPACE}/`

/** What the full ref of a remote-tracking branch starts with. */
export const REMOTE_REFS_PREFIX = "refs/remotes/"
