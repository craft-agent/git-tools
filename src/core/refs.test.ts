import { afterEach, describe, expect, test } from "bun:test"
import { tempRepo, type TempRepo } from "../testing/git-repo"
import { findCommit, isBranchName, isFullCommitId } from "./refs"

const SHA1 = "0123456789abcdef".repeat(3).slice(0, 40)
const SHA256 = "0123456789abcdef".repeat(4)

const repos: TempRepo[] = []

afterEach(() => {
  for (const repo of repos.splice(0)) repo.cleanup()
})

async function fixture(options?: Parameters<typeof tempRepo>[0]) {
  const repo = await tempRepo(options)
  repos.push(repo)
  return repo
}

describe("isFullCommitId", () => {
  test("accepts 40 and 64 lowercase hex digits", () => {
    expect(isFullCommitId(SHA1)).toBe(true)
    expect(isFullCommitId(SHA256)).toBe(true)
  })

  test("refuses any other length", () => {
    for (const length of [39, 41, 63]) expect(isFullCommitId("a".repeat(length))).toBe(false)
  })

  test("refuses a character that is not hex", () => {
    expect(isFullCommitId(`${SHA1.slice(1)}g`)).toBe(false)
  })

  test("refuses a trailing newline", () => {
    expect(isFullCommitId(`${SHA1}\n`)).toBe(false)
    expect(isFullCommitId(`${SHA256}\n`)).toBe(false)
  })

  test("refuses uppercase by default", () => {
    expect(isFullCommitId(SHA1.toUpperCase())).toBe(false)
    expect(isFullCommitId(SHA256.toUpperCase())).toBe(false)
  })

  test("accepts uppercase with anyCase", () => {
    expect(isFullCommitId(SHA1.toUpperCase(), { anyCase: true })).toBe(true)
    expect(isFullCommitId(SHA256.toUpperCase(), { anyCase: true })).toBe(true)
  })
})

describe("isBranchName", () => {
  test("accepts a plain name and one with a slash, whether or not the branch exists", async () => {
    const repo = await fixture()
    expect(await isBranchName(repo.dir, "main")).toBe(true)
    expect(await isBranchName(repo.dir, "task/short-name")).toBe(true)
  })

  test("refuses a name git does not accept", async () => {
    const repo = await fixture()
    for (const name of ["a..b", "a b", "HEAD"]) expect(await isBranchName(repo.dir, name)).toBe(false)
  })

  test("refuses a shorthand git expands to another name", async () => {
    const repo = await fixture()
    await repo.git(["checkout", "-b", "topic"])
    expect(await isBranchName(repo.dir, "@{-1}")).toBe(false)
  })
})

describe("findCommit", () => {
  test("gives the full id for a full ref, a short id and HEAD", async () => {
    const repo = await fixture()
    const head = (await repo.git(["rev-parse", "HEAD"])).trim()
    for (const ref of ["refs/heads/main", head.slice(0, 7), "HEAD"]) {
      expect(await findCommit(repo.dir, ref)).toBe(head)
    }
  })

  test("gives the commit of an annotated tag, not the tag object", async () => {
    const repo = await fixture()
    await repo.git(["tag", "-a", "v1", "-m", "v1"])
    const commit = await findCommit(repo.dir, "v1")
    expect(commit).toBe((await repo.git(["rev-parse", "HEAD"])).trim())
    expect((await repo.git(["rev-parse", "v1"])).trim()).not.toBe(commit!)
  })

  test("is null for what names no commit", async () => {
    const repo = await fixture()
    for (const ref of ["refs/heads/missing", "HEAD^{tree}", "--all"]) {
      expect(await findCommit(repo.dir, ref)).toBe(null)
    }
  })

  test("is null for HEAD in a repository without a commit", async () => {
    const repo = await fixture({ initialCommit: false })
    expect(await findCommit(repo.dir, "HEAD")).toBe(null)
  })
})
