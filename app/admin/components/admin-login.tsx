"use client";

import { Eye, EyeOff, Lock, ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export default function AdminLogin({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Đăng nhập thất bại.");
        setLoading(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Không thể kết nối đến máy chủ.");
      setLoading(false);
    }
  }

  return (
    <div className="adm-login-wrap">
      <div className="adm-login-card">
        <div className="adm-brand-row">
          <span className="adm-brand-mark" aria-hidden="true">
            đ.
          </span>
          <div>
            <h1>Quản lý nội dung</h1>
            <p className="adm-login-sub">
              Đăng nhập bằng tài khoản cấu hình trong file <code>.env</code>
            </p>
          </div>
        </div>

        {!configured && (
          <div className="adm-alert adm-alert-warn" role="alert">
            Chưa phát hiện <code>ADMIN_USERNAME</code> và{" "}
            <code>ADMIN_PASSWORD</code> trong file <code>.env</code>. Hãy cấu
            hình trước khi đăng nhập.
          </div>
        )}

        {error && (
          <div className="adm-alert adm-alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="adm-field">
            <label htmlFor="adm-username">Tên đăng nhập</label>
            <input
              id="adm-username"
              className="adm-input"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              disabled={!configured || loading}
            />
          </div>

          <div className="adm-field">
            <label htmlFor="adm-password">Mật khẩu</label>
            <div className="adm-password-wrap">
              <input
                id="adm-password"
                className="adm-input"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={!configured || loading}
              />
              <button
                type="button"
                className="adm-eye-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="adm-btn adm-btn-primary"
            style={{ width: "100%" }}
            disabled={!configured || loading}
          >
            <Lock size={15} aria-hidden="true" />
            <span>{loading ? "Đang xác thực..." : "Đăng nhập"}</span>
          </button>
        </form>

        <div className="adm-login-footer">
          <a href="/">
            <ArrowLeft
              size={13}
              style={{ verticalAlign: "-2px", marginRight: 5 }}
            />
            Quay lại trang portfolio
          </a>
        </div>
      </div>
    </div>
  );
}
