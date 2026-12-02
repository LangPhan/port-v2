import type { Metadata } from "next";
import "./admin.css";

export const metadata: Metadata = {
  title: "Quản lý nội dung — Portfolio",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
