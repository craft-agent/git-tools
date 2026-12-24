import { git } from "./git"

/** The names of the remotes this repository has. */
export async function remoteNames(root: string, signal?: AbortSignal): Promise<string[]> {
  const out = await git(["remote"], { cwd: root, signal })
  return out
    .split("\n")
    .map((name) => name.trim())
    .filter(Boolean)
}
