import { afterEach, describe, expect, test } from "bun:test"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { commitCreate } from "../core/commit/create"
import { rebaseStart } from "../core/rebase/start"
import { type TempRepo, tempRepo } from "../testing/git-repo"
import { layer } from "../testing/rebase-fixtures"
import { approvalOf, checkPin } from "./pin"

const repos: TempRepo[] = []

afterEach(() => {
  for (const repo of repos.splice(0)) repo.cleanup()
})

/** A repository on a pushed branch with a fixup to fold, so that a rebase has something to do. */
async function branchWithFixup() {
  const repo = await tempRepo()
  repos.push(repo)
  await layer(repo, "feat")
  await repo.commit("fixup! feat: 1", { "fix.txt": "fix\n" })
  return repo
}

describe("a rebase in a dirty tree", () => {
  test("is refused, and no one is asked", async () => {
    const repo = await branchWithFixup()
    repo.write("feat-1.txt", "changed\n")
    const approval = await approvalOf(rebaseStart, {}, { cwd: repo.dir })
    expect(approval.refused?.code).toBe("dirty_tree")
    expect(approval.resources).toBeUndefined()
  })

  test("is refused the same way when the tree changed after the prompt, not as stale", async () => {
    const repo = await branchWithFixup()
    const { pin } = await approvalOf(rebaseStart, {}, { cwd: repo.dir })
    expect(pin).toBeDefined()
    repo.write("feat-1.txt", "changed\n")
    await expect(checkPin(rebaseStart, {}, { cwd: repo.dir }, pin)).rejects.toMatchObject({ code: "dirty_tree" })
  })
})

test("a commit outside a repository is refused, and no one is asked", async () => {
  const directory = mkdtempSync(join(tmpdir(), "no-repository-"))
  try {
    const approval = await approvalOf(commitCreate, { message: "feat: add a" }, { cwd: directory })
    expect(approval.refused?.code).toBe("not_a_repository")
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})
