import { useEffect, useRef, useState, useCallback } from "react";
import { useTheme } from "../../../context/ThemeContext";
import { api } from "../../../services/api";
import {
  Trash2, X, Check, Loader2,
  Images, CheckCircle2, AlertCircle, Upload, Plus,
} from "lucide-react";

interface InspirationItem {
  id:          number;
  url:         string;
  filename:    string;
  alt:         string | null;
  title:       string;
  description: string | null;
  tag:         string | null;
  createdAt:   string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const API_URL = (import.meta as any).env?.VITE_API_URL ?? "";

function withBase(src?: string): string {
  if (!src) return "";
  if (src.startsWith("http") || src.startsWith("blob:") || src.startsWith("data:")) return src;
  return `${API_URL}${src}`;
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
function Toast({ message, type, onDone }: {
  message: string; type: "success" | "error"; onDone: () => void;
}) {
  useEffect(() => { const id = setTimeout(onDone, 3000); return () => clearTimeout(id); }, [onDone]);
  const ok = type === "success";
  return (
    <>
      <style>{`@keyframes toastSlide { from{opacity:0;transform:translateX(20px)} to{opacity:1;transform:translateX(0)} }`}</style>
      <div style={{
        position: "fixed", bottom: "32px", right: "32px", zIndex: 9999,
        display: "flex", alignItems: "center", gap: "10px",
        padding: "12px 20px", borderRadius: "4px",
        background: ok ? "#052e16" : "#450a0a",
        border: `1px solid ${ok ? "#166534" : "#7f1d1d"}`,
        color: ok ? "#4ade80" : "#f87171",
        fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase",
        boxShadow: "0 20px 40px rgba(0,0,0,0.4)",
        animation: "toastSlide 0.25s ease",
      }}>
        {ok ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
        {message}
      </div>
    </>
  );
}

// ─── Image Card ───────────────────────────────────────────────────────────────
function ImageCard({ item, t, onDelete, deleting, isMobile }: {
  item: InspirationItem;
  t: ReturnType<typeof useTheme>["t"];
  onDelete: (id: number) => void;
  deleting: boolean;
  isMobile: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const [confirm, setConfirm] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "relative",
        background: t.bg2,
        border: `1px solid ${t.line}`,
        borderRadius: "4px",
        overflow: "hidden",
        transition: "box-shadow 0.2s ease",
        boxShadow: hovered && !confirm ? `0 8px 32px rgba(0,0,0,0.18)` : "none",
      }}
    >
      <div style={{ aspectRatio: "3/2", overflow: "hidden", position: "relative" }}>
        <img
          src={withBase(item.url)}
          alt={item.alt ?? item.filename}
          style={{
            width: "100%", height: "100%", objectFit: "cover", display: "block",
            transition: "transform 0.4s ease, opacity 0.2s ease",
            transform: hovered && !confirm ? "scale(1.04)" : "scale(1)",
            opacity: confirm || deleting ? 0.15 : 1,
          }}
        />
        {item.tag && !confirm && !deleting && (
          <div style={{
            position: "absolute", top: "10px", left: "10px",
            padding: "3px 9px",
            background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)",
            borderRadius: "4px",
            fontSize: "9px", fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase",
            color: "#fff",
          }}>
            {item.tag}
          </div>
        )}
        {!confirm && !deleting && (
          <button
            onClick={() => setConfirm(true)}
            style={{
              position: "absolute", top: "10px", right: "10px",
              width: "28px", height: "28px",
              background: "rgba(220,38,38,0.9)", backdropFilter: "blur(6px)",
              border: "none", borderRadius: "4px",
              color: "#fff", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              // On mobile always visible; on desktop only on hover
              opacity: isMobile ? 1 : (hovered ? 1 : 0),
              transform: isMobile ? "scale(1)" : (hovered ? "scale(1)" : "scale(0.8)"),
              transition: "opacity 0.15s ease, transform 0.15s ease",
            }}
          >
            <Trash2 size={12} />
          </button>
        )}
        {(confirm || deleting) && (
          <div style={{
            position: "absolute", inset: 0,
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center", gap: "12px",
          }}>
            <span style={{ fontSize: "10px", fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: t.text }}>
              Supprimer ?
            </span>
            <div style={{ display: "flex", gap: "6px" }}>
              <button onClick={() => setConfirm(false)} disabled={deleting} style={{
                width: "32px", height: "32px", borderRadius: "4px",
                border: `1px solid ${t.line}`, background: t.surface,
                color: t.text, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}><X size={13} /></button>
              <button onClick={() => { setConfirm(false); onDelete(item.id); }} disabled={deleting} style={{
                width: "32px", height: "32px", borderRadius: "4px",
                border: "none", background: "#dc2626", color: "#fff", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                opacity: deleting ? 0.5 : 1,
              }}>
                {deleting
                  ? <Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} />
                  : <Check size={13} />}
              </button>
            </div>
          </div>
        )}
      </div>

      <div style={{ padding: "10px 12px 12px", display: "flex", flexDirection: "column", gap: "2px" }}>
        {item.title
          ? <p style={{ margin: 0, fontSize: "12px", fontWeight: 700, color: t.text, lineHeight: 1.3, letterSpacing: "-0.01em" }}>{item.title}</p>
          : <p style={{ margin: 0, fontSize: "11px", fontStyle: "italic", color: t.muted }}>Sans titre</p>
        }
        {item.description && (
          <p style={{
            margin: 0, fontSize: "11px", color: t.muted, lineHeight: 1.45,
            display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
          }}>
            {item.description}
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Upload Modal ─────────────────────────────────────────────────────────────
function UploadModal({ t, onUploaded, onClose, isMobile }: {
  t: ReturnType<typeof useTheme>["t"];
  onUploaded: (items: InspirationItem[]) => void;
  onClose: () => void;
  isMobile: boolean;
}) {
  const fileRef    = useRef<HTMLInputElement>(null);
  const [dragOver,    setDragOver]    = useState(false);
  const [uploading,   setUploading]   = useState(false);
  const [uploadErr,   setUploadErr]   = useState<string | null>(null);
  const [preview,     setPreview]     = useState<{ file: File; url: string } | null>(null);
  const [title,       setTitle]       = useState("");
  const [description, setDescription] = useState("");
  const [tag,         setTag]         = useState("");

  // Close on ESC
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  function setFile(file: File | null) {
    if (!file || !file.type.startsWith("image/")) return;
    if (preview) URL.revokeObjectURL(preview.url);
    setPreview({ file, url: URL.createObjectURL(file) });
  }

  function clearPreview() {
    if (preview) URL.revokeObjectURL(preview.url);
    setPreview(null);
  }

  async function handleUpload() {
    if (!preview || uploading) return;
    setUploading(true); setUploadErr(null);
    try {
      const fd = new FormData();
      fd.append("files", preview.file);
      if (title)       fd.append("title",       title);
      if (description) fd.append("description", description);
      if (tag)         fd.append("tag",         tag);
      const res = await api.upload<{ success: boolean; data: InspirationItem[] }>("/api/inspiration", fd);
      onUploaded(res.data ?? []);
      URL.revokeObjectURL(preview.url);
      onClose();
    } catch (e) {
      setUploadErr(e instanceof Error ? e.message : "Échec de l'upload");
      setUploading(false);
    }
  }

  const SUGGESTED_TAGS = ["Décoration", "Technique", "Accueil", "Production", "Signalétique"];

  return (
    <>
      <style>{`
        @keyframes backdropIn { from{opacity:0} to{opacity:1} }
        @keyframes modalIn    { from{opacity:0;transform:translateY(12px) scale(0.98)} to{opacity:1;transform:translateY(0) scale(1)} }
        @keyframes modalInMobile { from{opacity:0;transform:translateY(100%)} to{opacity:1;transform:translateY(0)} }
      `}</style>

      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: "fixed", inset: 0, zIndex: 1000,
          background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)",
          animation: "backdropIn 0.2s ease",
        }}
      />

      {/* Modal card */}
      <div style={{
        position: "fixed",
        // Mobile: sheet from bottom; Desktop: centered
        ...(isMobile ? {
          bottom: 0, left: 0, right: 0,
          top: "auto",
          zIndex: 1001,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "stretch",
          padding: 0,
        } : {
          inset: 0,
          zIndex: 1001,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
        }),
        pointerEvents: "none",
      }}>
        <div
          onClick={e => e.stopPropagation()}
          style={{
            pointerEvents: "auto",
            width: "100%",
            maxWidth: isMobile ? "none" : "520px",
            background: t.surface,
            border: isMobile ? `1px solid ${t.line}` : `1px solid ${t.line}`,
            borderRadius: isMobile ? "12px 12px 0 0" : "4px",
            overflow: "hidden",
            boxShadow: "0 32px 80px rgba(0,0,0,0.35)",
            animation: isMobile ? "modalInMobile 0.28s cubic-bezier(0.22,1,0.36,1)" : "modalIn 0.22s cubic-bezier(0.22,1,0.36,1)",
            // Mobile: allow scroll within sheet
            maxHeight: isMobile ? "92dvh" : "none",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Mobile drag handle */}
          {isMobile && (
            <div style={{ display: "flex", justifyContent: "center", padding: "10px 0 4px" }}>
              <div style={{ width: "36px", height: "4px", borderRadius: "2px", background: t.line }} />
            </div>
          )}

          {/* Modal header */}
          <div style={{
            padding: "14px 20px",
            borderBottom: `1px solid ${t.line}`,
            display: "flex", alignItems: "center", justifyContent: "space-between",
            flexShrink: 0,
          }}>
            <span style={{ fontSize: "10px", fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: t.muted }}>
              Nouvelle publication
            </span>
            <button
              onClick={onClose}
              style={{
                width: "26px", height: "26px", borderRadius: "4px",
                border: `1px solid ${t.line}`, background: "transparent",
                color: t.muted, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}
            ><X size={12} /></button>
          </div>

          {/* Scrollable content area on mobile */}
          <div style={{ overflow: isMobile ? "auto" : "visible", flex: 1 }}>
            {/* Image drop zone */}
            <div
              onClick={() => !uploading && !preview && fileRef.current?.click()}
              onDrop={e => { e.preventDefault(); setDragOver(false); setFile(e.dataTransfer.files?.[0] ?? null); }}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              style={{
                position: "relative",
                height: preview ? "220px" : "180px",
                cursor: preview ? "default" : (uploading ? "not-allowed" : "pointer"),
                background: dragOver ? `${t.text}08` : t.bg2,
                borderBottom: `1px solid ${t.line}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "background 0.15s, height 0.2s ease",
                overflow: "hidden",
              }}
            >
              <input
                ref={fileRef} type="file" accept="image/*"
                style={{ display: "none" }}
                onChange={e => { setFile(e.target.files?.[0] ?? null); e.target.value = ""; }}
              />

              {preview ? (
                <>
                  <img
                    src={preview.url} alt=""
                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                  />
                  <div style={{
                    position: "absolute", inset: 0,
                    background: "linear-gradient(to top, rgba(0,0,0,0.5) 0%, transparent 50%)",
                    pointerEvents: "none",
                  }} />
                  <div style={{
                    position: "absolute", bottom: "10px", left: "14px",
                    fontSize: "10px", fontWeight: 700, color: "rgba(255,255,255,0.65)",
                    letterSpacing: "0.05em",
                  }}>
                    {preview.file.name}
                  </div>
                  {/* Replace / Remove buttons */}
                  <div style={{
                    position: "absolute", top: "10px", right: "10px",
                    display: "flex", gap: "6px",
                  }}>
                    <button
                      onClick={e => { e.stopPropagation(); fileRef.current?.click(); }}
                      style={{
                        padding: "4px 10px", borderRadius: "4px",
                        background: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)",
                        border: "1px solid rgba(255,255,255,0.15)",
                        color: "#fff", fontSize: "9px", fontWeight: 800,
                        letterSpacing: "0.08em", textTransform: "uppercase",
                        cursor: "pointer", fontFamily: "inherit",
                      }}
                    >Remplacer</button>
                    <button
                      onClick={e => { e.stopPropagation(); clearPreview(); }}
                      style={{
                        width: "26px", height: "26px", borderRadius: "4px",
                        background: "rgba(220,38,38,0.85)", backdropFilter: "blur(8px)",
                        border: "none", color: "#fff", cursor: "pointer",
                        display: "flex", alignItems: "center", justifyContent: "center",
                      }}
                    ><X size={11} /></button>
                  </div>
                </>
              ) : (
                <div style={{ textAlign: "center", pointerEvents: "none", userSelect: "none" }}>
                  <div style={{
                    width: "72px", height: "72px",
                    border: `2px dashed ${dragOver ? t.text : t.line}`,
                    borderRadius: "4px",
                    margin: "0 auto 14px",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    transition: "border-color 0.15s",
                  }}>
                    <Upload size={24} color={dragOver ? t.text : t.muted} strokeWidth={1.3} />
                  </div>
                  <p style={{ margin: "0 0 4px", fontSize: "13px", fontWeight: 700, color: t.text }}>
                    {isMobile ? "Appuyez pour choisir" : "Déposez une image ici"}
                  </p>
                  <p style={{ margin: 0, fontSize: "11px", color: t.muted }}>
                    {isMobile ? "JPG PNG WEBP GIF" : "ou cliquez pour parcourir · JPG PNG WEBP GIF"}
                  </p>
                </div>
              )}
            </div>

            {/* Meta fields */}
            <div style={{ padding: "20px 20px 16px", display: "flex", flexDirection: "column", gap: "18px" }}>

              {/* TITLE */}
              <div>
                <label style={mkLabel(t)}>Titre</label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="Soirée d'entreprise au Palais Royal…"
                  style={mkField(t)}
                />
              </div>

              {/* DESCRIPTION */}
              <div>
                <label style={mkLabel(t)}>Description</label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Une ambiance élégante et lumineuse…"
                  rows={2}
                  style={{ ...mkField(t), resize: "none", lineHeight: 1.55 }}
                />
              </div>

              {/* TAG */}
              <div>
                <label style={mkLabel(t)}>Tag</label>
                <div style={{ display: "flex", alignItems: "center" }}>
                  <span style={{ fontSize: "14px", color: t.muted, fontWeight: 700, marginRight: "4px", lineHeight: 1 }}>#</span>
                  <input
                    type="text"
                    value={tag}
                    onChange={e => setTag(e.target.value)}
                    placeholder="Décoration"
                    style={{ ...mkField(t), flex: 1 }}
                  />
                </div>
                <div style={{ display: "flex", gap: "5px", flexWrap: "wrap", marginTop: "8px" }}>
                  {SUGGESTED_TAGS.map(s => (
                    <button
                      key={s}
                      onClick={() => setTag(s === tag ? "" : s)}
                      style={{
                        padding: "3px 8px", borderRadius: "4px",
                        border: `1px solid ${tag === s ? t.text : t.line}`,
                        background: tag === s ? t.text : "transparent",
                        color: tag === s ? t.surface : t.muted,
                        fontSize: "9px", fontWeight: 800,
                        letterSpacing: "0.08em", textTransform: "uppercase",
                        cursor: "pointer", transition: "all 0.12s",
                        fontFamily: "inherit",
                        // Bigger tap target on mobile
                        minHeight: isMobile ? "32px" : "auto",
                      }}
                    >{s}</button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Action bar */}
          <div style={{
            padding: isMobile ? "12px 20px 24px" : "12px 20px",
            borderTop: `1px solid ${t.line}`,
            display: "flex", gap: "8px", alignItems: "center", justifyContent: "flex-end",
            flexShrink: 0,
          }}>
            {uploadErr && (
              <span style={{ flex: 1, fontSize: "11px", color: "#ef4444" }}>{uploadErr}</span>
            )}
            <button
              onClick={onClose} disabled={uploading}
              style={{
                height: isMobile ? "40px" : "32px", padding: "0 14px", borderRadius: "4px",
                border: `1px solid ${t.line}`, background: "transparent",
                color: t.muted, fontSize: "10px", fontWeight: 800,
                letterSpacing: "0.08em", textTransform: "uppercase",
                cursor: "pointer", fontFamily: "inherit",
              }}
            >Annuler</button>
            <button
              onClick={handleUpload} disabled={uploading || !preview}
              style={{
                height: isMobile ? "40px" : "32px",
                flex: isMobile ? 1 : "none",
                padding: "0 16px", borderRadius: "4px",
                border: "none", background: t.text, color: t.surface,
                fontSize: "10px", fontWeight: 800,
                letterSpacing: "0.08em", textTransform: "uppercase",
                cursor: (uploading || !preview) ? "not-allowed" : "pointer",
                opacity: (uploading || !preview) ? 0.45 : 1,
                display: "flex", alignItems: "center", justifyContent: "center", gap: "7px",
                fontFamily: "inherit",
                transition: "opacity 0.15s",
              }}
            >
              {uploading
                ? <><Loader2 size={11} style={{ animation: "spin 1s linear infinite" }} /> Envoi…</>
                : <><Check size={11} /> Publier</>
              }
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Style helpers ──────────────────────────────────────────────────────────────
function mkLabel(t: ReturnType<typeof useTheme>["t"]): React.CSSProperties {
  return {
    display: "block",
    fontSize: "9px", fontWeight: 800,
    letterSpacing: "0.14em", textTransform: "uppercase",
    color: t.muted,
    marginBottom: "6px",
  };
}

function mkField(t: ReturnType<typeof useTheme>["t"]): React.CSSProperties {
  return {
    width: "100%", boxSizing: "border-box",
    background: "transparent",
    border: "none",
    borderBottom: `1px solid ${t.line}`,
    borderRadius: "4px",
    color: t.text,
    fontSize: "13px",
    fontFamily: "inherit",
    outline: "none",
    padding: "4px 0 6px",
  };
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function InspirationAdminPage() {
  const { t } = useTheme();
  const isMobile = useIsMobile();
  const [items,      setItems]      = useState<InspirationItem[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [toast,      setToast]      = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [modalOpen,  setModalOpen]  = useState(false);

  useEffect(() => {
    api.get<{ success: boolean; data: InspirationItem[] }>("/api/inspiration")
      .then(res => setItems(res.data ?? []))
      .finally(() => setLoading(false));
  }, []);

  const handleUploaded = useCallback((newItems: InspirationItem[]) => {
    setItems(prev => [...newItems, ...prev]);
    setToast({
      message: `${newItems.length} image${newItems.length > 1 ? "s" : ""} publiée${newItems.length > 1 ? "s" : ""}`,
      type: "success",
    });
  }, []);

  async function handleDelete(id: number) {
    setDeletingId(id);
    try {
      await api.delete(`/api/inspiration/${id}`);
      setItems(prev => prev.filter(i => i.id !== id));
      setToast({ message: "Image supprimée", type: "success" });
    } catch (e) {
      setToast({ message: e instanceof Error ? e.message : "Erreur lors de la suppression", type: "error" });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: isMobile ? "20px" : "28px" }}>
      <style>{`
        @keyframes spin    { to { transform: rotate(360deg); } }
        @keyframes fadeUp  { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
        @keyframes pulse   { 0%,100%{opacity:.3} 50%{opacity:.65} }
      `}</style>

      {/* Page header */}
      <div style={{
        display: "flex",
        alignItems: isMobile ? "center" : "flex-end",
        justifyContent: "space-between",
        paddingBottom: "20px",
        borderBottom: `1px solid ${t.line}`,
        // On mobile, wrap if needed
        flexWrap: isMobile ? "wrap" : "nowrap",
        gap: isMobile ? "12px" : "0",
      }}>
        <div>
          <p style={{ margin: "0 0 2px", fontSize: "10px", fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: t.muted }}>
            Gestion
          </p>
          <h1 style={{ margin: 0, fontSize: isMobile ? "22px" : "26px", fontWeight: 800, color: t.text, letterSpacing: "-0.04em", lineHeight: 1 }}>
            Inspiration
          </h1>
        </div>

        {/* Right side: count + publish button */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
            <Images size={13} color={t.muted} />
            <span style={{ fontSize: "12px", color: t.muted, fontWeight: 600 }}>
              {loading ? "…" : `${items.length} publié${items.length !== 1 ? "es" : "e"}`}
            </span>
          </div>

          {/* ── Publish button ── */}
          <button
            onClick={() => setModalOpen(true)}
            style={{
              height: isMobile ? "38px" : "34px",
              padding: "0 16px",
              borderRadius: "4px",
              border: "none",
              background: t.text,
              color: t.surface,
              fontSize: "10px", fontWeight: 800,
              letterSpacing: "0.1em", textTransform: "uppercase",
              cursor: "pointer", fontFamily: "inherit",
              display: "flex", alignItems: "center", gap: "7px",
              transition: "opacity 0.15s",
            }}
            onMouseEnter={e => (e.currentTarget.style.opacity = "0.82")}
            onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
          >
            <Plus size={12} strokeWidth={2.5} />
            Publier
          </button>
        </div>
      </div>

      {/* Published grid */}
      {!loading && items.length > 0 && (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "14px" }}>
            <span style={{ fontSize: "10px", fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: t.muted, whiteSpace: "nowrap" }}>
              Publiées
            </span>
            <div style={{ flex: 1, height: "1px", background: t.line }} />
          </div>
          <div style={{
            display: "grid",
            // Mobile: 2 cols; Desktop: auto-fill
            gridTemplateColumns: isMobile
              ? "repeat(2, 1fr)"
              : "repeat(auto-fill, minmax(180px, 1fr))",
            gap: isMobile ? "8px" : "10px",
          }}>
            {items.map((item, i) => (
              <div key={item.id} style={{ animation: "fadeUp 0.3s ease both", animationDelay: `${i * 0.04}s` }}>
                <ImageCard item={item} t={t} onDelete={handleDelete} deleting={deletingId === item.id} isMobile={isMobile} />
              </div>
            ))}
          </div>
        </div>
      )}

      {loading && (
        <div style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(auto-fill, minmax(180px, 1fr))",
          gap: isMobile ? "8px" : "10px",
        }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} style={{ borderRadius: "4px", background: t.bg2, height: "200px", animation: "pulse 1.4s ease-in-out infinite", animationDelay: `${i * 0.08}s` }} />
          ))}
        </div>
      )}

      {!loading && items.length === 0 && (
        <div style={{ border: `1px dashed ${t.line}`, borderRadius: "4px", padding: "60px 20px", textAlign: "center" }}>
          <Images size={28} color={t.muted} style={{ margin: "0 auto 10px", display: "block", opacity: 0.2 }} />
          <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: t.text }}>Aucune image publiée</p>
          <p style={{ margin: "4px 0 0", fontSize: "12px", color: t.muted }}>Cliquez sur « Publier » pour commencer</p>
        </div>
      )}

      {/* Upload modal */}
      {modalOpen && (
        <UploadModal
          t={t}
          onUploaded={handleUploaded}
          onClose={() => setModalOpen(false)}
          isMobile={isMobile}
        />
      )}

      {toast && <Toast message={toast.message} type={toast.type} onDone={() => setToast(null)} />}
    </div>
  );
}