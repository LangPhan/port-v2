import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  checkRateLimit,
  clearFailedLogins,
  getClientIp,
  isAdminConfigured,
  recordFailedLogin,
  shouldUseSecureCookie,
  signSessionToken,
  verifyCredentials,
  verifySameOrigin,
} from "../../../../lib/admin-auth";

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { error: "Yêu cầu không hợp lệ (Origin mismatch)." },
      { status: 403 },
    );
  }
  if (!isAdminConfigured()) {
    return NextResponse.json(
      {
        error:
          "Chưa cấu hình ADMIN_USERNAME và ADMIN_PASSWORD trong file .env.",
      },
      { status: 503 },
    );
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ${limit.retryAfterSec} giây.`,
      },
      { status: 429 },
    );
  }

  let body: { username?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu đăng nhập không hợp lệ." },
      { status: 400 },
    );
  }

  if (!verifyCredentials(body.username, body.password)) {
    recordFailedLogin(ip);
    return NextResponse.json(
      { error: "Sai tên đăng nhập hoặc mật khẩu." },
      { status: 401 },
    );
  }

  clearFailedLogins(ip);
  const username = String(body.username).trim();
  const token = signSessionToken(username, SESSION_TTL_SECONDS);

  const response = NextResponse.json({ ok: true, username });
  response.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
    secure: shouldUseSecureCookie(request),
  });
  return response;
}
