import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  shouldUseSecureCookie,
  verifySameOrigin,
} from "../../../../lib/admin-auth";

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { error: "Yêu cầu không hợp lệ (Origin mismatch)." },
      { status: 403 },
    );
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: shouldUseSecureCookie(request),
  });
  return response;
}
