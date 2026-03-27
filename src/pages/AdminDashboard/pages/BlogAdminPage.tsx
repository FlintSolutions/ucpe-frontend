/* eslint-disable react-hooks/refs */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "../../../context/ThemeContext";
import { api } from "../../../services/api";
import {
  Trash2,
  Loader2,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Upload,
  Bold,
  Italic,
  Heading1,
  Heading2,
  Heading3,
  List,
  AlignLeft,
  Link,
  Quote,
  Minus,
  X,
  Plus,
  Clock,
  FileText,
  Search,
  Check,
  Image as ImageIcon,
  SearchCheck,
  PenSquare,
  ChevronRight,
} from "lucide-react";

interface BlogPost {
  id: number;
  slug: string;
  title: string;
  content: string;
  cover_url: string | null;
  cover_filename: string | null;
  tags: string | null;
  seo_title: string | null;
  seo_description: string | null;
  published: number;
  createdAt: string;
  updatedAt: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const API_URL = (import.meta as any).env?.VITE_API_URL ?? "";

function withBase(src?: string | null): string {
  if (!src) return "";
  if (src.startsWith("http") || src.startsWith("blob:") || src.startsWith("data:")) return src;
  return `${API_URL}${src}`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function estimateReadingTime(text: string) {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return isMobile;
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({
  message,
  type,
  onDone,
}: {
  message: string;
  type: "success" | "error";
  onDone: () => void;
}) {
  useEffect(() => {
    const id = setTimeout(onDone, 3000);
    return () => clearTimeout(id);
  }, [onDone]);

  const ok = type === "success";

  return (
    <>
      <style>{`@keyframes toastSlide { from{opacity:0;transform:translateX(20px)} to{opacity:1;transform:translateX(0)} }`}</style>
      <div
        style={{
          position: "fixed",
          bottom: "32px",
          right: "32px",
          zIndex: 9999,
          display: "flex",
          alignItems: "center",
          gap: "10px",
          padding: "12px 20px",
          borderRadius: "4px",
          background: ok ? "#052e16" : "#450a0a",
          border: `1px solid ${ok ? "#166534" : "#7f1d1d"}`,
          color: ok ? "#4ade80" : "#f87171",
          fontSize: "11px",
          fontWeight: 800,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          boxShadow: "0 20px 40px rgba(0,0,0,0.4)",
          animation: "toastSlide 0.25s ease",
        }}
      >
        {ok ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
        {message}
      </div>
    </>
  );
}

// ─── Step Bar ─────────────────────────────────────────────────────────────────
const EDITOR_STEPS = [
  { key: "write", label: "Rédiger", icon: PenSquare },
  { key: "media", label: "Médias", icon: ImageIcon },
  { key: "seo", label: "SEO", icon: SearchCheck },
] as const;

type EditorStep = (typeof EDITOR_STEPS)[number]["key"];

function StepBar({
  t,
  current,
  onChange,
  isMobile,
}: {
  t: ReturnType<typeof useTheme>["t"];
  current: EditorStep;
  onChange: (step: EditorStep) => void;
  isMobile: boolean;
}) {
  const currentIndex = EDITOR_STEPS.findIndex((s) => s.key === current);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: isMobile ? "4px" : "8px",
        padding: isMobile ? "4px" : "6px",
        borderBottom: `1px solid ${t.line}`,
        background: t.surface,
      }}
    >
      {EDITOR_STEPS.map((step, i) => {
        const active = step.key === current;
        const done = i < currentIndex;
        const Icon = step.icon;

        return (
          <div key={step.key} style={{ display: "flex", alignItems: "center", flex: 1 }}>
            <button
              onClick={() => onChange(step.key)}
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: isMobile ? "5px" : "8px",
                height: isMobile ? "38px" : "44px",
                borderRadius: "4px",
                border: "none",
                background: active ? t.text : done ? `${t.text}10` : "transparent",
                color: active ? t.surface : done ? t.text : t.muted,
                cursor: "pointer",
                fontFamily: "inherit",
                fontSize: isMobile ? "9px" : "10px",
                fontWeight: 800,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                transition: "all 0.15s",
              }}
            >
              <div
                style={{
                  width: "20px",
                  height: "20px",
                  borderRadius: "4px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: active ? `${t.surface}22` : done ? t.text : `${t.text}10`,
                  color: active ? t.surface : done ? t.surface : t.muted,
                  flexShrink: 0,
                }}
              >
                {done ? <Check size={11} strokeWidth={3} /> : <Icon size={11} />}
              </div>
              <span>{step.label}</span>
            </button>

            {i < EDITOR_STEPS.length - 1 && (
              <div
                style={{
                  width: isMobile ? "16px" : "24px",
                  display: "flex",
                  justifyContent: "center",
                  color: t.muted,
                  opacity: 0.4,
                }}
              >
                <ChevronRight size={13} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Publish Toggle ───────────────────────────────────────────────────────────
function PublishToggle({
  value,
  onChange,
  t,
}: {
  value: boolean;
  onChange: (next: boolean) => void;
  t: ReturnType<typeof useTheme>["t"];
}) {
  return (
    <div
      style={{
        height: "34px",
        display: "inline-flex",
        alignItems: "center",
        padding: "0 2px",
        borderRadius: "3px",
        border: `1px solid ${t.line}`,
        background: `${t.text}06`,
        gap: "2px",
      }}
    >
      <button
        type="button"
        onClick={() => onChange(false)}
        style={{
          height: "26px",
          padding: "0 14px",
          borderRadius: "4px",
          border: "none",
          background: !value ? t.surface : "transparent",
          color: !value ? t.text : t.muted,
          cursor: "pointer",
          fontFamily: "inherit",
          fontSize: "10px",
          fontWeight: 800,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          transition: "all 0.15s",
        }}
      >
        Brouillon
      </button>
      <button
        type="button"
        onClick={() => onChange(true)}
        style={{
          height: "26px",
          padding: "0 14px",
          borderRadius: "4px",
          border: "none",
          background: value ? "#052e16" : "transparent",
          color: value ? "#4ade80" : t.muted,
          cursor: "pointer",
          fontFamily: "inherit",
          fontSize: "10px",
          fontWeight: 800,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          transition: "all 0.15s",
        }}
      >
        Publié
      </button>
    </div>
  );
}

// ─── Rich Text Editor ─────────────────────────────────────────────────────────
interface RichEditorProps {
  value: string;
  onChange: (html: string) => void;
  t: ReturnType<typeof useTheme>["t"];
  placeholder?: string;
}

function RichEditor({ value, onChange, t, placeholder }: RichEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const isInternalChange = useRef(false);

  useEffect(() => {
    if (!editorRef.current) return;
    if (isInternalChange.current) { isInternalChange.current = false; return; }
    if (editorRef.current.innerHTML !== value) editorRef.current.innerHTML = value;
  }, [value]);

  const exec = useCallback((cmd: string, val?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, val);
    if (editorRef.current) { isInternalChange.current = true; onChange(editorRef.current.innerHTML); }
  }, [onChange]);

  const handleInput = useCallback(() => {
    if (editorRef.current) { isInternalChange.current = true; onChange(editorRef.current.innerHTML); }
  }, [onChange]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Tab") { e.preventDefault(); exec("insertHTML", "&nbsp;&nbsp;&nbsp;&nbsp;"); }
    if (e.ctrlKey || e.metaKey) {
      if (e.key === "b") { e.preventDefault(); exec("bold"); }
      if (e.key === "i") { e.preventDefault(); exec("italic"); }
    }
  }, [exec]);

  type ToolBtn = { icon: React.ReactNode; action: () => void; tooltip: string };

  const groups: ToolBtn[][] = [
    [
      { icon: <Bold size={13} />, action: () => exec("bold"), tooltip: "Gras (Ctrl+B)" },
      { icon: <Italic size={13} />, action: () => exec("italic"), tooltip: "Italique (Ctrl+I)" },
    ],
    [
      { icon: <Heading1 size={13} />, action: () => exec("formatBlock", "h1"), tooltip: "Titre H1" },
      { icon: <Heading2 size={13} />, action: () => exec("formatBlock", "h2"), tooltip: "Titre H2" },
      { icon: <Heading3 size={13} />, action: () => exec("formatBlock", "h3"), tooltip: "Titre H3" },
    ],
    [
      { icon: <AlignLeft size={13} />, action: () => exec("formatBlock", "p"), tooltip: "Paragraphe" },
      { icon: <Quote size={13} />, action: () => exec("formatBlock", "blockquote"), tooltip: "Citation" },
      { icon: <List size={13} />, action: () => exec("insertUnorderedList"), tooltip: "Liste" },
    ],
    [
      { icon: <Link size={13} />, action: () => { const url = prompt("URL du lien :"); if (url) exec("createLink", url); }, tooltip: "Lien" },
      { icon: <Minus size={13} />, action: () => exec("insertHorizontalRule"), tooltip: "Séparateur" },
    ],
  ];

  const isEmpty = !value || value === "<br>" || value === "<p><br></p>";

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div
        style={{
          display: "flex", alignItems: "center", gap: "2px", flexWrap: "wrap",
          padding: "8px 12px", borderBottom: `1px solid ${t.line}`,
          background: `${t.bg}cc`, backdropFilter: "blur(8px)",
          position: "sticky", top: 0, zIndex: 2,
        }}
      >
        {groups.map((group, gi) => (
          <div key={gi} style={{ display: "flex", alignItems: "center" }}>
            {gi > 0 && <div style={{ width: "1px", height: "18px", background: t.line, margin: "0 4px" }} />}
            {group.map((btn, bi) => (
              <button
                key={`${gi}-${bi}`}
                title={btn.tooltip}
                onMouseDown={(e) => { e.preventDefault(); btn.action(); }}
                style={{
                  width: "28px", height: "28px", borderRadius: "4px",
                  border: "none", background: "transparent", color: t.text,
                  cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                  transition: "background 0.12s", opacity: 0.7,
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = `${t.text}14`; e.currentTarget.style.opacity = "1"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.opacity = "0.7"; }}
              >
                {btn.icon}
              </button>
            ))}
          </div>
        ))}
      </div>

      <div style={{ position: "relative", flex: 1, overflow: "auto" }}>
        {isEmpty && (
          <div style={{
            position: "absolute", top: "20px", left: "20px",
            color: t.muted, fontSize: "15px", pointerEvents: "none",
            fontStyle: "italic", opacity: 0.5,
          }}>
            {placeholder || "Commencez à rédiger…"}
          </div>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          style={{
            minHeight: "100%", padding: "20px", outline: "none",
            color: t.text, fontSize: "15px", lineHeight: 1.8, fontFamily: "inherit",
          }}
        />
      </div>

      <style>{`
        [contenteditable] h1 { font-size:2em; font-weight:800; margin:1.2em 0 0.4em; line-height:1.15; color:${t.text}; }
        [contenteditable] h2 { font-size:1.5em; font-weight:700; margin:1em 0 0.4em; color:${t.text}; }
        [contenteditable] h3 { font-size:1.2em; font-weight:700; margin:0.9em 0 0.3em; color:${t.text}; }
        [contenteditable] p  { margin:0 0 0.9em; }
        [contenteditable] blockquote { border-left:3px solid ${t.text}40; margin:1em 0; padding:8px 16px; background:${t.text}08; border-radius:0 4px 4px 0; font-style:italic; color:${t.muted}; }
        [contenteditable] ul { padding-left:1.5em; margin:0.5em 0; }
        [contenteditable] li { margin:0.3em 0; }
        [contenteditable] a  { color:#60a5fa; text-decoration:underline; }
        [contenteditable] hr { border:none; border-top:1px solid ${t.line}; margin:1.5em 0; }
      `}</style>
    </div>
  );
}

// ─── Blog Editor ──────────────────────────────────────────────────────────────
const SUGGESTED_TAGS = ["Actualité", "Événement", "Conseil", "Décoration", "Tendance"];

interface BlogEditorProps {
  t: ReturnType<typeof useTheme>["t"];
  initial?: BlogPost | null;
  onSaved: (post: BlogPost) => void;
  onCancel: () => void;
  isMobile: boolean;
}

function BlogEditor({ t, initial, onSaved, onCancel, isMobile }: BlogEditorProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const isEdit = !!initial;

  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [tags, setTags] = useState(initial?.tags ?? "");
  const [seoTitle, setSeoTitle] = useState(initial?.seo_title ?? "");
  const [seoDesc, setSeoDesc] = useState(initial?.seo_description ?? "");
  const [published, setPublished] = useState(initial ? !!initial.published : false);
  const [coverPreview, setCoverPreview] = useState<string | null>(
    initial?.cover_url ? withBase(initial.cover_url) : null
  );
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<EditorStep>("write");

  function handleFile(files: FileList | null) {
    if (!files?.length) return;
    const f = files[0];
    if (!f.type.startsWith("image/")) return;
    setCoverFile(f);
    setCoverPreview(URL.createObjectURL(f));
  }

  function toggleTag(s: string) {
    const list = tags.split(",").map((x) => x.trim()).filter(Boolean);
    const idx = list.indexOf(s);
    if (idx >= 0) list.splice(idx, 1); else list.push(s);
    setTags(list.join(", "));
  }

  async function handleSave() {
    if (!title.trim() || !content.trim()) { setError("Le titre et le contenu sont obligatoires."); return; }
    setSaving(true); setError(null);
    try {
      const fd = new FormData();
      fd.append("title", title);
      fd.append("content", content);
      fd.append("tags", tags);
      fd.append("seo_title", seoTitle);
      fd.append("seo_description", seoDesc);
      fd.append("published", published ? "true" : "false");
      if (coverFile) fd.append("files", coverFile);

      let res: { success: boolean; data: BlogPost };
      if (isEdit) res = await api.upload<typeof res>(`/api/blog/${initial!.id}`, fd, "PATCH");
      else res = await api.upload<typeof res>("/api/blog", fd);
      onSaved(res.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur lors de la sauvegarde");
    } finally {
      setSaving(false);
    }
  }

  const plainText = useMemo(() => stripHtml(content), [content]);
  const wordCount = plainText ? plainText.split(/\s+/).filter(Boolean).length : 0;
  const readingTime = estimateReadingTime(plainText);

  return (
    <div style={{ width: "100%", minHeight: "100%", background: t.surface, display: "flex", flexDirection: "column", animation: "fadeUp 0.2s ease" }}>

      {/* Editor header */}
      <div style={{
        minHeight: isMobile ? "56px" : "64px",
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        borderBottom: `1px solid ${t.line}`,
        padding: isMobile ? "0 16px" : "0 24px",
        gap: isMobile ? "10px" : "16px",
        background: t.surface,
        flexWrap: isMobile ? "wrap" : "nowrap",
      }}>
        <div style={{ flex: isMobile ? "none" : 1 }}>
          <p style={{ margin: "0 0 2px", fontSize: "10px", fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: t.muted }}>
            Gestion
          </p>
          <h2 style={{ margin: 0, fontSize: isMobile ? "16px" : "20px", fontWeight: 800, color: t.text, letterSpacing: "-0.03em", lineHeight: 1 }}>
            {isEdit ? "Modifier l'article" : "Créer un article"}
          </h2>
        </div>

        {/* On mobile: publish toggle + back button in a row */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginLeft: isMobile ? "auto" : 0 }}>
          <PublishToggle value={published} onChange={setPublished} t={t} />

          <button
            onClick={onCancel}
            style={{
              height: "34px", padding: "0 14px", borderRadius: "4px",
              border: `1px solid ${t.line}`, background: "transparent",
              color: t.muted, fontSize: "10px", fontWeight: 800,
              letterSpacing: "0.08em", textTransform: "uppercase",
              cursor: "pointer", fontFamily: "inherit",
              display: "flex", alignItems: "center", gap: "6px",
            }}
          >
            <X size={12} /> {isMobile ? "" : "Retour"}
          </button>
        </div>
      </div>

      <StepBar t={t} current={step} onChange={setStep} isMobile={isMobile} />

      {/* Step content */}
      <div style={{ flex: 1, overflow: "auto", display: "flex", flexDirection: "column" }}>

        {/* ── WRITE ── */}
        {step === "write" && (
          <div style={{ display: "flex", flexDirection: "column", height: isMobile ? "calc(100dvh - 160px)" : "calc(100vh - 170px)" }}>
            <div style={{
              padding: isMobile ? "16px 16px 12px" : "20px 24px 16px",
              borderBottom: `1px solid ${t.line}`,
            }}>
              <label style={{
                display: "block", fontSize: "9px", fontWeight: 800,
                letterSpacing: "0.14em", textTransform: "uppercase",
                color: t.muted, marginBottom: "8px",
              }}>
                Titre
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Titre de l'article…"
                style={{
                  width: "100%", background: "none", border: "none", outline: "none",
                  color: t.text, fontSize: isMobile ? "20px" : "26px", fontWeight: 800,
                  fontFamily: "inherit", letterSpacing: "-0.03em",
                }}
              />
            </div>

            <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
              <RichEditor value={content} onChange={setContent} t={t} placeholder="Commencez à rédiger…" />
            </div>

            <div style={{
              padding: isMobile ? "8px 16px" : "10px 24px",
              borderTop: `1px solid ${t.line}`,
              display: "flex", alignItems: "center", gap: "16px", flexShrink: 0,
            }}>
              <span style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "10px", fontWeight: 700, color: t.muted, letterSpacing: "0.06em" }}>
                <FileText size={11} /> {wordCount} mots
              </span>
              <span style={{ fontSize: "10px", fontWeight: 700, color: t.muted, letterSpacing: "0.06em" }}>
                <Clock size={11} style={{ display: "inline", marginRight: "5px", verticalAlign: "middle" }} />
                {readingTime} min de lecture
              </span>
            </div>
          </div>
        )}

        {/* ── MEDIA ── */}
        {step === "media" && (
          <div style={{
            padding: isMobile ? "16px" : "24px",
            display: "grid",
            // Mobile: single column; Desktop: 2 cols
            gridTemplateColumns: isMobile ? "1fr" : "minmax(0, 1fr) 340px",
            gap: isMobile ? "20px" : "24px",
            alignItems: "start",
          }}>

            {/* Cover image */}
            <div>
              <label style={{
                display: "block", fontSize: "9px", fontWeight: 800,
                letterSpacing: "0.14em", textTransform: "uppercase", color: t.muted, marginBottom: "10px",
              }}>
                Image de couverture
              </label>
              <div
                onClick={() => fileRef.current?.click()}
                onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files); }}
                onDragOver={(e) => e.preventDefault()}
                style={{
                  width: "100%", height: isMobile ? "220px" : "320px",
                  borderRadius: "4px", overflow: "hidden",
                  border: `2px dashed ${coverPreview ? "transparent" : t.line}`,
                  cursor: "pointer", position: "relative",
                  background: coverPreview ? "transparent" : `${t.text}04`,
                  display: "flex", flexDirection: "column",
                  alignItems: "center", justifyContent: "center",
                  transition: "border-color 0.2s",
                }}
              >
                <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }}
                  onChange={(e) => { handleFile(e.target.files); e.target.value = ""; }} />
                {coverPreview ? (
                  <>
                    <img src={coverPreview} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,0.45) 0%, transparent 50%)", pointerEvents: "none" }} />
                    <button
                      onClick={(e) => { e.stopPropagation(); fileRef.current?.click(); }}
                      style={{
                        position: "absolute", top: "10px", right: "10px",
                        padding: "4px 10px", borderRadius: "4px",
                        background: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)",
                        border: "1px solid rgba(255,255,255,0.15)",
                        color: "#fff", fontSize: "9px", fontWeight: 800,
                        letterSpacing: "0.08em", textTransform: "uppercase",
                        cursor: "pointer", fontFamily: "inherit",
                      }}
                    >Remplacer</button>
                  </>
                ) : (
                  <div style={{ textAlign: "center", userSelect: "none" }}>
                    <div style={{
                      width: "72px", height: "72px",
                      border: `2px dashed ${t.line}`, borderRadius: "4px",
                      margin: "0 auto 14px",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      <Upload size={24} color={t.muted} strokeWidth={1.3} />
                    </div>
                    <p style={{ margin: "0 0 5px", fontSize: "13px", fontWeight: 700, color: t.text }}>
                      {isMobile ? "Appuyez pour choisir" : "Déposez une image ici"}
                    </p>
                    <p style={{ margin: 0, fontSize: "11px", color: t.muted }}>
                      {isMobile ? "JPG PNG WEBP" : "ou cliquez pour parcourir · JPG PNG WEBP"}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Tags + tip */}
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              {/* Tip box */}
              <div style={{
                border: `1px solid ${t.line}`, borderRadius: "4px",
                padding: "14px 16px", background: `${t.text}04`,
              }}>
                <p style={{ margin: "0 0 8px", fontSize: "9px", fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: t.muted }}>
                  Conseils
                </p>
                <p style={{ margin: 0, fontSize: "11px", color: t.muted, lineHeight: 1.65 }}>
                  Utilisez une image large, nette et lumineuse. Les visuels horizontaux donnent généralement un meilleur rendu dans la grille des articles.
                </p>
              </div>

              {/* Tags */}
              <div>
                <label style={{
                  display: "block", fontSize: "9px", fontWeight: 800,
                  letterSpacing: "0.14em", textTransform: "uppercase", color: t.muted, marginBottom: "8px",
                }}>
                  Tags
                </label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="Décoration, Événement…"
                  style={{
                    width: "100%", boxSizing: "border-box",
                    background: "transparent", border: "none",
                    borderBottom: `1px solid ${t.line}`,
                    color: t.text, fontSize: "13px",
                    fontFamily: "inherit", outline: "none",
                    padding: "4px 0 6px", marginBottom: "10px",
                  }}
                />
                <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
                  {SUGGESTED_TAGS.map((s) => {
                    const active = tags.split(",").map((x) => x.trim()).includes(s);
                    return (
                      <button
                        key={s}
                        onClick={() => toggleTag(s)}
                        style={{
                          padding: isMobile ? "6px 10px" : "3px 8px",
                          borderRadius: "4px",
                          border: `1px solid ${active ? t.text : t.line}`,
                          background: active ? t.text : "transparent",
                          color: active ? t.surface : t.muted,
                          fontSize: "9px", fontWeight: 800,
                          letterSpacing: "0.08em", textTransform: "uppercase",
                          cursor: "pointer", transition: "all 0.12s", fontFamily: "inherit",
                        }}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── SEO ── */}
        {step === "seo" && (
          <div style={{
            padding: isMobile ? "16px" : "24px",
            maxWidth: "720px", width: "100%",
            display: "flex", flexDirection: "column", gap: "20px",
          }}>

            {/* Google preview */}
            <div style={{
              padding: "16px 18px", borderRadius: "4px",
              border: `1px solid ${t.line}`, background: `${t.text}04`,
            }}>
              <p style={{ margin: "0 0 8px", fontSize: "9px", fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: t.muted }}>
                Aperçu Google
              </p>
              <p style={{ margin: "0 0 3px", fontSize: isMobile ? "13px" : "15px", fontWeight: 600, color: "#1a0dab" }}>
                {seoTitle || title || "Titre"}
              </p>
              <p style={{ margin: "0 0 4px", fontSize: "11px", color: "#006621" }}>ucpe.fr/blog/…</p>
              <p style={{ margin: 0, fontSize: "12px", color: "#545454", lineHeight: 1.45 }}>
                {seoDesc || "Description…"}
              </p>
            </div>

            {/* SEO title */}
            <div>
              <label style={{
                display: "block", fontSize: "9px", fontWeight: 800,
                letterSpacing: "0.14em", textTransform: "uppercase", color: t.muted, marginBottom: "6px",
              }}>
                Titre SEO
              </label>
              <input
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="Titre pour les moteurs…"
                style={{
                  width: "100%", boxSizing: "border-box",
                  background: "transparent", border: "none",
                  borderBottom: `1px solid ${t.line}`,
                  color: t.text, fontSize: "13px",
                  fontFamily: "inherit", outline: "none",
                  padding: "4px 0 6px",
                }}
              />
              <p style={{ margin: "6px 0 0", fontSize: "9px", fontWeight: 700, letterSpacing: "0.06em", color: seoTitle.length > 60 ? "#ef4444" : t.muted }}>
                {seoTitle.length}/60
              </p>
            </div>

            {/* SEO desc */}
            <div>
              <label style={{
                display: "block", fontSize: "9px", fontWeight: 800,
                letterSpacing: "0.14em", textTransform: "uppercase", color: t.muted, marginBottom: "6px",
              }}>
                Description SEO
              </label>
              <textarea
                value={seoDesc}
                onChange={(e) => setSeoDesc(e.target.value)}
                placeholder="Meta description…"
                rows={4}
                style={{
                  width: "100%", boxSizing: "border-box",
                  background: "transparent", border: "none",
                  borderBottom: `1px solid ${t.line}`,
                  color: t.text, fontSize: "13px",
                  fontFamily: "inherit", outline: "none",
                  padding: "4px 0 6px",
                  resize: "vertical", lineHeight: 1.6,
                }}
              />
              <p style={{ margin: "6px 0 0", fontSize: "9px", fontWeight: 700, letterSpacing: "0.06em", color: seoDesc.length > 160 ? "#ef4444" : t.muted }}>
                {seoDesc.length}/160
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Error bar */}
      {error && (
        <div style={{
          padding: "10px 24px", borderTop: `1px solid ${t.line}`,
          background: "#450a0a", color: "#f87171",
          fontSize: "11px", fontWeight: 700, flexShrink: 0,
        }}>
          {error}
        </div>
      )}

      {/* Footer action bar */}
      <div style={{
        padding: isMobile ? "12px 16px 24px" : "12px 24px",
        borderTop: `1px solid ${t.line}`,
        display: "flex", gap: "8px", flexShrink: 0,
        justifyContent: "space-between", alignItems: "center",
      }}>
        {/* Step nav — left */}
        <div style={{ display: "flex", gap: "8px" }}>
          {step !== "write" && (
            <button
              onClick={() => setStep(step === "seo" ? "media" : "write")}
              style={{
                height: isMobile ? "40px" : "32px", padding: "0 14px", borderRadius: "4px",
                border: `1px solid ${t.line}`, background: "transparent",
                color: t.muted, fontSize: "10px", fontWeight: 800,
                letterSpacing: "0.08em", textTransform: "uppercase",
                cursor: "pointer", fontFamily: "inherit",
              }}
            >
              Retour
            </button>
          )}
          {step !== "seo" && (
            <button
              onClick={() => setStep(step === "write" ? "media" : "seo")}
              style={{
                height: isMobile ? "40px" : "32px", padding: "0 14px", borderRadius: "4px",
                border: `1px solid ${t.line}`, background: "transparent",
                color: t.text, fontSize: "10px", fontWeight: 800,
                letterSpacing: "0.08em", textTransform: "uppercase",
                cursor: "pointer", fontFamily: "inherit",
              }}
            >
              Suivant
            </button>
          )}
        </div>

        {/* Save — right */}
        <div style={{ display: "flex", gap: "8px" }}>
          {!isMobile && (
            <button
              onClick={onCancel}
              style={{
                height: "32px", padding: "0 14px", borderRadius: "4px",
                border: `1px solid ${t.line}`, background: "transparent",
                color: t.muted, fontSize: "10px", fontWeight: 800,
                letterSpacing: "0.08em", textTransform: "uppercase",
                cursor: "pointer", fontFamily: "inherit",
              }}
            >
              Annuler
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            style={{
              height: isMobile ? "40px" : "32px", padding: "0 16px", borderRadius: "4px",
              border: "none", background: t.text, color: t.surface,
              fontSize: "10px", fontWeight: 800,
              letterSpacing: "0.08em", textTransform: "uppercase",
              cursor: saving ? "not-allowed" : "pointer",
              opacity: saving ? 0.6 : 1,
              fontFamily: "inherit",
              display: "flex", alignItems: "center", gap: "7px",
              minWidth: isMobile ? "120px" : "auto",
              justifyContent: "center",
            }}
          >
            {saving
              ? <><Loader2 size={11} style={{ animation: "spin 1s linear infinite" }} /> Enregistrement…</>
              : <><Check size={11} /> {isEdit ? "Mettre à jour" : "Créer"}</>
            }
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Post Card ────────────────────────────────────────────────────────────────
function PostCard({
  post, t, onEdit, onDelete, deleting,
}: {
  post: BlogPost;
  t: ReturnType<typeof useTheme>["t"];
  onEdit: (post: BlogPost) => void;
  onDelete: (id: number) => void;
  deleting: boolean;
}) {
  const [confirm, setConfirm] = useState(false);
  const [hovered, setHovered] = useState(false);
  const tagList = post.tags ? post.tags.split(",").map((x) => x.trim()).filter(Boolean) : [];

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => !confirm && onEdit(post)}
      style={{
        borderRadius: "4px", overflow: "hidden",
        border: `1px solid ${hovered ? `${t.text}20` : t.line}`,
        background: t.surface,
        transition: "box-shadow 0.2s ease, border-color 0.2s ease",
        boxShadow: hovered && !confirm ? "0 8px 32px rgba(0,0,0,0.18)" : "none",
        cursor: "pointer",
        opacity: deleting ? 0.5 : 1,
      }}
    >
      {/* Cover */}
      <div style={{ width: "100%", height: "148px", overflow: "hidden", background: t.line, position: "relative" }}>
        {post.cover_url ? (
          <img
            src={withBase(post.cover_url)}
            alt=""
            style={{
              width: "100%", height: "100%", objectFit: "cover",
              transition: "transform 0.4s ease",
              transform: hovered ? "scale(1.04)" : "scale(1)",
            }}
          />
        ) : (
          <div style={{
            width: "100%", height: "100%",
            display: "flex", alignItems: "center", justifyContent: "center",
            background: `${t.text}06`,
          }}>
            <BookOpen size={28} color={t.muted} strokeWidth={1} opacity={0.25} />
          </div>
        )}

        {/* Status badge — top right */}
        <div style={{
          position: "absolute", top: "10px", right: "10px",
          padding: "3px 9px", borderRadius: "4px",
          background: post.published ? "rgba(5,46,22,0.9)" : "rgba(0,0,0,0.45)",
          backdropFilter: "blur(6px)",
          border: `1px solid ${post.published ? "#166534" : "rgba(255,255,255,0.1)"}`,
          color: post.published ? "#4ade80" : "rgba(255,255,255,0.5)",
          fontSize: "8px", fontWeight: 800,
          letterSpacing: "0.12em", textTransform: "uppercase",
        }}>
          {post.published ? "Publié" : "Brouillon"}
        </div>
      </div>

      {/* Text strip */}
      <div style={{ padding: "10px 12px 12px", display: "flex", flexDirection: "column", gap: "5px" }}>
        <h3 style={{
          margin: 0, fontSize: "12px", fontWeight: 700,
          color: t.text, lineHeight: 1.3, letterSpacing: "-0.01em",
          display: "-webkit-box", WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical", overflow: "hidden",
        }}>
          {post.title}
        </h3>

        <div style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "10px", color: t.muted }}>
          <Clock size={9} />
          {formatDate(post.createdAt)}
        </div>

        {tagList.length > 0 && (
          <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
            {tagList.slice(0, 2).map((tag) => (
              <span key={tag} style={{
                padding: "2px 7px", borderRadius: "4px",
                border: `1px solid ${t.line}`,
                fontSize: "8px", fontWeight: 800,
                color: t.muted, textTransform: "uppercase", letterSpacing: "0.08em",
              }}>
                #{tag}
              </span>
            ))}
            {tagList.length > 2 && (
              <span style={{ padding: "2px 4px", fontSize: "8px", color: t.muted }}>
                +{tagList.length - 2}
              </span>
            )}
          </div>
        )}

        {/* Delete / confirm */}
        <div onClick={(e) => e.stopPropagation()} style={{ marginTop: "4px" }}>
          {!confirm ? (
            <button
              onClick={(e) => { e.stopPropagation(); setConfirm(true); }}
              style={{
                width: "100%", height: "28px", borderRadius: "4px",
                border: `1px solid ${t.line}`, background: "transparent",
                color: t.muted, cursor: "pointer",
                fontSize: "9px", fontWeight: 800,
                letterSpacing: "0.08em", textTransform: "uppercase",
                fontFamily: "inherit",
                display: "flex", alignItems: "center", justifyContent: "center", gap: "5px",
                transition: "opacity 0.15s ease",
              }}
            >
              <Trash2 size={10} /> Supprimer
            </button>
          ) : (
            <div style={{ display: "flex", gap: "6px" }}>
              <button
                onClick={() => setConfirm(false)}
                style={{
                  flex: 1, height: "28px", borderRadius: "4px",
                  border: `1px solid ${t.line}`, background: "transparent",
                  color: t.muted, cursor: "pointer",
                  fontSize: "9px", fontWeight: 800, fontFamily: "inherit",
                }}
              >
                Non
              </button>
              <button
                onClick={() => { setConfirm(false); onDelete(post.id); }}
                style={{
                  flex: 1, height: "28px", borderRadius: "4px",
                  border: "none", background: "#dc2626",
                  color: "#fff", cursor: "pointer",
                  fontSize: "9px", fontWeight: 800, fontFamily: "inherit",
                }}
              >
                Oui
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function BlogAdminPage() {
  const { t } = useTheme();
  const isMobile = useIsMobile();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<BlogPost | null | "new">(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "published" | "draft">("all");

  useEffect(() => {
    api.get<{ success: boolean; data: BlogPost[] }>("/api/blog/admin")
      .then((res) => setPosts(res.data ?? []))
      .finally(() => setLoading(false));
  }, []);

  function handleSaved(post: BlogPost) {
    setPosts((prev) => {
      const idx = prev.findIndex((p) => p.id === post.id);
      if (idx >= 0) { const next = [...prev]; next[idx] = post; return next; }
      return [post, ...prev];
    });
    const wasNew = editing === "new";
    setEditing(null);
    setToast({ message: wasNew ? "Article créé !" : "Article mis à jour !", type: "success" });
  }

  async function handleDelete(id: number) {
    setDeletingId(id);
    try {
      await api.delete(`/api/blog/${id}`);
      setPosts((prev) => prev.filter((p) => p.id !== id));
      setToast({ message: "Article supprimé", type: "success" });
    } catch (e) {
      setToast({ message: e instanceof Error ? e.message : "Erreur", type: "error" });
    } finally {
      setDeletingId(null);
    }
  }

  const filtered = posts
    .filter((p) => filter === "all" ? true : filter === "published" ? p.published : !p.published)
    .filter((p) => !search || p.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <style>{`
        @keyframes spin    { to{transform:rotate(360deg)} }
        @keyframes fadeUp  { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
        @keyframes pulse   { 0%,100%{opacity:.3} 50%{opacity:.65} }
        @keyframes toastSlide { from{opacity:0;transform:translateX(20px)} to{opacity:1;transform:translateX(0)} }
      `}</style>

      {editing !== null ? (
        <BlogEditor
          t={t}
          initial={editing === "new" ? null : editing}
          onSaved={handleSaved}
          onCancel={() => setEditing(null)}
          isMobile={isMobile}
        />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: isMobile ? "16px" : "24px" }}>

          {/* ── Page header ── */}
          <div style={{
            display: "flex", alignItems: "flex-end", justifyContent: "space-between",
            paddingBottom: "20px", borderBottom: `1px solid ${t.line}`,
          }}>
            <div>
              <p style={{ margin: "0 0 2px", fontSize: "10px", fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: t.muted }}>
                Gestion
              </p>
              <h1 style={{ margin: 0, fontSize: isMobile ? "22px" : "26px", fontWeight: 800, color: t.text, letterSpacing: "-0.04em", lineHeight: 1 }}>
                Blog
              </h1>
            </div>

            {/* Right: count + CTA */}
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                <BookOpen size={13} color={t.muted} />
                <span style={{ fontSize: "12px", color: t.muted, fontWeight: 600 }}>
                  {loading ? "…" : `${posts.length} article${posts.length !== 1 ? "s" : ""}`}
                </span>
              </div>

              <button
                onClick={() => setEditing("new")}
                style={{
                  height: isMobile ? "38px" : "34px", padding: "0 16px", borderRadius: "3px",
                  border: "none", background: t.text, color: t.surface,
                  fontSize: "10px", fontWeight: 800,
                  letterSpacing: "0.1em", textTransform: "uppercase",
                  cursor: "pointer", fontFamily: "inherit",
                  display: "flex", alignItems: "center", gap: "7px",
                  transition: "opacity 0.15s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.82")}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
              >
                <Plus size={12} strokeWidth={2.5} />
                {isMobile ? "Nouveau" : "Nouvel article"}
              </button>
            </div>
          </div>

          {/* ── Filters + search ── */}
          <div style={{
            display: "flex",
            gap: "10px",
            alignItems: "center",
            // On mobile: stack filters above search
            flexDirection: isMobile ? "column" : "row",
          }}>
            {/* Filter pills */}
            <div style={{ display: "flex", gap: "5px", width: isMobile ? "100%" : "auto" }}>
              {(["all", "published", "draft"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  style={{
                    padding: "0 12px",
                    height: isMobile ? "34px" : "30px",
                    flex: isMobile ? 1 : "none",
                    borderRadius: "4px",
                    border: `1px solid ${filter === f ? t.text : t.line}`,
                    background: filter === f ? t.text : "transparent",
                    color: filter === f ? t.surface : t.muted,
                    fontSize: "9px", fontWeight: 800,
                    letterSpacing: "0.08em", textTransform: "uppercase",
                    cursor: "pointer", transition: "all 0.12s", fontFamily: "inherit",
                  }}
                >
                  {f === "all" ? "Tous" : f === "published" ? "Publiés" : "Brouillons"}
                </button>
              ))}
            </div>

            {/* Search */}
            <div style={{ flex: 1, position: "relative", width: isMobile ? "100%" : "auto" }}>
              <Search size={12} style={{
                position: "absolute", left: "10px", top: "50%",
                transform: "translateY(-50%)", color: t.muted, pointerEvents: "none",
              }} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher…"
                style={{
                  width: "100%", boxSizing: "border-box",
                  height: isMobile ? "34px" : "30px",
                  padding: "0 12px 0 32px",
                  background: "transparent",
                  border: `1px solid ${t.line}`,
                  borderRadius: "4px",
                  outline: "none", color: t.text,
                  fontSize: "12px", fontFamily: "inherit",
                }}
              />
            </div>
          </div>

          {/* Section label */}
          {!loading && filtered.length > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "-8px" }}>
              <span style={{ fontSize: "10px", fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: t.muted, whiteSpace: "nowrap" }}>
                Articles
              </span>
              <div style={{ flex: 1, height: "1px", background: t.line }} />
            </div>
          )}

          {/* ── Grid ── */}
          <div style={{
            display: "grid",
            // Mobile: 2 cols; Desktop: auto-fill
            gridTemplateColumns: isMobile
              ? "repeat(2, 1fr)"
              : "repeat(auto-fill, minmax(200px, 1fr))",
            gap: isMobile ? "8px" : "10px",
          }}>
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} style={{
                  height: "240px", borderRadius: "4px",
                  background: t.surface, border: `1px solid ${t.line}`,
                  animation: "pulse 1.4s ease-in-out infinite",
                  animationDelay: `${i * 0.08}s`,
                }} />
              ))
            ) : filtered.length === 0 ? (
              <div style={{
                gridColumn: "1 / -1",
                border: `1px dashed ${t.line}`, borderRadius: "4px",
                padding: "60px 20px", textAlign: "center",
              }}>
                <BookOpen size={28} color={t.muted} style={{ margin: "0 auto 10px", display: "block", opacity: 0.2 }} />
                <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: t.text }}>
                  {search ? "Aucun résultat" : "Aucun article"}
                </p>
                <p style={{ margin: "4px 0 0", fontSize: "12px", color: t.muted }}>
                  {search
                    ? `Aucun article ne correspond à « ${search} »`
                    : "Cliquez sur « Nouvel article » pour commencer"}
                </p>
              </div>
            ) : (
              filtered.map((p, i) => (
                <div key={p.id} style={{ animation: "fadeUp 0.3s ease both", animationDelay: `${i * 0.04}s` }}>
                  <PostCard
                    post={p} t={t}
                    onEdit={setEditing}
                    onDelete={handleDelete}
                    deleting={deletingId === p.id}
                  />
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {toast && <Toast message={toast.message} type={toast.type} onDone={() => setToast(null)} />}
    </>
  );
}