export function config() {
  const {
    SESSION_ENCRYPTION_KEY: key,
    REDIS_URL: redis,
    SITE_ORIGIN: site,
    API_ORIGIN: api,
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
  return { key: Buffer.from(key, "hex"), redis, site: site!, api: api! };
}
