import crypto from "node:crypto";

export const ADMIN_COOKIE_NAME = "portfolio_admin_session";
export const SESSION_TTL_SECONDS = 86400;

/** @param {NodeJS.ProcessEnv | Record<string, string | undefined>} [env] */
export function isAdminConfigured(env = process.env) {
  return Boolean(
    env.ADMIN_USERNAME &&
      env.ADMIN_USERNAME.trim().length > 0 &&
      env.ADMIN_PASSWORD &&
      env.ADMIN_PASSWORD.length > 0,
  );
}

/**
 * Constant-time string comparison via SHA-256 digests so lengths are never leaked.
 * @param {string} a
 * @param {string} b
 */
export function timingSafeEqualStrings(a, b) {
  const hashA = crypto.createHash("sha256").update(String(a)).digest();
  const hashB = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * @param {unknown} username
 * @param {unknown} password
 * @param {NodeJS.ProcessEnv | Record<string, string | undefined>} [env]
 */
export function verifyCredentials(username, password, env = process.env) {
  if (!isAdminConfigured(env)) return false;
  if (typeof username !== "string" || typeof password !== "string") return false;
  const expectedUser = /** @type {string} */ (env.ADMIN_USERNAME).trim();
  const expectedPass = /** @type {string} */ (env.ADMIN_PASSWORD);
  const userOk = timingSafeEqualStrings(username.trim(), expectedUser);
  const passOk = timingSafeEqualStrings(password, expectedPass);
  return userOk && passOk;
}

/** @param {NodeJS.ProcessEnv | Record<string, string | undefined>} [env] */
function getSigningKey(env = process.env) {
  const explicit = env.ADMIN_SESSION_SECRET?.trim();
  if (explicit) {
    return crypto.createHash("sha256").update(explicit).digest();
  }
  const fallbackMaterial = `${env.ADMIN_USERNAME ?? ""}:${env.ADMIN_PASSWORD ?? ""}:port-v2-session`;
  return crypto.createHash("sha256").update(fallbackMaterial).digest();
}

/**
 * @param {string} username
 * @param {number} [ttlSeconds]
 * @param {NodeJS.ProcessEnv | Record<string, string | undefined>} [env]
 * @param {number} [nowMs]
 */
export function signSessionToken(
  username,
  ttlSeconds = SESSION_TTL_SECONDS,
  env = process.env,
  nowMs = Date.now(),
) {
  const payload = {
    u: username.trim(),
    exp: nowMs + ttlSeconds * 1000,
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = crypto
    .createHmac("sha256", getSigningKey(env))
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

/**
 * @param {string | undefined | null} token
 * @param {NodeJS.ProcessEnv | Record<string, string | undefined>} [env]
 * @param {number} [nowMs]
 * @returns {{ u: string; exp: number } | null}
 */
export function verifySessionToken(
  token,
  env = process.env,
  nowMs = Date.now(),
) {
  if (!isAdminConfigured(env) || typeof token !== "string" || !token) {
    return null;
  }
  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0 || dotIndex !== token.lastIndexOf(".")) {
    return null;
  }
  const body = token.slice(0, dotIndex);
  const sig = token.slice(dotIndex + 1);
  if (!body || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSigningKey(env))
    .update(body)
    .digest("base64url");

  if (!timingSafeEqualStrings(sig, expectedSig)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(body, "base64url").toString("utf8"),
    );
    if (
      !decoded ||
      typeof decoded.u !== "string" ||
      typeof decoded.exp !== "number"
    ) {
      return null;
    }
    if (decoded.exp <= nowMs) {
      return null;
    }
    const currentUser = /** @type {string} */ (env.ADMIN_USERNAME).trim();
    if (!timingSafeEqualStrings(decoded.u, currentUser)) {
      return null;
    }
    return { u: decoded.u, exp: decoded.exp };
  } catch {
    return null;
  }
}
