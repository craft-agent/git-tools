import { afterEach, describe, expect, test } from "bun:test"
import { tempRepo, type TempRepo } from "../testing/git-repo"
import { commitLines } from "./history"

const repos: TempRepo[] = []

afterEach(() => {
  for (const repo of repos.splice(0)) repo.cleanup()
})

/** A repository with two commits, `one` and `two`, on top of the initial one. */
async function twoCommits() {
  const repo = await tempRepo()
  repos.push(repo)
  const base = (await repo.git(["rev-parse", "HEAD"])).trim()
  const one = await repo.commit("one", { "one.txt": "1\n" })
  const two = await repo.commit("two", { "two.txt": "2\n" })
  return { repo, base, one, two }
}

describe("commitLines", () => {
  test("gives the range's commits oldest first, with full ids and subjects", async () => {
    const { repo, base, one, two } = await twoCommits()
    expect(await commitLines(repo.dir, [`${base}..${two}`])).toEqual([
      { sha: one, subject: "one" },
      { sha: two, subject: "two" },
    ])
  })

  test("takes several revision arguments", async () => {
    const { repo, base, one, two } = await twoCommits()
    expect(await commitLines(repo.dir, [two, "--not", base])).toEqual([
      { sha: one, subject: "one" },
      { sha: two, subject: "two" },
    ])
  })

  test("is empty for an empty range", async () => {
    const { repo, two } = await twoCommits()
    expect(await commitLines(repo.dir, [`${two}..${two}`])).toEqual([])
  })
})
