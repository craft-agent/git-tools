import { afterEach, describe, expect, test } from "bun:test"
import { tempRepo, type TempRepo } from "../testing/git-repo"
import { remoteNames } from "./remotes"

const repos: TempRepo[] = []

afterEach(() => {
  for (const repo of repos.splice(0)) repo.cleanup()
})

async function fixture(options?: Parameters<typeof tempRepo>[0]) {
  const repo = await tempRepo(options)
  repos.push(repo)
  return repo
}

describe("remoteNames", () => {
  test("lists every remote", async () => {
    const repo = await fixture()
    await repo.git(["remote", "add", "mirror", repo.remote!])
    expect(await remoteNames(repo.dir)).toEqual(["mirror", "origin"])
  })

  test("is empty for a repository without a remote", async () => {
    const repo = await fixture({ remote: false })
    expect(await remoteNames(repo.dir)).toEqual([])
  })
})
