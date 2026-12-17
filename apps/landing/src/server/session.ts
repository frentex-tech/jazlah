import { randomBytes, createCipheriv, createDecipheriv } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import Redis from "ioredis";
import type { components } from "@jazlah/api-client";
import { config } from "./config";

type Tokens = components["schemas"]["AuthTokensResponseDto"];
export type Session = { csrf: string; tokens?: Tokens };
let connection: Redis | undefined;
export function db() {
  return (connection ??= new Redis(config().redis, {
    maxRetriesPerRequest: 1,
    autoResendUnfulfilledCommands: false,
    commandTimeout: 3000,
  }).on("error", () => {
    /* Surface failures through the route without logging connection details. */
  }));
}
export const nonce = () => randomBytes(32).toString("base64url");
const key = (id: string) => "jazla:web:sid:" + id;

function seal(id: string, data: Session) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", config().key, iv);
  cipher.setAAD(Buffer.from(id));
  const bytes = Buffer.concat([
    cipher.update(JSON.stringify(data)),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), bytes]).toString("base64");
}
function open(id: string, value: string): Session {
  const bytes = Buffer.from(value, "base64");
  const cipher = createDecipheriv(
    "aes-256-gcm",
    config().key,
    bytes.subarray(0, 12),
  );
  cipher.setAAD(Buffer.from(id));
  cipher.setAuthTag(bytes.subarray(12, 28));
  return JSON.parse(
    Buffer.concat([
      cipher.update(bytes.subarray(28)),
      cipher.final(),
    ]).toString(),
  );
}
export function valid(t: Tokens) {
  return (
    !!t &&
    typeof t.accessToken === "string" &&
    !!t.accessToken &&
    typeof t.refreshToken === "string" &&
    !!t.refreshToken &&
    Number.isSafeInteger(t.refreshTokenExpiresInSeconds) &&
    t.refreshTokenExpiresInSeconds > 0
  );
}
export async function create(tokens?: Tokens) {
  const id = nonce(),
    csrf = nonce(),
    ttl = tokens?.refreshTokenExpiresInSeconds ?? 900;
  await db().set(key(id), seal(id, { csrf, tokens }), "EX", ttl);
  return { id, csrf, ttl };
}
export async function read(id: string) {
  if (!/^[\w-]{43}$/.test(id)) return null;
  for (let i = 0; i < 120; i++) {
    const raw = await db().get(key(id));
    if (!raw) return null;
    if (!raw.startsWith(":")) {
      try {
        return { id, raw, ...open(id, raw) };
      } catch {
        await replace(id, raw);
        return null;
      }
    }
    await delay(75);
  }
  throw Error("Session busy");
}
type Snapshot = NonNullable<Awaited<ReturnType<typeof read>>>;
// Replace the ciphertext itself with an expiring lock BEFORE sending the
// single-use token. Even a process crash cannot release the old token.
async function replace(id: string, expected: string, next = "", ttl = 0) {
  return db().eval(
    `if redis.call('get',KEYS[1]) ~= ARGV[1] then return 0 end
 if ARGV[2] == '' then return redis.call('del',KEYS[1]) end
 redis.call('set',KEYS[1],ARGV[2],'EX',ARGV[3]); return 1`,
    1,
    key(id),
    expected,
    next,
    ttl,
  );
}
export async function consume(session: Snapshot) {
  let current: Snapshot | null = session;
  while (current) {
    if (await replace(current.id, current.raw)) return current;
    current = await read(current.id);
  }
  return null;
}
export async function rotate(
  session: Snapshot,
  refresh: (token: string) => Promise<Tokens>,
) {
  const { id, raw, csrf, tokens } = session;
  if (!tokens) return null;
  const lock = ":" + nonce();
  if (!(await replace(id, raw, lock, 15))) return read(id);
  try {
    const updated = await refresh(tokens.refreshToken);
    if (!valid(updated) || updated.refreshToken === tokens.refreshToken)
      throw Error("Invalid rotation");
    const value = seal(id, { csrf, tokens: updated });
    if (!(await replace(id, lock, value, updated.refreshTokenExpiresInSeconds)))
      return null;
    return { id, raw: value, csrf, tokens: updated };
  } catch (error) {
    await replace(id, lock);
    throw error;
  }
}
