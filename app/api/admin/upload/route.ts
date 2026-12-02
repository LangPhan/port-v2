import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getAdminSession, verifySameOrigin } from "../../../../lib/admin-auth";

const MAX_BYTES = 5 * 1024 * 1024;

function detectImageExtension(buf: Buffer): string | null {
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "png";
  }
  if (
    buf.length >= 3 &&
    buf[0] === 0xff &&
    buf[1] === 0xd8 &&
    buf[2] === 0xff
  ) {
    return "jpg";
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  if (
    buf.length >= 12 &&
    buf.subarray(4, 8).toString("ascii") === "ftyp" &&
    ["avif", "avis"].includes(buf.subarray(8, 12).toString("ascii"))
  ) {
    return "avif";
  }
  return null;
}

export async function POST(request: Request) {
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

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Không đọc được dữ liệu upload." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Vui lòng chọn tệp hình ảnh." },
      { status: 400 },
    );
  }
  if (file.size === 0 || file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Kích thước ảnh phải từ 1 byte đến 5MB." },
      { status: 400 },
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = detectImageExtension(buffer);
  if (!ext) {
    return NextResponse.json(
      { error: "Chỉ hỗ trợ ảnh PNG, JPG, WebP hoặc AVIF." },
      { status: 400 },
    );
  }

  const rawStem = path.basename(file.name, path.extname(file.name));
  const safeStem =
    rawStem
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "image";
  const filename = `${safeStem}-${Date.now()}.${ext}`;
  const uploadsDir = path.join(process.cwd(), "data", "uploads");

  try {
    await fs.mkdir(uploadsDir, { recursive: true });
    await fs.writeFile(path.join(uploadsDir, filename), buffer);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Không thể lưu ảnh: ${err.message}`
            : "Không thể lưu ảnh tải lên.",
      },
      { status: 500 },
    );
  }

  return NextResponse.json({ url: `/api/uploads/${filename}` });
}
