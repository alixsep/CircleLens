import { z } from "zod"

export const PASSPHRASE_MIN_LENGTH = 8
const KEY_DERIVATION = {
  name: "argon2id",
  iterations: 3,
  memorySize: 65536,
  parallelism: 1,
} as const
const SALT_BYTES = 16
const IV_BYTES = 12
const RECOVERY_KEY = { alphabet: "0123456789ABCDEFGHJKMNPQRSTVWXYZ", length: 24, group: 4 }
const DATA_KEY = { name: "AES-GCM", length: 256 } as const
const DATA_KEY_USAGES: KeyUsage[] = ["encrypt", "decrypt"]

const base64 = z.base64()
const LockSchema = z.object({
  kdf: z.object({
    name: z.literal(KEY_DERIVATION.name),
    salt: base64,
    iterations: z.number().int().min(1).max(16),
    memorySize: z.number().int().min(8192).max(1048576),
    parallelism: z.number().int().min(1).max(16),
  }),
  iv: base64,
  key: base64,
})

const SealedSchema = z.object({
  vault: z.literal(1),
  id: z.string().min(1).max(64),
  locks: z.object({ passphrase: LockSchema, recoveryKey: LockSchema }),
  iv: base64,
  data: base64,
})

type Lock = z.infer<typeof LockSchema>
export type Sealed = z.infer<typeof SealedSchema>
type Locks = Sealed["locks"]
export type Secrets = Record<keyof Locks, string>
export type Vault = { id: string; key: CryptoKey; locks: Locks }

const NORMALIZE: Record<keyof Secrets, (secret: string) => string> = {
  passphrase: (passphrase) => passphrase.normalize("NFC"),
  recoveryKey: (recoveryKey) =>
    recoveryKey
      .toUpperCase()
      .replace(/O/g, "0")
      .replace(/[IL]/g, "1")
      .replace(/[^0-9A-Z]/g, ""),
}

const randomBytes = (length: number) => crypto.getRandomValues(new Uint8Array(length))

function toBase64(bytes: Uint8Array) {
  let binary = ""
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function fromBase64(text: string) {
  return Uint8Array.from(atob(text), (char) => char.charCodeAt(0))
}

async function deriveKey(secret: string, kdf: Lock["kdf"]) {
  const { argon2id } = await import("hash-wasm")
  const bytes = await argon2id({
    password: secret,
    salt: fromBase64(kdf.salt),
    iterations: kdf.iterations,
    memorySize: kdf.memorySize,
    parallelism: kdf.parallelism,
    hashLength: 32,
    outputType: "binary",
  })

  return crypto.subtle.importKey("raw", new Uint8Array(bytes), "AES-GCM", false, [
    "wrapKey",
    "unwrapKey",
  ])
}

async function createLock(key: CryptoKey, secret: string): Promise<Lock> {
  const kdf = { ...KEY_DERIVATION, salt: toBase64(randomBytes(SALT_BYTES)) }
  const iv = randomBytes(IV_BYTES)
  const wrapped = await crypto.subtle.wrapKey("raw", key, await deriveKey(secret, kdf), {
    name: "AES-GCM",
    iv,
  })

  return { kdf, iv: toBase64(iv), key: toBase64(new Uint8Array(wrapped)) }
}

async function openLock(lock: Lock, secret: string) {
  try {
    return await crypto.subtle.unwrapKey(
      "raw",
      fromBase64(lock.key),
      await deriveKey(secret, lock.kdf),
      { name: "AES-GCM", iv: fromBase64(lock.iv) },
      DATA_KEY,
      true,
      DATA_KEY_USAGES,
    )
  } catch {
    return null
  }
}

export type NewPassphraseError = "tooShort" | "mismatch"

export function checkNewPassphrase(
  passphrase: string,
  confirmation: string,
): NewPassphraseError | null {
  if ([...passphrase].length < PASSPHRASE_MIN_LENGTH) return "tooShort"
  if (confirmation !== passphrase) return "mismatch"

  return null
}

export function createRecoveryKey() {
  const { alphabet, length, group } = RECOVERY_KEY
  const characters = [...randomBytes(length)].map((byte) => alphabet[byte % alphabet.length])

  return characters.join("").replace(new RegExp(`(.{${group}})(?!$)`, "g"), "$1-")
}

export function readSealed(text: string | null) {
  try {
    return text ? (SealedSchema.safeParse(JSON.parse(text)).data ?? null) : null
  } catch {
    return null
  }
}

export function isSealedBy(sealed: Sealed, vault: Vault | null) {
  return sealed.id === vault?.id
}

/** Each change gets a new id, so other tabs notice and stop saving under the old secrets. */
export async function rekeyVault(vault: Vault | null, secrets: Partial<Secrets>): Promise<Vault> {
  const key = vault?.key ?? (await crypto.subtle.generateKey(DATA_KEY, true, DATA_KEY_USAGES))
  const locks: Partial<Locks> = { ...vault?.locks }

  for (const [name, secret] of Object.entries(secrets) as [keyof Secrets, string][]) {
    locks[name] = await createLock(key, NORMALIZE[name](secret))
  }
  const { passphrase, recoveryKey } = locks
  if (!passphrase || !recoveryKey) throw new Error("A vault needs a passphrase and a recovery key")

  return { id: toBase64(randomBytes(SALT_BYTES)), key, locks: { passphrase, recoveryKey } }
}

export async function openVault(sealed: Sealed, name: keyof Secrets, secret: string) {
  const key = await openLock(sealed.locks[name], NORMALIZE[name](secret))
  return key && { id: sealed.id, key, locks: sealed.locks }
}

export async function matchesPassphrase(vault: Vault, passphrase: string) {
  return (await openLock(vault.locks.passphrase, NORMALIZE.passphrase(passphrase))) !== null
}

export async function seal({ id, key, locks }: Vault, text: string) {
  const iv = randomBytes(IV_BYTES)
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(text),
  )
  const sealed: Sealed = {
    vault: 1,
    id,
    locks,
    iv: toBase64(iv),
    data: toBase64(new Uint8Array(data)),
  }

  return JSON.stringify(sealed)
}

export async function unseal({ key }: Vault, { iv, data }: Sealed) {
  try {
    const text = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromBase64(iv) },
      key,
      fromBase64(data),
    )
    return new TextDecoder().decode(text)
  } catch {
    return null
  }
}
