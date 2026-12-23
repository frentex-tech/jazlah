export function config() {
  const {
    SESSION_ENCRYPTION_KEY: key,
    REDIS_URL: redis,
    SITE_ORIGIN: site,
    API_ORIGIN: api,
    API_TIMEOUT_MS: timeoutRaw,
  } = process.env;
  if (!key || !/^[a-f0-9]{64}$/i.test(key))
    throw Error("SESSION_ENCRYPTION_KEY must encode 32 bytes in hex");
  if (!redis || !/^rediss?:$/.test(new URL(redis).protocol))
    throw Error("Invalid REDIS_URL");
  for (const origin of [site, api]) {
    if (
      !origin ||
      !/^https?:\/\//.test(origin) ||
      new URL(origin).origin !== origin
    )
      throw Error("Invalid SITE_ORIGIN or API_ORIGIN");
  }
  let apiTimeoutMs = 6000;
  if (timeoutRaw !== undefined && timeoutRaw !== "") {
    if (!/^\d+$/.test(timeoutRaw)) throw Error("Invalid API_TIMEOUT_MS");
    const parsed = Number(timeoutRaw);
    if (!Number.isSafeInteger(parsed) || parsed < 100 || parsed > 120000)
      throw Error("Invalid API_TIMEOUT_MS");
    apiTimeoutMs = parsed;
  }
  return {
    key: Buffer.from(key, "hex"),
    redis,
    site: site!,
    api: api!,
    apiTimeoutMs,
  };
}
