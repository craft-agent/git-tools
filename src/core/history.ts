import { git } from "./git"

/** A commit with its subject. */
export type CommitLine = { sha: string; subject: string }

/** The subjects `git rebase --autosquash` folds into an earlier commit. */
export const AUTOSQUASH_PATTERN = /^(?:fixup|squash|amend)! /

/**
 * The commits `git log <revisions>` selects, parents before children, as full
 * ids with their subjects. `revisions` is one argument per item, built by the
 * caller from commit ids and refs.
 */
export async function commitLines(root: string, revisions: string[], signal?: AbortSignal): Promise<CommitLine[]> {
  const out = await git(["log", "--reverse", "--topo-order", "--format=%H%x00%s", ...revisions], { cwd: root, signal })
  return out
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [sha = "", subject = ""] = line.split("\0")
      return { sha, subject }
    })
}
