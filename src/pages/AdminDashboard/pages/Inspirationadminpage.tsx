import { useEffect, useRef, useState } from "react";
import { useTheme } from "../../../context/ThemeContext";
import { api } from "../../../services/api";
import {
  Trash2, ImagePlus, X, Check, Loader2,
  Images, CheckCircle2, AlertCircle,
} from "lucide-react";

interface InspirationItem {
  id:        number;
  url:       string;
  filename:  string;
  alt:       string | null;
  createdAt: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const API_URL = (import.meta as any).env?.VITE_API_URL ?? "";

function withBase(src?: string): string {
  if (!src) return "";
  if (src.startsWith("http") || src.startsWith("blob:") || src.startsWith("data:")) return src;
  return `${API_URL}${src}`;
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ message, type, onDone }: {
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
      <style>{`@keyframes toastIn { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }`}</style>
      <div style={{
        position: "fixed", bottom: "28px", right: "28px", zIndex: 9999,
        display: "flex", alignItems: "center", gap: "9px",
        padding: "11px 18px", borderRadius: "10px",
        background: ok ? "#052e16" : "#450a0a",
        border: `1px solid ${ok ? "#166534" : "#7f1d1d"}`,
        color: ok ? "#4ade80" : "#f87171",
        fontSize: "13px", fontWeight: 600,
        boxShadow: "0 12px 32px rgba(0,0,0,0.3)",
        animation: "toastIn 0.2s ease",
      }}>
        {ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
        {message}
      </div>
    </>
  );
}

// ─── Image card ───────────────────────────────────────────────────────────────
function ImageCard({ item, t, onDelete, deleting }: {
  item: InspirationItem;
  t: ReturnType<typeof useTheme>["t"];
  onDelete: (id: number) => void;
  deleting: boolean;
}) {
  const [hovered,   setHovered]   = useState(false);
  const [askDelete, setAskDelete] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "relative",
        borderRadius: "10px", overflow: "hidden",
        background: t.bg2, aspectRatio: "1",
        border: `1px solid ${t.line}`,
        transition: "transform 0.15s ease, box-shadow 0.15s ease",
        transform: hovered && !askDelete && !deleting ? "translateY(-2px) scale(1.01)" : "none",
        boxShadow: hovered && !askDelete && !deleting ? `0 10px 28px rgba(0,0,0,0.22)` : "none",
      }}
    >
      {/* Image — dims to 20% opacity when confirming */}
      <img
        src={withBase(item.url)}
        alt={item.alt ?? item.filename}
        style={{
          width: "100%", height: "100%", objectFit: "cover", display: "block",
          opacity: askDelete || deleting ? 0.2 : 1,
          transition: "opacity 0.2s ease",
        }}
      />

      {/* Normal hover — trash icon top-right, no text */}
      {!askDelete && !deleting && (
        <div style={{
          position: "absolute", inset: 0,
          opacity: hovered ? 1 : 0,
          transition: "opacity 0.15s",
          display: "flex", alignItems: "flex-start", justifyContent: "flex-end",
          padding: "8px",
          pointerEvents: hovered ? "all" : "none",
        }}>
          <button
            onClick={() => setAskDelete(true)}
            style={{
              width: "30px", height: "30px", borderRadius: "8px",
              background: "rgba(220,38,38,0.85)",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "#fff", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              backdropFilter: "blur(4px)", transition: "background 0.12s",
            }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#dc2626"}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "rgba(220,38,38,0.85)"}
          >
            <Trash2 size={13} />
          </button>
        </div>
      )}

      {/* Confirm state — image is dimmed, label in t.text + icon-only buttons */}
      {(askDelete || deleting) && (
        <div style={{
          position: "absolute", inset: 0,
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", gap: "10px",
        }}>
          <span style={{
            fontSize: "11px", fontWeight: 700,
            color: t.text,
            letterSpacing: "0.06em", textTransform: "uppercase",
          }}>
            Supprimer ?
          </span>
          <div style={{ display: "flex", gap: "8px" }}>
            {/* Cancel — X icon only */}
            <button
              onClick={() => setAskDelete(false)}
              disabled={deleting}
              style={{
                width: "36px", height: "36px", borderRadius: "9px",
                border: `1px solid ${t.line}`, background: t.surface,
                color: t.text, cursor: deleting ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "background 0.12s",
              }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = t.bg2}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = t.surface}
            >
              <X size={15} />
            </button>
            {/* Confirm — check icon only */}
            <button
              onClick={() => { setAskDelete(false); onDelete(item.id); }}
              disabled={deleting}
              style={{
                width: "36px", height: "36px", borderRadius: "9px",
                border: "none", background: "#dc2626",
                color: "#fff", cursor: deleting ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                opacity: deleting ? 0.6 : 1, transition: "opacity 0.12s",
              }}
            >
              {deleting
                ? <Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} />
                : <Check size={15} />
              }
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Upload drop zone ─────────────────────────────────────────────────────────
function UploadZone({ t, onUploaded }: {
  t: ReturnType<typeof useTheme>["t"];
  onUploaded: (items: InspirationItem[]) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver,  setDragOver]  = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const [previews,  setPreviews]  = useState<{ file: File; url: string }[]>([]);

  function addFiles(files: FileList | null) {
    if (!files) return;
    const imgs = Array.from(files).filter(f => f.type.startsWith("image/"));
    setPreviews(p => [...p, ...imgs.map(f => ({ file: f, url: URL.createObjectURL(f) }))]);
  }

  function removePreview(i: number) {
    setPreviews(p => { URL.revokeObjectURL(p[i].url); return p.filter((_, j) => j !== i); });
  }

  async function handleUpload() {
    if (!previews.length || uploading) return;
    setUploading(true); setUploadErr(null);
    try {
      const fd = new FormData();
      previews.forEach(p => fd.append("files", p.file));
      const res = await api.upload<{ success: boolean; data: InspirationItem[] }>(
        "/api/inspiration",
        fd,
      );
      onUploaded(res.data ?? []);
      previews.forEach(p => URL.revokeObjectURL(p.url));
      setPreviews([]);
    } catch (e) {
      setUploadErr(e instanceof Error ? e.message : "Échec de l'upload");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div style={{ marginBottom: "24px" }}>
      {/* Drop zone */}
      <div
        onClick={() => !uploading && fileRef.current?.click()}
        onDrop={e => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        style={{
          height: previews.length ? "120px" : "160px",
          borderRadius: "12px",
          border: `2px dashed ${dragOver ? t.text : t.line}`,
          background: dragOver ? `${t.text}08` : t.surface,
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", gap: "8px",
          cursor: uploading ? "not-allowed" : "pointer",
          transition: "all 0.15s",
        }}
      >
        <input
          ref={fileRef} type="file" multiple accept="image/*"
          style={{ display: "none" }}
          onChange={e => { addFiles(e.target.files); e.target.value = ""; }}
        />
        {uploading ? (
          <>
            <Loader2 size={24} color={t.muted} style={{ animation: "spin 1s linear infinite" }} />
            <span style={{ fontSize: "12px", color: t.muted }}>Upload en cours…</span>
          </>
        ) : (
          <>
            <ImagePlus size={24} color={dragOver ? t.text : t.muted} />
            <span style={{ fontSize: "13px", fontWeight: 600, color: t.text }}>
              Glisser des images ici
            </span>
            <span style={{ fontSize: "11px", color: t.muted }}>
              ou cliquer pour sélectionner · JPG, PNG, WEBP, GIF
            </span>
          </>
        )}
      </div>

      {/* Previews */}
      {previews.length > 0 && (
        <div style={{ marginTop: "12px", display: "flex", flexDirection: "column", gap: "10px" }}>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(80px, 1fr))",
            gap: "8px",
          }}>
            {previews.map((p, i) => (
              <div key={i} style={{ position: "relative", borderRadius: "8px", overflow: "hidden", aspectRatio: "1", background: t.bg2 }}>
                <img src={p.url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                <button
                  onClick={e => { e.stopPropagation(); removePreview(i); }}
                  style={{
                    position: "absolute", top: "4px", right: "4px",
                    width: "18px", height: "18px", borderRadius: "50%",
                    background: "rgba(0,0,0,0.65)", border: "none",
                    color: "#fff", cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}
                >
                  <X size={10} />
                </button>
              </div>
            ))}
          </div>

          {uploadErr && (
            <p style={{ margin: 0, fontSize: "12px", color: "#ef4444" }}>{uploadErr}</p>
          )}

          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <button
              onClick={handleUpload} disabled={uploading}
              style={{
                display: "flex", alignItems: "center", gap: "7px",
                height: "36px", padding: "0 18px", borderRadius: "8px",
                border: "none", background: t.text, color: t.surface,
                fontSize: "13px", fontWeight: 700, fontFamily: "inherit",
                cursor: uploading ? "not-allowed" : "pointer",
                opacity: uploading ? 0.6 : 1, transition: "opacity 0.15s",
              }}
            >
              {uploading
                ? <><Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> Envoi…</>
                : <><Check size={13} /> Envoyer {previews.length} image{previews.length > 1 ? "s" : ""}</>
              }
            </button>
            <button
              onClick={() => { previews.forEach(p => URL.revokeObjectURL(p.url)); setPreviews([]); }}
              disabled={uploading}
              style={{ height: "36px", padding: "0 14px", borderRadius: "8px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "13px", cursor: "pointer", fontFamily: "inherit" }}
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function InspirationAdminPage() {
  const { t } = useTheme();
  const [items,      setItems]      = useState<InspirationItem[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [toast,      setToast]      = useState<{ message: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    api.get<{ success: boolean; data: InspirationItem[] }>("/api/inspiration")
      .then(res => setItems(res.data ?? []))
      .finally(() => setLoading(false));
  }, []);

  function handleUploaded(newItems: InspirationItem[]) {
    setItems(prev => [...newItems, ...prev]);
    setToast({ message: `${newItems.length} image${newItems.length > 1 ? "s" : ""} ajoutée${newItems.length > 1 ? "s" : ""}`, type: "success" });
  }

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
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>

      {/* ── Header ── */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 700, color: t.text, letterSpacing: "-0.03em" }}>
            Inspiration
          </h1>
          <p style={{ margin: "3px 0 0", fontSize: "13px", color: t.muted }}>
            {loading ? "Chargement…" : `${items.length} image${items.length !== 1 ? "s" : ""} publiée${items.length !== 1 ? "s" : ""}`}
          </p>
        </div>
        {!loading && items.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: "6px", padding: "5px 12px", borderRadius: "8px", background: t.surface, border: `1px solid ${t.line}` }}>
            <Images size={13} color={t.muted} />
            <span style={{ fontSize: "12px", color: t.muted, fontWeight: 600 }}>{items.length}</span>
          </div>
        )}
      </div>

      {/* ── Upload zone ── */}
      <UploadZone t={t} onUploaded={handleUploaded} />

      {/* ── Divider ── */}
      {items.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{ flex: 1, height: "1px", background: t.line }} />
          <span style={{ fontSize: "10px", color: t.muted, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>
            Images publiées
          </span>
          <div style={{ flex: 1, height: "1px", background: t.line }} />
        </div>
      )}

      {/* ── Grid ── */}
      {loading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: "10px" }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} style={{
              borderRadius: "10px", background: t.bg2, aspectRatio: "1",
              animation: "pulse 1.4s ease-in-out infinite",
              animationDelay: `${i * 0.07}s`,
            }} />
          ))}
          <style>{`@keyframes pulse { 0%,100%{opacity:.35} 50%{opacity:.7} }`}</style>
        </div>
      ) : items.length === 0 ? (
        <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: "12px", padding: "80px 20px", textAlign: "center" }}>
          <Images size={32} color={t.muted} style={{ margin: "0 auto 12px", display: "block", opacity: 0.3 }} />
          <p style={{ margin: 0, fontSize: "14px", fontWeight: 500, color: t.text }}>Aucune image publiée</p>
          <p style={{ margin: "4px 0 0", fontSize: "12px", color: t.muted }}>Glissez des images ci-dessus pour commencer</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: "10px" }}>
          {items.map(item => (
            <ImageCard
              key={item.id}
              item={item}
              t={t}
              onDelete={handleDelete}
              deleting={deletingId === item.id}
            />
          ))}
        </div>
      )}

      {/* ── Toast ── */}
      {toast && (
        <Toast message={toast.message} type={toast.type} onDone={() => setToast(null)} />
      )}
    </div>
  );
}