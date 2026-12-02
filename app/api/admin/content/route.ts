import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { i18n } from "../../../../i18n-config";
import { getAdminSession, verifySameOrigin } from "../../../../lib/admin-auth";
import {
  getFullCmsData,
  saveFullCmsData,
  validateCmsPayload,
} from "../../../../lib/content-store";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }
  const data = await getFullCmsData();
  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function PUT(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { error: "Yêu cầu không hợp lệ (Origin mismatch)." },
      { status: 403 },
    );
  }
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "JSON không hợp lệ." },
      { status: 400 },
    );
  }

  const validated = validateCmsPayload(body);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  try {
    await saveFullCmsData(validated.data);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Không thể lưu file nội dung.",
      },
      { status: 500 },
    );
  }

  revalidatePath("/", "layout");
  i18n.locales.forEach((locale) => {
    revalidatePath(`/${locale}`, "layout");
    revalidatePath(`/${locale}`);
  });

  return NextResponse.json({
    ok: true,
    updatedAt: new Date().toISOString(),
  });
}
