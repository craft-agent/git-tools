import { afterEach, describe, expect, test } from "bun:test"
import { chmodSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { signCommits, tempRepo, type TempRepo } from "../testing/git-repo"
import { fullSha, previewOf, shortOf } from "../testing/push-fixtures"
import { CONFLICT_FILE, conflictingStack, layer, startStoppedRebase } from "../testing/rebase-fixtures"
import { commitIn, layoutDirectory, REMOTE_REPOSITORY, worktreeContext } from "../testing/worktree-fixtures"
import { commitAmend } from "./commit/amend"
import { commitCreate } from "./commit/create"
import { commitVerify } from "./commit/verify"
import { rebaseRead } from "./rebase/read"
import { rebaseStart } from "./rebase/start"
import { repoRead } from "./repo/read"
import { shortSha } from "./rewrite"
import { invoke } from "./tool"
import { worktreeRemove } from "./worktree/remove"

const SUBJECTS = ["feat: 1", "feat: 2"]

const repos: TempRepo[] = []

afterEach(() => {
  for (const repo of repos.splice(0)) repo.cleanup()
})

/** A repository that signs its commits and has `log.showSignature` on, on `main`. */
async function signedRepo() {
  const repo = await tempRepo()
  repos.push(repo)
  await signCommits(repo)
  return repo
}

/** The branch `feat` with two signed commits, `SUBJECTS`, on top of `main`. */
async function signedBranch() {
  const repo = await signedRepo()
  await layer(repo, "feat", SUBJECTS.length)
  return repo
}

async function stage(repo: TempRepo, path: string, content: string) {
  repo.write(path, content)
  await repo.git(["add", path])
}

describe("reads of signed commits with log.showSignature on", () => {
  test("the fixture's commits make git print more than the format asks for", async () => {
    const repo = await signedBranch()
    // The caller's own -c comes after the runner's, so it wins here.
    const shown = await repo.git(["-c", "log.showSignature=true", "log", "-1", "--format=%s"])
    expect(shown.trimEnd().split("\n").length).toBeGreaterThan(1)
  })

  test("git_repo_read status lists the branch's commits once each", async () => {
    const repo = await signedBranch()
    const { status } = await invoke(repoRead, { method: "status" }, { cwd: repo.dir })
    expect(status!.base!.commits).toEqual([
      { sha: await fullSha(repo, "feat"), subject: "feat: 2" },
      { sha: await fullSha(repo, "feat~1"), subject: "feat: 1" },
    ])
  })

  test("git_repo_read conventions samples subjects only", async () => {
    const repo = await signedBranch()
    const { conventions } = await invoke(repoRead, { method: "conventions" }, { cwd: repo.dir })
    expect(conventions!.subjects).toEqual(["feat: 2", "feat: 1", "initial"])
  })

  test("git_repo_read origin returns the commit, by sha and by pickaxe", async () => {
    const repo = await signedRepo()
    const sha = await repo.commit("feat: needle\n\nWhy.", { "a.txt": "needle\n" })
    const commit = { sha, subject: "feat: needle", message: "feat: needle\n\nWhy." }

    const bySha = await invoke(repoRead, { method: "origin", sha }, { cwd: repo.dir })
    const byToken = await invoke(repoRead, { method: "origin", token: "needle" }, { cwd: repo.dir })

    expect(bySha.origin).toMatchObject({ commit })
    expect(byToken.origin).toMatchObject({ commit, pickaxe: { hits: 1, newest: sha, oldest: sha } })
  })

  test("git_repo_read conflicts and a stopped rebase name the commits", async () => {
    const repo = await signedRepo()
    const { before } = await conflictingStack(repo)
    const { paused } = await startStoppedRebase(repo)
    const { conflicts } = await invoke(repoRead, { method: "conflicts" }, { cwd: repo.dir })

    expect(paused!.stopped_on).toEqual({ sha: await shortOf(repo, before.l2!), subject: "l2: change the readme" })
    expect(conflicts).toMatchObject({
      sides: {
        ours: { sha: await fullSha(repo, "HEAD"), subject: "l1: 1" },
        theirs: { sha: before.l2, subject: "l2: change the readme" },
      },
      files: [{ path: CONFLICT_FILE }],
    })
  })

  test("git_rebase_read stack reads the layer's commits", async () => {
    const repo = await signedBranch()
    const { stack } = await invoke(rebaseRead, { method: "stack" }, { cwd: repo.dir })
    expect(stack!.layers).toMatchObject([{ count: 2, commits: SUBJECTS.map((subject) => ({ subject })) }])
  })

  test("git_push_read preview counts the commits", async () => {
    const repo = await signedBranch()
    const { branches } = await previewOf(repo)
    expect(branches[0]!.commits).toEqual({
      count: 2,
      items: [
        { sha: await shortOf(repo, "feat~1"), subject: "feat: 1" },
        { sha: await shortOf(repo, "feat"), subject: "feat: 2" },
      ],
    })
  })

  test("git_commit_create reports the message and the files that landed", async () => {
    const repo = await signedBranch()
    await stage(repo, "a.txt", "a\n")
    const result = await invoke(commitCreate, { message: "feat: add a\n\nWhy." }, { cwd: repo.dir })
    expect(result).toMatchObject({
      subject: "feat: add a",
      message_matches: true,
      files: [{ file: "a.txt", added: 1, removed: 0 }],
    })
  })

  test("git_commit_create names a fixup after its target, and git_rebase_start folds it", async () => {
    const repo = await signedBranch()
    await stage(repo, "feat-1.txt", "fixed\n")

    await invoke(commitCreate, { fixup: "HEAD~1" }, { cwd: repo.dir })
    expect(await repo.git(["cat-file", "commit", "HEAD"])).toEndWith("\n\nfixup! feat: 1\n")

    const result = await invoke(rebaseStart, { keep_base: true }, { cwd: repo.dir })
    expect(result).toMatchObject({ status: "done", folded: 1 })
    expect(await repo.git(["show", "feat~1:feat-1.txt"])).toBe("fixed\n")
    expect((await repo.git(["rev-list", "--count", "main..feat"])).trim()).toBe("2")
  })

  test("git_commit_amend keeps HEAD's message", async () => {
    const repo = await signedBranch()
    await stage(repo, "a.txt", "a\n")
    const result = await invoke(commitAmend, {}, { cwd: repo.dir })
    expect(result).toMatchObject({ subject: "feat: 2", message_matches: true })
    expect(await repo.git(["cat-file", "commit", "HEAD"])).toEndWith("\n\nfeat: 2\n")
  })

  test("git_commit_verify names the commits it checked", async () => {
    const repo = await signedBranch()
    const { results } = await invoke(commitVerify, { command: "true" }, { cwd: repo.dir })
    expect(results.map(({ subject }) => subject)).toEqual(SUBJECTS)
  })

  test("git_worktree_remove lists the commits the removal would lose", async () => {
    const repo = await signedRepo()
    const directory = layoutDirectory(repo, REMOTE_REPOSITORY, "detached")
    await repo.git(["worktree", "add", "--detach", directory])
    const tip = await commitIn(directory, "only here", { "x.txt": "x\n" })

    const removal = invoke(worktreeRemove, { directory }, worktreeContext(repo))

    await expect(removal).rejects.toMatchObject({
      code: "dirty_tree",
      details: { commits: [{ sha: shortSha(tip), subject: "only here" }], commits_total: 1 },
    })
  })

  test("a commit hook still sees the person's own setting", async () => {
    const repo = await signedBranch()
    const hook = ".git/hooks/pre-commit"
    repo.write(hook, "#!/bin/sh\ngit config log.showSignature > .git/seen\n")
    chmodSync(join(repo.dir, hook), 0o755)
    await stage(repo, "a.txt", "a\n")

    await invoke(commitCreate, { message: "feat: add a" }, { cwd: repo.dir })

    expect(readFileSync(join(repo.dir, ".git/seen"), "utf8")).toBe("true\n")
  })
})
