"use client";

import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  FolderKanban,
  Globe,
  LogOut,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { i18n, type Locale } from "../../../i18n-config";
import type {
  FullCmsData,
  ProjectConfig,
  ProjectLocaleCopy,
} from "../../../lib/content-types";
import type { DeskCopy } from "../../[lang]/components/Desk/desk-copy";

type TabId = "site" | "projects" | "pages" | "desk";

const LOCALE_LABELS: Record<Locale, string> = {
  vi: "Tiếng Việt (VI)",
  en: "English (EN)",
  jp: "日本語 (JP)",
  kr: "한국어 (KR)",
};

const DESK_FIELDS: Array<{ key: keyof DeskCopy; label: string; multiline?: boolean }> = [
  { key: "welcome", label: "Câu chào trên bàn (Welcome)" },
  { key: "deskCaption", label: "Mô tả dưới câu chào" },
  { key: "edition", label: "Nhãn ấn bản trên bìa (Edition)" },
  { key: "coverTitle", label: "Tiêu đề bìa sách (hỗ trợ xuống dòng)", multiline: true },
  { key: "coverSubtitle", label: "Phụ đề bìa sách" },
  { key: "coverNote", label: "Ghi chú mở sách (Cover note)" },
  { key: "about", label: "Tên chương Giới thiệu" },
  { key: "skills", label: "Tên chương Kỹ năng" },
  { key: "work", label: "Nhãn Dự án chọn lọc" },
  { key: "more", label: "Tên chương Khám phá khác" },
  { key: "contact", label: "Tên chương Liên hệ" },
  { key: "thanks", label: "Thông điệp trang cuối (Thanks)" },
  { key: "end", label: "Chữ ký kết thúc (End)" },
  { key: "readNote", label: "Ghi chú chế độ đọc" },
  { key: "help", label: "Hướng dẫn thao tác dưới sách" },
  { key: "day", label: "Nhãn chế độ sáng (Day)" },
  { key: "night", label: "Nhãn chế độ tối (Night)" },
  { key: "open", label: "Nút mở sách" },
  { key: "close", label: "Nút đóng sách" },
  { key: "focus", label: "Nút xem gần sách" },
  { key: "back", label: "Nút nhìn toàn cảnh bàn" },
  { key: "contents", label: "Nút mục lục" },
  { key: "previous", label: "Nút trang trước" },
  { key: "next", label: "Nút trang sau" },
  { key: "reading", label: "Nút chế độ đọc" },
  { key: "scene", label: "Nút quay lại bàn 3D" },
  { key: "pages", label: "Nhãn Trang" },
  { key: "lamp", label: "Nhãn kéo dây đèn" },
  { key: "first", label: "Nhãn bắt đầu đọc" },
  { key: "copy", label: "Nút sao chép email" },
  { key: "copied", label: "Thông báo đã sao chép" },
  { key: "email", label: "Nhãn gửi email" },
  { key: "soundOn", label: "Nhãn bật âm thanh" },
  { key: "soundOff", label: "Nhãn tắt âm thanh" },
];

function emptyLocaleCopy(): ProjectLocaleCopy {
  return {
    category: "WEB APPLICATION",
    summary: "",
    problem: "",
    scope: "",
    contribution: "",
    role: "Developer",
  };
}

function measureImageDimensions(
  url: string,
): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      } else {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export default function AdminDashboard({
  initialData,
  username,
}: {
  initialData: FullCmsData;
  username: string;
}) {
  const router = useRouter();
  const [data, setData] = useState<FullCmsData>(initialData);
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(initialData));
  const [tab, setTab] = useState<TabId>("projects");
  const [activeLocale, setActiveLocale] = useState<Locale>("vi");
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    initialData.portfolio.projects[0]?.id ?? "",
  );
  const [techInput, setTechInput] = useState(
    initialData.portfolio.projects[0]?.technologies.join(", ") ?? "",
  );
  const [saving, setSaving] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const portraitFileRef = useRef<HTMLInputElement>(null);
  const projectFileRef = useRef<HTMLInputElement>(null);
  const importFileRef = useRef<HTMLInputElement>(null);

  const dirty = useMemo(() => JSON.stringify(data) !== savedJson, [data, savedJson]);

  const selectedProject = useMemo(
    () =>
      data.portfolio.projects.find((p) => p.id === selectedProjectId) ??
      data.portfolio.projects[0],
    [data.portfolio.projects, selectedProjectId],
  );

  useEffect(() => {
    setTechInput(selectedProject?.technologies.join(", ") ?? "");
  }, [selectedProject?.id]);

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const handleSave = useCallback(async () => {
    setSaving(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const response = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 401) {
          router.refresh();
        }
        setErrorMsg(result.error || "Lưu thất bại.");
        setSaving(false);
        return;
      }
      setSavedJson(JSON.stringify(data));
      setStatusMsg(
        `Đã lưu thay đổi lúc ${new Date().toLocaleTimeString("vi-VN")} và làm mới trang công khai.`,
      );
    } catch {
      setErrorMsg("Lỗi kết nối khi lưu nội dung.");
    } finally {
      setSaving(false);
    }
  }, [data, router]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (!saving) void handleSave();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSave, saving]);

  async function handleLogout() {
    if (dirty && !window.confirm("Bạn có thay đổi chưa lưu. Vẫn đăng xuất?")) {
      return;
    }
    await fetch("/api/admin/logout", { method: "POST" });
    router.refresh();
  }

  async function uploadImageFile(
    file: File,
    onDone: (url: string, dims: { width: number; height: number } | null) => void,
    targetKey: string,
  ) {
    setUploadingTarget(targetKey);
    setErrorMsg("");
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body: form,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.url) {
        setErrorMsg(result.error || "Tải ảnh lên thất bại.");
        return;
      }
      const dims = await measureImageDimensions(result.url);
      onDone(result.url, dims);
      setStatusMsg("Đã tải ảnh lên. Nhớ bấm Lưu thay đổi để áp dụng.");
    } catch {
      setErrorMsg("Không thể tải ảnh lên máy chủ.");
    } finally {
      setUploadingTarget(null);
    }
  }

  function updateSiteField<K extends keyof FullCmsData["portfolio"]["site"]>(
    field: K,
    value: FullCmsData["portfolio"]["site"][K],
  ) {
    setData((prev) => ({
      ...prev,
      portfolio: {
        ...prev.portfolio,
        site: {
          ...prev.portfolio.site,
          [field]: value,
        },
      },
    }));
  }

  function updateProject(
    id: string,
    updater: (project: ProjectConfig) => ProjectConfig,
  ) {
    setData((prev) => ({
      ...prev,
      portfolio: {
        ...prev.portfolio,
        projects: prev.portfolio.projects.map((p) => (p.id === id ? updater(p) : p)),
      },
    }));
  }

  function updateProjectLocale(
    projectId: string,
    locale: Locale,
    field: keyof ProjectLocaleCopy,
    value: string,
  ) {
    setData((prev) => {
      const dict = prev.dictionaries[locale];
      const existing = dict.projects.items[projectId] ?? emptyLocaleCopy();
      return {
        ...prev,
        dictionaries: {
          ...prev.dictionaries,
          [locale]: {
            ...dict,
            projects: {
              ...dict.projects,
              items: {
                ...dict.projects.items,
                [projectId]: {
                  ...existing,
                  [field]: value,
                },
              },
            },
          },
        },
      };
    });
  }

  function renameProjectId(oldId: string, rawNewId: string) {
    const newId = rawNewId
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (!newId || newId === oldId) return;
    if (data.portfolio.projects.some((p) => p.id === newId)) {
      setErrorMsg(`ID "${newId}" đã tồn tại.`);
      return;
    }
    setErrorMsg("");
    setData((prev) => {
      const nextDicts = { ...prev.dictionaries };
      i18n.locales.forEach((loc) => {
        const dict = prev.dictionaries[loc];
        const items = { ...dict.projects.items };
        items[newId] = items[oldId] ?? emptyLocaleCopy();
        delete items[oldId];
        const skills = dict.profile.skills.map((skill) =>
          skill.project === `project-${oldId}`
            ? { ...skill, project: `project-${newId}` }
            : skill,
        );
        nextDicts[loc] = {
          ...dict,
          profile: { ...dict.profile, skills },
          projects: { ...dict.projects, items },
        };
      });
      return {
        portfolio: {
          ...prev.portfolio,
          projects: prev.portfolio.projects.map((p) =>
            p.id === oldId ? { ...p, id: newId } : p,
          ),
        },
        dictionaries: nextDicts,
      };
    });
    setSelectedProjectId(newId);
  }

  function addNewProject() {
    let counter = data.portfolio.projects.length + 1;
    let newId = `du-an-moi-${counter}`;
    while (data.portfolio.projects.some((p) => p.id === newId)) {
      counter += 1;
      newId = `du-an-moi-${counter}`;
    }
    const newProject: ProjectConfig = {
      id: newId,
      title: `Dự án mới ${counter}`,
      image: "/homescope-sg.png",
      imageWidth: 1440,
      imageHeight: 900,
      technologies: ["React", "TypeScript"],
      featured: false,
    };
    setData((prev) => {
      const nextDicts = { ...prev.dictionaries };
      i18n.locales.forEach((loc) => {
        const dict = prev.dictionaries[loc];
        nextDicts[loc] = {
          ...dict,
          projects: {
            ...dict.projects,
            items: {
              ...dict.projects.items,
              [newId]: emptyLocaleCopy(),
            },
          },
        };
      });
      return {
        portfolio: {
          ...prev.portfolio,
          projects: [...prev.portfolio.projects, newProject],
        },
        dictionaries: nextDicts,
      };
    });
    setSelectedProjectId(newId);
    setTechInput(newProject.technologies.join(", "));
  }

  function deleteProject(id: string) {
    if (data.portfolio.projects.length <= 1) {
      setErrorMsg("Cần giữ lại ít nhất 1 dự án.");
      return;
    }
    const target = data.portfolio.projects.find((p) => p.id === id);
    if (
      !window.confirm(
        `Xóa dự án "${target?.title ?? id}" khỏi tất cả ngôn ngữ?`,
      )
    ) {
      return;
    }
    const remaining = data.portfolio.projects.filter((p) => p.id !== id);
    setData((prev) => {
      const nextDicts = { ...prev.dictionaries };
      i18n.locales.forEach((loc) => {
        const dict = prev.dictionaries[loc];
        const items = { ...dict.projects.items };
        delete items[id];
        nextDicts[loc] = {
          ...dict,
          projects: { ...dict.projects, items },
        };
      });
      return {
        portfolio: {
          ...prev.portfolio,
          projects: remaining,
        },
        dictionaries: nextDicts,
      };
    });
    if (selectedProjectId === id && remaining[0]) {
      setSelectedProjectId(remaining[0].id);
    }
  }

  function moveProject(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= data.portfolio.projects.length) return;
    setData((prev) => {
      const next = [...prev.portfolio.projects];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return {
        ...prev,
        portfolio: { ...prev.portfolio, projects: next },
      };
    });
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `portfolio-cms-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as FullCmsData;
      if (!parsed?.portfolio?.site || !parsed?.dictionaries?.vi) {
        setErrorMsg("Tệp JSON không đúng định dạng CMS.");
        return;
      }
      setData(parsed);
      setSelectedProjectId(parsed.portfolio.projects[0]?.id ?? "");
      setErrorMsg("");
      setStatusMsg("Đã nạp bản sao lưu JSON. Bấm Lưu thay đổi để ghi nhận.");
    } catch {
      setErrorMsg("Không đọc được tệp JSON hợp lệ.");
    }
  }

  const currentDict = data.dictionaries[activeLocale];
  const currentDesk = data.portfolio.deskCopy[activeLocale];

  return (
    <div className="adm-shell">
      <header className="adm-topbar">
        <div className="adm-topbar-left">
          <span className="adm-brand-mark" aria-hidden="true">
            đ.
          </span>
          <div>
            <h1 className="adm-topbar-title">Quản lý nội dung Portfolio</h1>
            <div style={{ display: "flex", gap: 8, marginTop: 3 }}>
              <span className="adm-pill">@{username}</span>
              {dirty && (
                <span className="adm-pill adm-pill-dirty">
                  Chưa lưu thay đổi
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="adm-topbar-actions">
          <a
            className="adm-btn adm-btn-sm"
            href={`/${activeLocale}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={14} />
            <span>Xem trang ({activeLocale.toUpperCase()})</span>
          </a>

          <button
            type="button"
            className="adm-btn adm-btn-sm"
            onClick={exportBackup}
          >
            <Download size={14} />
            <span>Xuất JSON</span>
          </button>

          <button
            type="button"
            className="adm-btn adm-btn-sm"
            onClick={() => importFileRef.current?.click()}
          >
            <Upload size={14} />
            <span>Nhập JSON</span>
          </button>
          <input
            ref={importFileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={importBackup}
          />

          <button
            type="button"
            className="adm-btn adm-btn-primary"
            onClick={() => void handleSave()}
            disabled={saving}
          >
            <Save size={15} />
            <span>{saving ? "Đang lưu..." : "Lưu thay đổi"}</span>
          </button>

          <button
            type="button"
            className="adm-btn adm-btn-sm"
            onClick={() => void handleLogout()}
          >
            <LogOut size={14} />
            <span>Đăng xuất</span>
          </button>
        </div>
      </header>

      <main className="adm-main">
        {errorMsg && (
          <div className="adm-alert adm-alert-error" role="alert">
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div className="adm-alert adm-alert-success" role="status">
            {statusMsg}
          </div>
        )}

        <nav className="adm-tabs" aria-label="Danh mục quản lý">
          <button
            type="button"
            className={`adm-tab${tab === "site" ? " is-active" : ""}`}
            onClick={() => setTab("site")}
          >
            <Globe size={16} />
            <span>Thông tin chung</span>
          </button>
          <button
            type="button"
            className={`adm-tab${tab === "projects" ? " is-active" : ""}`}
            onClick={() => setTab("projects")}
          >
            <FolderKanban size={16} />
            <span>Dự án ({data.portfolio.projects.length})</span>
          </button>
          <button
            type="button"
            className={`adm-tab${tab === "pages" ? " is-active" : ""}`}
            onClick={() => setTab("pages")}
          >
            <FileText size={16} />
            <span>Nội dung trang & Kỹ năng</span>
          </button>
          <button
            type="button"
            className={`adm-tab${tab === "desk" ? " is-active" : ""}`}
            onClick={() => setTab("desk")}
          >
            <BookOpen size={16} />
            <span>Bìa sách & Bàn làm việc</span>
          </button>
        </nav>

        {/* TAB 1: SITE CONFIG */}
        {tab === "site" && (
          <div className="adm-card">
            <h2 className="adm-card-title">Thông tin cá nhân & Liên kết</h2>
            <div className="adm-grid-2">
              <div className="adm-field">
                <label htmlFor="site-name">Họ tên hiển thị</label>
                <input
                  id="site-name"
                  className="adm-input"
                  value={data.portfolio.site.name}
                  onChange={(e) => updateSiteField("name", e.target.value)}
                />
              </div>
              <div className="adm-field">
                <label htmlFor="site-role">Vai trò / Chức danh</label>
                <input
                  id="site-role"
                  className="adm-input"
                  value={data.portfolio.site.role}
                  onChange={(e) => updateSiteField("role", e.target.value)}
                />
              </div>
              <div className="adm-field">
                <label htmlFor="site-email">Email liên hệ</label>
                <input
                  id="site-email"
                  className="adm-input"
                  value={data.portfolio.site.email}
                  onChange={(e) => updateSiteField("email", e.target.value)}
                />
              </div>
              <div className="adm-field">
                <label htmlFor="site-url">Domain chính thức</label>
                <input
                  id="site-url"
                  className="adm-input"
                  value={data.portfolio.site.url}
                  onChange={(e) => updateSiteField("url", e.target.value)}
                />
              </div>
              <div className="adm-field">
                <label htmlFor="site-gh-url">GitHub URL</label>
                <input
                  id="site-gh-url"
                  className="adm-input"
                  value={data.portfolio.site.githubUrl}
                  onChange={(e) => updateSiteField("githubUrl", e.target.value)}
                />
              </div>
              <div className="adm-field">
                <label htmlFor="site-gh-label">Nhãn hiển thị GitHub</label>
                <input
                  id="site-gh-label"
                  className="adm-input"
                  value={data.portfolio.site.githubLabel}
                  onChange={(e) =>
                    updateSiteField("githubLabel", e.target.value)
                  }
                />
              </div>
              <div className="adm-field">
                <label htmlFor="site-dd-url">Liên kết daily.dev</label>
                <input
                  id="site-dd-url"
                  className="adm-input"
                  value={data.portfolio.site.dailyDevUrl}
                  onChange={(e) =>
                    updateSiteField("dailyDevUrl", e.target.value)
                  }
                />
              </div>
              <div className="adm-field">
                <label htmlFor="site-dd-card">Ảnh Dev Card daily.dev</label>
                <input
                  id="site-dd-card"
                  className="adm-input"
                  value={data.portfolio.site.dailyDevCardUrl}
                  onChange={(e) =>
                    updateSiteField("dailyDevCardUrl", e.target.value)
                  }
                />
              </div>
            </div>

            <div className="adm-field" style={{ marginTop: 12 }}>
              <label>Ảnh chân dung (trang 01)</label>
              <div className="adm-image-row">
                <div className="adm-preview-box">
                  <img
                    src={data.portfolio.site.portrait}
                    alt="Xem trước ảnh chân dung"
                  />
                </div>
                <div style={{ flex: 1, minWidth: 240 }}>
                  <div className="adm-field">
                    <input
                      className="adm-input"
                      value={data.portfolio.site.portrait}
                      onChange={(e) =>
                        updateSiteField("portrait", e.target.value)
                      }
                      placeholder="/main.png"
                    />
                  </div>
                  <div className="adm-grid-2">
                    <div className="adm-field">
                      <label>Chiều rộng (px)</label>
                      <input
                        type="number"
                        className="adm-input"
                        value={data.portfolio.site.portraitWidth}
                        onChange={(e) =>
                          updateSiteField(
                            "portraitWidth",
                            Number(e.target.value) || 1018,
                          )
                        }
                      />
                    </div>
                    <div className="adm-field">
                      <label>Chiều cao (px)</label>
                      <input
                        type="number"
                        className="adm-input"
                        value={data.portfolio.site.portraitHeight}
                        onChange={(e) =>
                          updateSiteField(
                            "portraitHeight",
                            Number(e.target.value) || 1280,
                          )
                        }
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    className="adm-btn adm-btn-sm"
                    disabled={uploadingTarget === "portrait"}
                    onClick={() => portraitFileRef.current?.click()}
                  >
                    <Upload size={14} />
                    <span>
                      {uploadingTarget === "portrait"
                        ? "Đang tải lên..."
                        : "Tải ảnh mới"}
                    </span>
                  </button>
                  <input
                    ref={portraitFileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/avif"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      void uploadImageFile(
                        f,
                        (url, dims) => {
                          updateSiteField("portrait", url);
                          if (dims) {
                            updateSiteField("portraitWidth", dims.width);
                            updateSiteField("portraitHeight", dims.height);
                          }
                        },
                        "portrait",
                      );
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PROJECTS */}
        {tab === "projects" && (
          <div className="adm-projects-layout">
            <div className="adm-card" style={{ padding: 14 }}>
              <div className="adm-card-title">
                <span>Danh sách dự án</span>
                <button
                  type="button"
                  className="adm-btn adm-btn-primary adm-btn-sm"
                  onClick={addNewProject}
                >
                  <Plus size={14} />
                  <span>Thêm</span>
                </button>
              </div>
              <div className="adm-project-list">
                {data.portfolio.projects.map((project, index) => (
                  <div
                    key={project.id}
                    className={`adm-project-item${selectedProject?.id === project.id ? " is-selected" : ""}`}
                    onClick={() => setSelectedProjectId(project.id)}
                  >
                    <div className="adm-project-item-main">
                      <span className="adm-project-item-title">
                        {project.title}
                      </span>
                      <div className="adm-project-item-meta">
                        <span
                          className={`adm-pill${project.featured ? " adm-pill-featured" : ""}`}
                        >
                          {project.featured ? "Nổi bật" : "Khám phá thêm"}
                        </span>
                      </div>
                    </div>
                    <div
                      className="adm-project-item-arrows"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        className="adm-icon-tiny"
                        aria-label="Di chuyển lên"
                        disabled={index === 0}
                        onClick={() => moveProject(index, -1)}
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        className="adm-icon-tiny"
                        aria-label="Di chuyển xuống"
                        disabled={index === data.portfolio.projects.length - 1}
                        onClick={() => moveProject(index, 1)}
                      >
                        <ArrowDown size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {selectedProject && (
              <div className="adm-card">
                <div className="adm-card-title">
                  <span>Chỉnh sửa: {selectedProject.title}</span>
                  <button
                    type="button"
                    className="adm-btn adm-btn-danger adm-btn-sm"
                    onClick={() => deleteProject(selectedProject.id)}
                  >
                    <Trash2 size={14} />
                    <span>Xóa dự án</span>
                  </button>
                </div>

                <div className="adm-grid-2">
                  <div className="adm-field">
                    <label htmlFor="proj-title">Tên dự án</label>
                    <input
                      id="proj-title"
                      className="adm-input"
                      value={selectedProject.title}
                      onChange={(e) =>
                        updateProject(selectedProject.id, (p) => ({
                          ...p,
                          title: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="adm-field">
                    <label htmlFor="proj-id">ID / Slug (chữ thường, số, -)</label>
                    <input
                      id="proj-id"
                      className="adm-input"
                      defaultValue={selectedProject.id}
                      key={selectedProject.id}
                      onBlur={(e) =>
                        renameProjectId(selectedProject.id, e.target.value)
                      }
                    />
                  </div>
                </div>

                <label className="adm-checkbox-row">
                  <input
                    type="checkbox"
                    checked={selectedProject.featured}
                    onChange={(e) =>
                      updateProject(selectedProject.id, (p) => ({
                        ...p,
                        featured: e.target.checked,
                      }))
                    }
                  />
                  <span>
                    <strong>Dự án nổi bật</strong> — hiển thị riêng một chương 2
                    trang lớn trong sách (bỏ chọn để đưa vào mục &ldquo;Khám phá
                    khác&rdquo;)
                  </span>
                </label>

                <div className="adm-field">
                  <label>Ảnh giao diện dự án</label>
                  <div className="adm-image-row">
                    <div className="adm-preview-box">
                      <img
                        src={selectedProject.image}
                        alt={selectedProject.title}
                      />
                    </div>
                    <div style={{ flex: 1, minWidth: 240 }}>
                      <div className="adm-field">
                        <input
                          className="adm-input"
                          value={selectedProject.image}
                          onChange={(e) =>
                            updateProject(selectedProject.id, (p) => ({
                              ...p,
                              image: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="adm-grid-2">
                        <div className="adm-field">
                          <label>Rộng (px)</label>
                          <input
                            type="number"
                            className="adm-input"
                            value={selectedProject.imageWidth}
                            onChange={(e) =>
                              updateProject(selectedProject.id, (p) => ({
                                ...p,
                                imageWidth: Number(e.target.value) || 1440,
                              }))
                            }
                          />
                        </div>
                        <div className="adm-field">
                          <label>Cao (px)</label>
                          <input
                            type="number"
                            className="adm-input"
                            value={selectedProject.imageHeight}
                            onChange={(e) =>
                              updateProject(selectedProject.id, (p) => ({
                                ...p,
                                imageHeight: Number(e.target.value) || 900,
                              }))
                            }
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        className="adm-btn adm-btn-sm"
                        disabled={uploadingTarget === selectedProject.id}
                        onClick={() => projectFileRef.current?.click()}
                      >
                        <Upload size={14} />
                        <span>
                          {uploadingTarget === selectedProject.id
                            ? "Đang tải lên..."
                            : "Tải ảnh dự án"}
                        </span>
                      </button>
                      <input
                        ref={projectFileRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/avif"
                        hidden
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = "";
                          if (!f) return;
                          const targetId = selectedProject.id;
                          void uploadImageFile(
                            f,
                            (url, dims) => {
                              updateProject(targetId, (p) => ({
                                ...p,
                                image: url,
                                imageWidth: dims?.width ?? p.imageWidth,
                                imageHeight: dims?.height ?? p.imageHeight,
                              }));
                            },
                            targetId,
                          );
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="adm-field">
                  <label htmlFor="proj-tech">
                    Công nghệ (phân cách bởi dấu phẩy)
                  </label>
                  <input
                    id="proj-tech"
                    className="adm-input"
                    value={techInput}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setTechInput(raw);
                      const parsed = raw
                        .split(",")
                        .map((item) => item.trim())
                        .filter(Boolean);
                      updateProject(selectedProject.id, (p) => ({
                        ...p,
                        technologies: parsed,
                      }));
                    }}
                  />
                  <div className="adm-tags">
                    {selectedProject.technologies.map((tech, i) => (
                      <span key={`${tech}-${i}`} className="adm-tag">
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="adm-grid-3">
                  <div className="adm-field">
                    <label htmlFor="proj-web">Website URL</label>
                    <input
                      id="proj-web"
                      className="adm-input"
                      value={selectedProject.website ?? ""}
                      onChange={(e) =>
                        updateProject(selectedProject.id, (p) => ({
                          ...p,
                          website: e.target.value || undefined,
                        }))
                      }
                      placeholder="https://..."
                    />
                  </div>
                  <div className="adm-field">
                    <label htmlFor="proj-repo">Repository URL</label>
                    <input
                      id="proj-repo"
                      className="adm-input"
                      value={selectedProject.repository ?? ""}
                      onChange={(e) =>
                        updateProject(selectedProject.id, (p) => ({
                          ...p,
                          repository: e.target.value || undefined,
                        }))
                      }
                      placeholder="https://github.com/..."
                    />
                  </div>
                  <div className="adm-field">
                    <label htmlFor="proj-video">Video Demo URL</label>
                    <input
                      id="proj-video"
                      className="adm-input"
                      value={selectedProject.video ?? ""}
                      onChange={(e) =>
                        updateProject(selectedProject.id, (p) => ({
                          ...p,
                          video: e.target.value || undefined,
                        }))
                      }
                      placeholder="https://youtu.be/..."
                    />
                  </div>
                </div>

                <hr
                  style={{
                    border: 0,
                    borderTop: "1px solid var(--adm-border)",
                    margin: "18px 0",
                  }}
                />

                <div className="adm-card-title">
                  <span>Nội dung mô tả theo ngôn ngữ</span>
                </div>
                <div className="adm-locale-pills">
                  {i18n.locales.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      className={`adm-locale-pill${activeLocale === loc ? " is-active" : ""}`}
                      onClick={() => setActiveLocale(loc)}
                    >
                      {LOCALE_LABELS[loc]}
                    </button>
                  ))}
                </div>

                {(() => {
                  const copy =
                    currentDict.projects.items[selectedProject.id] ??
                    emptyLocaleCopy();
                  return (
                    <>
                      <div className="adm-grid-2">
                        <div className="adm-field">
                          <label>Danh mục (Category)</label>
                          <input
                            className="adm-input"
                            value={copy.category}
                            onChange={(e) =>
                              updateProjectLocale(
                                selectedProject.id,
                                activeLocale,
                                "category",
                                e.target.value,
                              )
                            }
                          />
                        </div>
                        <div className="adm-field">
                          <label>Vai trò (Role)</label>
                          <input
                            className="adm-input"
                            value={copy.role}
                            onChange={(e) =>
                              updateProjectLocale(
                                selectedProject.id,
                                activeLocale,
                                "role",
                                e.target.value,
                              )
                            }
                          />
                        </div>
                      </div>
                      <div className="adm-field">
                        <label>Tóm tắt (Summary)</label>
                        <textarea
                          className="adm-textarea"
                          value={copy.summary}
                          onChange={(e) =>
                            updateProjectLocale(
                              selectedProject.id,
                              activeLocale,
                              "summary",
                              e.target.value,
                            )
                          }
                        />
                      </div>
                      <div className="adm-grid-2">
                        <div className="adm-field">
                          <label>Bài toán (Problem)</label>
                          <textarea
                            className="adm-textarea"
                            value={copy.problem}
                            onChange={(e) =>
                              updateProjectLocale(
                                selectedProject.id,
                                activeLocale,
                                "problem",
                                e.target.value,
                              )
                            }
                          />
                        </div>
                        <div className="adm-field">
                          <label>Đóng góp (Contribution)</label>
                          <textarea
                            className="adm-textarea"
                            value={copy.contribution}
                            onChange={(e) =>
                              updateProjectLocale(
                                selectedProject.id,
                                activeLocale,
                                "contribution",
                                e.target.value,
                              )
                            }
                          />
                        </div>
                      </div>
                      <div className="adm-field">
                        <label>Phạm vi (Scope — hiển thị ở mục Khám phá khác)</label>
                        <textarea
                          className="adm-textarea"
                          value={copy.scope}
                          onChange={(e) =>
                            updateProjectLocale(
                              selectedProject.id,
                              activeLocale,
                              "scope",
                              e.target.value,
                            )
                          }
                        />
                      </div>
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PAGES & SKILLS */}
        {tab === "pages" && (
          <>
            <div className="adm-locale-pills">
              {i18n.locales.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  className={`adm-locale-pill${activeLocale === loc ? " is-active" : ""}`}
                  onClick={() => setActiveLocale(loc)}
                >
                  {LOCALE_LABELS[loc]}
                </button>
              ))}
            </div>

            <div className="adm-card">
              <h2 className="adm-card-title">
                SEO & Metadata ({activeLocale.toUpperCase()})
              </h2>
              <div className="adm-field">
                <label>Meta Title</label>
                <input
                  className="adm-input"
                  value={currentDict.meta.title}
                  onChange={(e) =>
                    setData((prev) => ({
                      ...prev,
                      dictionaries: {
                        ...prev.dictionaries,
                        [activeLocale]: {
                          ...prev.dictionaries[activeLocale],
                          meta: {
                            ...prev.dictionaries[activeLocale].meta,
                            title: e.target.value,
                          },
                        },
                      },
                    }))
                  }
                />
              </div>
              <div className="adm-field">
                <label>Meta Description</label>
                <textarea
                  className="adm-textarea"
                  value={currentDict.meta.description}
                  onChange={(e) =>
                    setData((prev) => ({
                      ...prev,
                      dictionaries: {
                        ...prev.dictionaries,
                        [activeLocale]: {
                          ...prev.dictionaries[activeLocale],
                          meta: {
                            ...prev.dictionaries[activeLocale].meta,
                            description: e.target.value,
                          },
                        },
                      },
                    }))
                  }
                />
              </div>
            </div>

            <div className="adm-card">
              <h2 className="adm-card-title">
                Trang Giới thiệu ({activeLocale.toUpperCase()})
              </h2>
              <div className="adm-grid-2">
                <div className="adm-field">
                  <label>Tiêu đề trang Giới thiệu</label>
                  <input
                    className="adm-input"
                    value={currentDict.profile.title}
                    onChange={(e) =>
                      setData((prev) => ({
                        ...prev,
                        dictionaries: {
                          ...prev.dictionaries,
                          [activeLocale]: {
                            ...prev.dictionaries[activeLocale],
                            profile: {
                              ...prev.dictionaries[activeLocale].profile,
                              title: e.target.value,
                            },
                          },
                        },
                      }))
                    }
                  />
                </div>
                <div className="adm-field">
                  <label>Khẩu hiệu trang Kỹ năng (Eyebrow)</label>
                  <input
                    className="adm-input"
                    value={currentDict.hero.eyebrow}
                    onChange={(e) =>
                      setData((prev) => ({
                        ...prev,
                        dictionaries: {
                          ...prev.dictionaries,
                          [activeLocale]: {
                            ...prev.dictionaries[activeLocale],
                            hero: {
                              ...prev.dictionaries[activeLocale].hero,
                              eyebrow: e.target.value,
                            },
                          },
                        },
                      }))
                    }
                  />
                </div>
              </div>
              <div className="adm-field">
                <label>Đoạn mở đầu (Profile Intro)</label>
                <textarea
                  className="adm-textarea"
                  value={currentDict.profile.intro}
                  onChange={(e) =>
                    setData((prev) => ({
                      ...prev,
                      dictionaries: {
                        ...prev.dictionaries,
                        [activeLocale]: {
                          ...prev.dictionaries[activeLocale],
                          profile: {
                            ...prev.dictionaries[activeLocale].profile,
                            intro: e.target.value,
                          },
                        },
                      },
                    }))
                  }
                />
              </div>
              <div className="adm-field">
                <label>Đoạn mô tả bổ sung (Hero Description)</label>
                <textarea
                  className="adm-textarea"
                  value={currentDict.hero.description}
                  onChange={(e) =>
                    setData((prev) => ({
                      ...prev,
                      dictionaries: {
                        ...prev.dictionaries,
                        [activeLocale]: {
                          ...prev.dictionaries[activeLocale],
                          hero: {
                            ...prev.dictionaries[activeLocale].hero,
                            description: e.target.value,
                          },
                        },
                      },
                    }))
                  }
                />
              </div>
            </div>

            <div className="adm-card">
              <div className="adm-card-title">
                <span>Danh sách Kỹ năng ({activeLocale.toUpperCase()})</span>
                <button
                  type="button"
                  className="adm-btn adm-btn-primary adm-btn-sm"
                  onClick={() =>
                    setData((prev) => ({
                      ...prev,
                      dictionaries: {
                        ...prev.dictionaries,
                        [activeLocale]: {
                          ...prev.dictionaries[activeLocale],
                          profile: {
                            ...prev.dictionaries[activeLocale].profile,
                            skills: [
                              ...prev.dictionaries[activeLocale].profile.skills,
                              {
                                title: "Kỹ năng mới",
                                tools: "React · TypeScript",
                                project: data.portfolio.projects[0]
                                  ? `project-${data.portfolio.projects[0].id}`
                                  : "projects",
                                evidence: "Xem dự án",
                              },
                            ],
                          },
                        },
                      },
                    }))
                  }
                >
                  <Plus size={14} />
                  <span>Thêm kỹ năng</span>
                </button>
              </div>
              {currentDict.profile.skills.map((skill, idx) => (
                <div key={idx} className="adm-skill-card">
                  <div className="adm-card-title" style={{ marginBottom: 10 }}>
                    <span>Kỹ năng #{idx + 1}</span>
                    <button
                      type="button"
                      className="adm-btn adm-btn-danger adm-btn-sm"
                      onClick={() =>
                        setData((prev) => ({
                          ...prev,
                          dictionaries: {
                            ...prev.dictionaries,
                            [activeLocale]: {
                              ...prev.dictionaries[activeLocale],
                              profile: {
                                ...prev.dictionaries[activeLocale].profile,
                                skills: prev.dictionaries[
                                  activeLocale
                                ].profile.skills.filter((_, i) => i !== idx),
                              },
                            },
                          },
                        }))
                      }
                    >
                      <Trash2 size={13} />
                      <span>Xóa</span>
                    </button>
                  </div>
                  <div className="adm-grid-2">
                    <div className="adm-field">
                      <label>Tên nhóm kỹ năng</label>
                      <input
                        className="adm-input"
                        value={skill.title}
                        onChange={(e) =>
                          setData((prev) => ({
                            ...prev,
                            dictionaries: {
                              ...prev.dictionaries,
                              [activeLocale]: {
                                ...prev.dictionaries[activeLocale],
                                profile: {
                                  ...prev.dictionaries[activeLocale].profile,
                                  skills: prev.dictionaries[
                                    activeLocale
                                  ].profile.skills.map((s, i) =>
                                    i === idx ? { ...s, title: e.target.value } : s,
                                  ),
                                },
                              },
                            },
                          }))
                        }
                      />
                    </div>
                    <div className="adm-field">
                      <label>Công cụ sử dụng</label>
                      <input
                        className="adm-input"
                        value={skill.tools}
                        onChange={(e) =>
                          setData((prev) => ({
                            ...prev,
                            dictionaries: {
                              ...prev.dictionaries,
                              [activeLocale]: {
                                ...prev.dictionaries[activeLocale],
                                profile: {
                                  ...prev.dictionaries[activeLocale].profile,
                                  skills: prev.dictionaries[
                                    activeLocale
                                  ].profile.skills.map((s, i) =>
                                    i === idx ? { ...s, tools: e.target.value } : s,
                                  ),
                                },
                              },
                            },
                          }))
                        }
                      />
                    </div>
                    <div className="adm-field">
                      <label>Liên kết tới dự án</label>
                      <select
                        className="adm-select"
                        value={skill.project}
                        onChange={(e) =>
                          setData((prev) => ({
                            ...prev,
                            dictionaries: {
                              ...prev.dictionaries,
                              [activeLocale]: {
                                ...prev.dictionaries[activeLocale],
                                profile: {
                                  ...prev.dictionaries[activeLocale].profile,
                                  skills: prev.dictionaries[
                                    activeLocale
                                  ].profile.skills.map((s, i) =>
                                    i === idx
                                      ? { ...s, project: e.target.value }
                                      : s,
                                  ),
                                },
                              },
                            },
                          }))
                        }
                      >
                        {data.portfolio.projects.map((p) => (
                          <option key={p.id} value={`project-${p.id}`}>
                            {p.title} (#project-{p.id})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="adm-field">
                      <label>Nhãn nút liên kết (Evidence)</label>
                      <input
                        className="adm-input"
                        value={skill.evidence}
                        onChange={(e) =>
                          setData((prev) => ({
                            ...prev,
                            dictionaries: {
                              ...prev.dictionaries,
                              [activeLocale]: {
                                ...prev.dictionaries[activeLocale],
                                profile: {
                                  ...prev.dictionaries[activeLocale].profile,
                                  skills: prev.dictionaries[
                                    activeLocale
                                  ].profile.skills.map((s, i) =>
                                    i === idx
                                      ? { ...s, evidence: e.target.value }
                                      : s,
                                  ),
                                },
                              },
                            },
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="adm-card">
              <h2 className="adm-card-title">
                Trang Liên hệ & Giới thiệu khám phá ({activeLocale.toUpperCase()})
              </h2>
              <div className="adm-field">
                <label>Mô tả trang Khám phá khác (Projects Intro)</label>
                <textarea
                  className="adm-textarea"
                  value={currentDict.projects.intro}
                  onChange={(e) =>
                    setData((prev) => ({
                      ...prev,
                      dictionaries: {
                        ...prev.dictionaries,
                        [activeLocale]: {
                          ...prev.dictionaries[activeLocale],
                          projects: {
                            ...prev.dictionaries[activeLocale].projects,
                            intro: e.target.value,
                          },
                        },
                      },
                    }))
                  }
                />
              </div>
              <div className="adm-grid-2">
                <div className="adm-field">
                  <label>Nhãn phụ Liên hệ (Eyebrow)</label>
                  <input
                    className="adm-input"
                    value={currentDict.contact.eyebrow}
                    onChange={(e) =>
                      setData((prev) => ({
                        ...prev,
                        dictionaries: {
                          ...prev.dictionaries,
                          [activeLocale]: {
                            ...prev.dictionaries[activeLocale],
                            contact: {
                              ...prev.dictionaries[activeLocale].contact,
                              eyebrow: e.target.value,
                            },
                          },
                        },
                      }))
                    }
                  />
                </div>
                <div className="adm-field">
                  <label>Tiêu đề Liên hệ</label>
                  <input
                    className="adm-input"
                    value={currentDict.contact.title}
                    onChange={(e) =>
                      setData((prev) => ({
                        ...prev,
                        dictionaries: {
                          ...prev.dictionaries,
                          [activeLocale]: {
                            ...prev.dictionaries[activeLocale],
                            contact: {
                              ...prev.dictionaries[activeLocale].contact,
                              title: e.target.value,
                            },
                          },
                        },
                      }))
                    }
                  />
                </div>
              </div>
              <div className="adm-grid-2">
                <div className="adm-field">
                  <label>Lời mời liên hệ (Description)</label>
                  <textarea
                    className="adm-textarea"
                    value={currentDict.contact.description}
                    onChange={(e) =>
                      setData((prev) => ({
                        ...prev,
                        dictionaries: {
                          ...prev.dictionaries,
                          [activeLocale]: {
                            ...prev.dictionaries[activeLocale],
                            contact: {
                              ...prev.dictionaries[activeLocale].contact,
                              description: e.target.value,
                            },
                          },
                        },
                      }))
                    }
                  />
                </div>
                <div className="adm-field">
                  <label>Gợi ý dưới email (Hint)</label>
                  <textarea
                    className="adm-textarea"
                    value={currentDict.contact.hint}
                    onChange={(e) =>
                      setData((prev) => ({
                        ...prev,
                        dictionaries: {
                          ...prev.dictionaries,
                          [activeLocale]: {
                            ...prev.dictionaries[activeLocale],
                            contact: {
                              ...prev.dictionaries[activeLocale].contact,
                              hint: e.target.value,
                            },
                          },
                        },
                      }))
                    }
                  />
                </div>
              </div>
            </div>
          </>
        )}

        {/* TAB 4: DESK & COVER COPY */}
        {tab === "desk" && (
          <div className="adm-card">
            <h2 className="adm-card-title">Bìa sách & Nhãn bàn làm việc</h2>
            <div className="adm-locale-pills">
              {i18n.locales.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  className={`adm-locale-pill${activeLocale === loc ? " is-active" : ""}`}
                  onClick={() => setActiveLocale(loc)}
                >
                  {LOCALE_LABELS[loc]}
                </button>
              ))}
            </div>
            <div className="adm-grid-2">
              {DESK_FIELDS.map(({ key, label, multiline }) => (
                <div key={key} className="adm-field">
                  <label htmlFor={`desk-${key}`}>{label}</label>
                  {multiline ? (
                    <textarea
                      id={`desk-${key}`}
                      className="adm-textarea"
                      value={currentDesk[key]}
                      onChange={(e) =>
                        setData((prev) => ({
                          ...prev,
                          portfolio: {
                            ...prev.portfolio,
                            deskCopy: {
                              ...prev.portfolio.deskCopy,
                              [activeLocale]: {
                                ...prev.portfolio.deskCopy[activeLocale],
                                [key]: e.target.value,
                              },
                            },
                          },
                        }))
                      }
                    />
                  ) : (
                    <input
                      id={`desk-${key}`}
                      className="adm-input"
                      value={currentDesk[key]}
                      onChange={(e) =>
                        setData((prev) => ({
                          ...prev,
                          portfolio: {
                            ...prev.portfolio,
                            deskCopy: {
                              ...prev.portfolio.deskCopy,
                              [activeLocale]: {
                                ...prev.portfolio.deskCopy[activeLocale],
                                [key]: e.target.value,
                              },
                            },
                          },
                        }))
                      }
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
