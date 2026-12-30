import { afterEach, describe, expect, test } from "bun:test"
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { delimiter, join } from "node:path"
import type { ToolContext, ToolSpec } from "../core"
import { commitCreate } from "../core/commit/create"
import { pushSend } from "../core/push/send"
import { rebaseStart } from "../core/rebase/start"
import { worktreeRemove } from "../core/worktree/remove"
import { type TempRepo, tempRepo } from "../testing/git-repo"
import { remoteHead } from "../testing/push-fixtures"
import { layer } from "../testing/rebase-fixtures"
import { addTaskWorktree, worktreeContext } from "../testing/worktree-fixtures"
import { ALL_TOOLS } from "../tools"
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

/** Runs `run` with a `git` first on `PATH` that exits 1 for `subcommand` and hands every other call to the real git. */
async function withFailingGit<T>(subcommand: string, run: () => Promise<T>): Promise<T> {
  const originalPath = process.env.PATH!
  const realGit = originalPath
    .split(delimiter)
    .map((directory) => join(directory, "git"))
    .find((path) => existsSync(path))!
  const fake = mkdtempSync(join(tmpdir(), "failing-git-"))
  const script = `#!/bin/sh
for arg in "$@"; do
  [ "$arg" = "${subcommand}" ] && exit 1
done
exec "${realGit}" "$@"
`
  writeFileSync(join(fake, "git"), script, { mode: 0o755 })
  process.env.PATH = `${fake}${delimiter}${originalPath}`
  try {
    return await run()
  } finally {
    process.env.PATH = originalPath
    rmSync(fake, { recursive: true, force: true })
  }
}

type DescribedCase = {
  args: object
  ctx: ToolContext
  /** Whether the call's effect has not happened. */
  untouched(): Promise<boolean>
}

describe("a tool whose arguments do not say what is lost", () => {
  /** One call of each tool that needs its description, with the git subcommand only its describer runs last. */
  const CALLS: [string, ToolSpec, string, () => Promise<DescribedCase>][] = [
    [
      "a push",
      pushSend,
      "rev-list",
      async () => {
        const repo = await tempRepo()
        repos.push(repo)
        await repo.git(["switch", "-c", "feat"])
        const sha = await repo.commit("feat: 1", { "feat.txt": "1\n" })
        return {
          args: { remote: "origin", branches: [{ branch: "feat", sha, expect: null }] },
          ctx: { cwd: repo.dir },
          untouched: async () => (await remoteHead(repo, "feat")) === null,
        }
      },
    ],
    [
      "a worktree",
      worktreeRemove,
      "ls-files",
      async () => {
        const repo = await tempRepo()
        repos.push(repo)
        const directory = await addTaskWorktree(repo, "feat")
        return {
          args: { directory },
          ctx: worktreeContext(repo),
          untouched: async () => existsSync(directory),
        }
      },
    ],
  ]

  test("is one of these", () => {
    const needing = ALL_TOOLS.filter((spec) => spec.needsDescription).map(({ id }) => id)
    expect(CALLS.map(([, { id }]) => id).sort()).toEqual(needing.sort())
  })

  test.each(CALLS)("is refused while git fails, and no one is asked: %s", async (_what, spec, subcommand, setUp) => {
    const { args, ctx, untouched } = await setUp()
    const approval = await withFailingGit(subcommand, () => approvalOf(spec, args, ctx))
    expect(approval.refused?.code).toBe("git_error")
    expect(approval.resources).toBeUndefined()
    expect(await untouched()).toBe(true)

    const described = await approvalOf(spec, args, ctx)
    expect(described.description).toBeDefined()
    expect(described.pin).toBeDefined()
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
