import { afterEach, describe, expect, test } from "bun:test"
import { tempRepo, type TempRepo } from "../testing/git-repo"
import { recordedDefault, remoteNames } from "./remotes"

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

describe("recordedDefault", () => {
  test("gives the recorded branch with its remote", async () => {
    const repo = await fixture()
    await repo.git(["symbolic-ref", "refs/remotes/origin/HEAD", "refs/remotes/origin/main"])
    expect(await recordedDefault(repo.dir, "origin")).toBe("origin/main")
  })

  test("reads the remote it is given, not origin", async () => {
    const repo = await fixture()
    await repo.git(["symbolic-ref", "refs/remotes/origin/HEAD", "refs/remotes/origin/main"])
    await repo.git(["remote", "add", "mirror", repo.remote!])
    await repo.git(["update-ref", "refs/remotes/mirror/trunk", "HEAD"])
    await repo.git(["symbolic-ref", "refs/remotes/mirror/HEAD", "refs/remotes/mirror/trunk"])
    expect(await recordedDefault(repo.dir, "mirror")).toBe("mirror/trunk")
  })

  test("is null when none is recorded", async () => {
    const repo = await fixture()
    expect(await recordedDefault(repo.dir, "origin")).toBe(null)
  })
})
