import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  isAdminConfigured,
  signSessionToken,
  verifyCredentials,
  verifySessionToken,
} from "../lib/admin-auth-core.mjs";

function parseDotEnv() {
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return {};
  const result = {};
  for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    result[key] = val;
  }
  return result;
}

test("admin auth fails closed when env variables are missing", () => {
  assert.equal(isAdminConfigured({}), false);
  assert.equal(isAdminConfigured({ ADMIN_USERNAME: "admin" }), false);
  assert.equal(verifyCredentials("admin", "secret", {}), false);
  assert.equal(verifySessionToken("abc.def", {}), null);
});

test("admin credentials and session tokens verify and reject tampering/expiry", () => {
  const env = {
    ADMIN_USERNAME: "cms-user",
    ADMIN_PASSWORD: "SuperSecretPassword!1",
    ADMIN_SESSION_SECRET: "unit-test-secret-0123456789abcdef",
  };
  assert.equal(isAdminConfigured(env), true);
  assert.equal(verifyCredentials("cms-user", "SuperSecretPassword!1", env), true);
  assert.equal(verifyCredentials(" cms-user ", "SuperSecretPassword!1", env), true);
  assert.equal(verifyCredentials("cms-user", "wrong", env), false);
  assert.equal(verifyCredentials("other", "SuperSecretPassword!1", env), false);

  const now = 1_700_000_000_000;
  const token = signSessionToken("cms-user", 60, env, now);
  const verified = verifySessionToken(token, env, now + 1000);
  assert.equal(verified?.u, "cms-user");

  // Expired token rejected
  assert.equal(verifySessionToken(token, env, now + 61_000), null);

  // Tampered token rejected
  const [body, sig] = token.split(".");
  assert.equal(verifySessionToken(`${body}.${sig.slice(0, -1)}X`, env, now + 1000), null);

  // Changed ADMIN_USERNAME invalidates existing token
  assert.equal(
    verifySessionToken(token, { ...env, ADMIN_USERNAME: "another-user" }, now + 1000),
    null,
  );
});

const base = process.env.PORTFOLIO_URL ?? "http://localhost:3010";

test("live /admin route, robots.txt, auth, content update + revalidation, and upload", async (t) => {
  let healthRes;
  try {
    healthRes = await fetch(`${base}/admin`, { redirect: "manual" });
  } catch {
    t.skip(`Server not reachable at ${base}`);
    return;
  }

  assert.equal(healthRes.status, 200, "/admin should not redirect via locale middleware");
  const adminHtml = await healthRes.text();
  assert.match(adminHtml, /noindex/i);

  const robotsRes = await fetch(`${base}/robots.txt`);
  assert.equal(robotsRes.status, 200);
  const robotsTxt = await robotsRes.text();
  assert.match(robotsTxt, /Disallow:\s*\/admin/i);

  const unauthContent = await fetch(`${base}/api/admin/content`);
  assert.equal(unauthContent.status, 401);

  const dotEnv = parseDotEnv();
  const username = process.env.ADMIN_USERNAME || dotEnv.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD || dotEnv.ADMIN_PASSWORD;
  assert.ok(username && password, "ADMIN_USERNAME and ADMIN_PASSWORD must be configured");

  // Wrong password -> 401
  const badLogin = await fetch(`${base}/api/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password: `${password}-wrong` }),
  });
  assert.equal(badLogin.status, 401);

  // Valid login -> 200 + HttpOnly cookie
  const goodLogin = await fetch(`${base}/api/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  assert.equal(goodLogin.status, 200);
  const setCookie = goodLogin.headers.get("set-cookie") ?? "";
  assert.match(setCookie, /portfolio_admin_session=[^;]+/);
  assert.match(setCookie, /HttpOnly/i);
  const cookiePair = setCookie.split(";")[0];

  // Fetch authenticated CMS data
  const cmsRes = await fetch(`${base}/api/admin/content`, {
    headers: { Cookie: cookiePair },
  });
  assert.equal(cmsRes.status, 200);
  const originalData = await cmsRes.json();
  assert.ok(originalData.portfolio?.site?.email);
  assert.ok(originalData.dictionaries?.vi?.projects?.items);

  // Invalid PUT rejected
  const invalidPut = await fetch(`${base}/api/admin/content`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: cookiePair },
    body: JSON.stringify({ invalid: true }),
  });
  assert.equal(invalidPut.status, 400);

  // Valid PUT updates live HTML via revalidatePath, then restores original
  const marker = `CMS Test Marker ${Date.now()}`;
  const modified = structuredClone(originalData);
  modified.portfolio.deskCopy.vi.welcome = marker;

  try {
    const putRes = await fetch(`${base}/api/admin/content`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: cookiePair },
      body: JSON.stringify(modified),
    });
    assert.equal(putRes.status, 200);

    const viRes = await fetch(`${base}/vi`);
    assert.equal(viRes.status, 200);
    const viHtml = await viRes.text();
    assert.ok(viHtml.includes(marker), "updated content should be reflected on /vi");
  } finally {
    const restoreRes = await fetch(`${base}/api/admin/content`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: cookiePair },
      body: JSON.stringify(originalData),
    });
    assert.equal(restoreRes.status, 200);
    const restoredVi = await (await fetch(`${base}/vi`)).text();
    assert.ok(!restoredVi.includes(marker), "original content should be restored on /vi");
  }

  // Test upload validation and retrieval
  const badForm = new FormData();
  badForm.append("file", new Blob(["not-an-image"], { type: "text/plain" }), "bad.txt");
  const badUpload = await fetch(`${base}/api/admin/upload`, {
    method: "POST",
    headers: { Cookie: cookiePair },
    body: badForm,
  });
  assert.equal(badUpload.status, 400);

  // Valid 1x1 PNG
  const pngBytes = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  );
  const goodForm = new FormData();
  goodForm.append("file", new Blob([pngBytes], { type: "image/png" }), "test-pixel.png");
  let uploadedUrl = "";
  try {
    const goodUpload = await fetch(`${base}/api/admin/upload`, {
      method: "POST",
      headers: { Cookie: cookiePair },
      body: goodForm,
    });
    assert.equal(goodUpload.status, 200);
    const uploadJson = await goodUpload.json();
    uploadedUrl = uploadJson.url;
    assert.match(uploadedUrl, /^\/api\/uploads\/test-pixel-\d+\.png$/);

    const imgRes = await fetch(`${base}${uploadedUrl}`);
    assert.equal(imgRes.status, 200);
    assert.equal(imgRes.headers.get("content-type"), "image/png");
  } finally {
    if (uploadedUrl) {
      const uploadedName = uploadedUrl.split("/").pop();
      if (uploadedName) {
        const diskPath = path.join(process.cwd(), "data", "uploads", uploadedName);
        if (fs.existsSync(diskPath)) fs.unlinkSync(diskPath);
      }
    }
  }

  // Logout clears cookie
  const logoutRes = await fetch(`${base}/api/admin/logout`, {
    method: "POST",
    headers: { Cookie: cookiePair },
  });
  assert.equal(logoutRes.status, 200);
  const clearCookie = logoutRes.headers.get("set-cookie") ?? "";
  assert.match(clearCookie, /Max-Age=0/i);
});
