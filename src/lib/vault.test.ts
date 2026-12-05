import { describe, expect, it } from "vitest"

import {
  createRecoveryKey,
  isSealedBy,
  matchesPassphrase,
  openVault,
  readSealed,
  rekeyVault,
  seal,
  unseal,
} from "@/lib/vault"

const COMPOSED = "caf\u00e9 mornings"
const DECOMPOSED = "cafe\u0301 mornings"
const TEXT = "علی · +98 912 345 6789"

describe("vault", () => {
  it("opens with the passphrase or the recovery key, and nothing else", async () => {
    const recoveryKey = createRecoveryKey()
    const vault = await rekeyVault(null, { passphrase: COMPOSED, recoveryKey })
    const first = readSealed(await seal(vault, TEXT))!
    const second = readSealed(await seal(vault, TEXT))!

    expect(recoveryKey).toMatch(/^([0-9A-HJKMNP-TV-Z]{4}-){5}[0-9A-HJKMNP-TV-Z]{4}$/)
    expect(first.iv).not.toBe(second.iv)
    expect(JSON.stringify(first)).not.toContain("912")

    expect(await unseal((await openVault(first, "passphrase", DECOMPOSED))!, first)).toBe(TEXT)
    const typedLoosely = ` ${recoveryKey.toLowerCase().replaceAll("-", " ")} `
    expect(await unseal((await openVault(first, "recoveryKey", typedLoosely))!, first)).toBe(TEXT)
    expect(await openVault(first, "passphrase", "cafe mornings")).toBeNull()
    expect(await openVault(first, "recoveryKey", COMPOSED)).toBeNull()
  })

  it("changes one secret without touching the other or the data", async () => {
    const recoveryKey = createRecoveryKey()
    const vault = await rekeyVault(null, { passphrase: COMPOSED, recoveryKey })
    const sealed = readSealed(await seal(vault, TEXT))!
    const changed = await rekeyVault(vault, { passphrase: "new passphrase" })
    const resealed = readSealed(await seal(changed, TEXT))!

    expect(isSealedBy(sealed, changed)).toBe(false)
    expect(await unseal(changed, sealed)).toBe(TEXT)
    expect(await matchesPassphrase(changed, "new passphrase")).toBe(true)
    expect(await matchesPassphrase(changed, COMPOSED)).toBe(false)
    expect(await openVault(resealed, "recoveryKey", recoveryKey)).not.toBeNull()
  })

  it("refuses tampered or foreign data", async () => {
    const vault = await rekeyVault(null, { passphrase: COMPOSED, recoveryKey: createRecoveryKey() })
    const sealed = readSealed(await seal(vault, "secret"))!
    const flipped = {
      ...sealed,
      data: `${sealed.data[0] === "A" ? "B" : "A"}${sealed.data.slice(1)}`,
    }

    expect(await unseal(vault, flipped)).toBeNull()
    expect(readSealed('{"nodes":[]}')).toBeNull()
    expect(readSealed("{not json")).toBeNull()
  })
})
