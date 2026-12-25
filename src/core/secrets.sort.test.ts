import { describe, expect, test } from "bun:test"
import { sortFindings } from "./secrets"

const findings = ["b", "a", "b", "c"].map((fingerprint) => ({ fingerprint }))

describe("sortFindings", () => {
  test("gives the accepted fingerprints deduped, in the findings' order", () => {
    expect(sortFindings(findings, ["a", "b"]).accepted).toEqual(["b", "a"])
  })

  test("leaves every other finding in rejected", () => {
    expect(sortFindings(findings, ["b"]).rejected).toEqual([{ fingerprint: "a" }, { fingerprint: "c" }])
  })

  test("accepts nothing when no fingerprints are given", () => {
    expect(sortFindings(findings, undefined)).toEqual({ rejected: findings, accepted: [] })
  })
})
