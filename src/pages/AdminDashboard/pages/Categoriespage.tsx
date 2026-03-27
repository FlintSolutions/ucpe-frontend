import { useState, useEffect, useCallback, useRef } from "react";
import { useTheme } from "../../../context/ThemeContext";
import { api } from "../../../services/api";
import {
  Plus, Trash2, Pencil, X, Check, ChevronRight,
  ChevronDown, Tag, Layers, FolderOpen, ImagePlus, Loader2,
} from "lucide-react";

interface Category {
  id:          number;
  name:        string;
  slug:        string;
  parentId:    number | null;
  depth:       number;
  image:       string | null;
  description: string | null;
}

interface CategoryNode extends Category {
  children: CategoryNode[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const API_URL = (import.meta as any).env?.VITE_API_URL ?? "";

function withBase(src?: string | null): string {
  if (!src) return "";
  if (src.startsWith("http") || src.startsWith("blob:") || src.startsWith("data:")) return src;
  return `${API_URL}${src}`;
}

const DEPTH_CONFIG = [
  { label: "Catégorie",      icon: <Tag size={13} />,        indent: 0  },
  { label: "Sous-catégorie", icon: <Layers size={13} />,     indent: 20 },
  { label: "Niveau 3",       icon: <FolderOpen size={13} />, indent: 40 },
];

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return isMobile;
}

function DepthBadge({ depth, t }: { depth: number; t: ReturnType<typeof useTheme>["t"] }) {
  const cfg = DEPTH_CONFIG[depth] ?? DEPTH_CONFIG[2];
  const colors = [
    { bg: t.bg2, color: t.text,  border: t.line },
    { bg: t.bg2, color: t.muted, border: t.line },
    { bg: t.bg2, color: t.muted, border: t.line },
  ];
  const c = colors[depth] ?? colors[2];
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: "4px",
      height: "20px", padding: "0 8px", borderRadius: "4px",
      fontSize: "10px", fontWeight: 600, letterSpacing: "0.04em",
      textTransform: "uppercase", whiteSpace: "nowrap",
      background: c.bg, color: c.color, border: `1px solid ${c.border}`,
    }}>
      {cfg.icon}{cfg.label}
    </span>
  );
}

// ─── Image cell ───────────────────────────────────────────────────────────────
function CategoryImageCell({ node, t, onImageChange, size = 36 }: {
  node: CategoryNode;
  t: ReturnType<typeof useTheme>["t"];
  onImageChange: (id: number, url: string | null) => void;
  size?: number;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy,    setBusy]    = useState(false);
  const [hovered, setHovered] = useState(false);

  async function handleFile(file: File) {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("files", file);
      const up = await api.upload<{ success: boolean; data: { url: string }[] }>("/api/upload", fd);
      const url = up.data?.[0]?.url;
      if (!url) return;
      await api.patch(`/api/categories/${node.id}/image`, { image: url });
      onImageChange(node.id, url);
    } catch { /* silent */ } finally { setBusy(false); }
  }

  async function handleRemove(e: React.MouseEvent) {
    e.stopPropagation();
    setBusy(true);
    try {
      await api.patch(`/api/categories/${node.id}/image`, { image: null });
      onImageChange(node.id, null);
    } finally { setBusy(false); }
  }

  const hasImg = !!node.image;

  return (
    <div style={{ display: "flex", alignItems: "center" }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }}
        onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }}
      />
      <div
        onClick={() => !busy && fileRef.current?.click()}
        style={{
          width: `${size}px`, height: `${size}px`, borderRadius: "4px",
          border: `1px solid ${hovered && !busy ? t.text : t.line}`,
          overflow: "hidden", flexShrink: 0,
          cursor: busy ? "not-allowed" : "pointer",
          background: t.bg2, display: "flex", alignItems: "center", justifyContent: "center",
          position: "relative", transition: "border-color 0.15s",
        }}
      >
        {busy ? (
          <Loader2 size={14} color={t.muted} style={{ animation: "spin 1s linear infinite" }} />
        ) : hasImg ? (
          <>
            <img src={withBase(node.image)} alt={node.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            {hovered && (
              <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Pencil size={12} color="#fff" />
              </div>
            )}
          </>
        ) : (
          <ImagePlus size={14} color={hovered ? t.text : t.muted} />
        )}
      </div>
      {hasImg && hovered && !busy && (
        <button onClick={handleRemove} title="Supprimer l'image" style={{
          marginLeft: "4px", width: "22px", height: "22px", borderRadius: "4px",
          border: "1px solid #fecaca", background: "transparent",
          color: "#dc2626", cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}>
          <X size={11} />
        </button>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ─── Description cell (depth 0 only) ─────────────────────────────────────────
function DescriptionCell({ node, t, onSaved }: {
  node:    CategoryNode;
  t:       ReturnType<typeof useTheme>["t"];
  onSaved: (id: number, description: string | null) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [val,     setVal]     = useState(node.description ?? "");
  const [busy,    setBusy]    = useState(false);
  const [hovered, setHovered] = useState(false);

  async function save() {
    setBusy(true);
    try {
      await api.put(`/api/categories/${node.id}`, { description: val.trim() || null });
      onSaved(node.id, val.trim() || null);
      setEditing(false);
    } finally { setBusy(false); }
  }

  function cancel() { setVal(node.description ?? ""); setEditing(false); }

  if (editing) {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: "6px", padding: "0 4px" }}>
        <input
          autoFocus value={val}
          onChange={e => setVal(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") save(); if (e.key === "Escape") cancel(); }}
          placeholder="Description…"
          maxLength={500}
          style={{
            flex: 1, height: "28px", padding: "0 8px",
            fontSize: "12px", color: t.text,
            background: t.surface, border: `1px solid ${t.line}`,
            borderRadius: "4px", outline: "none", fontFamily: "inherit",
          }}
        />
        <button onClick={cancel} disabled={busy} style={{ ...iconBtnStyle(t), color: t.muted }}><X size={11} /></button>
        <button onClick={save}   disabled={busy} style={{ ...iconBtnStyle(t), background: t.text, color: t.bg, border: "none" }}>
          {busy ? <Loader2 size={11} style={{ animation: "spin 1s linear infinite" }} /> : <Check size={11} />}
        </button>
      </div>
    );
  }

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => setEditing(true)}
      style={{
        display: "flex", alignItems: "flex-start", gap: "6px",
        cursor: "pointer", padding: "4px 6px", borderRadius: "4px",
        minHeight: "28px",
        background: hovered ? t.bg2 : "transparent",
        transition: "background 0.12s",
      }}
    >
      {node.description ? (
        <span style={{
          fontSize: "12px", color: t.muted, fontFamily: "inherit",
          overflow: "hidden",
          display: "-webkit-box",
          WebkitLineClamp: 3,
          WebkitBoxOrient: "vertical",
          whiteSpace: "normal",
          lineHeight: "1.5",
        }}>
          {node.description}
        </span>
      ) : (
        <span style={{ fontSize: "11px", color: t.line, fontStyle: "italic", fontFamily: "inherit" }}>
          + description
        </span>
      )}
      {hovered && <Pencil size={10} color={t.muted} style={{ flexShrink: 0, marginTop: "2px" }} />}
    </div>
  );
}

function iconBtnStyle(t: ReturnType<typeof useTheme>["t"]): React.CSSProperties {
  return {
    width: "24px", height: "24px", borderRadius: "4px",
    border: `1px solid ${t.line}`, background: t.surface,
    color: t.text, cursor: "pointer", flexShrink: 0,
    display: "flex", alignItems: "center", justifyContent: "center",
  };
}

// ─── Inline editor row ────────────────────────────────────────────────────────
function EditRow({ initial, onSave, onCancel, busy, t }: {
  initial: string; onSave: (name: string) => void;
  onCancel: () => void; busy: boolean; t: ReturnType<typeof useTheme>["t"];
}) {
  const [val, setVal] = useState(initial);
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: "8px",
      padding: "0 20px", height: "52px", background: t.bg, borderLeft: `3px solid ${t.text}`,
    }}>
      <input autoFocus value={val} onChange={e => setVal(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter" && val.trim()) onSave(val.trim()); if (e.key === "Escape") onCancel(); }}
        style={{ flex: 1, height: "32px", padding: "0 10px", fontSize: "13px", color: t.text, background: t.surface, border: `1px solid ${t.line}`, borderRadius: "4px", outline: "none" }}
      />
      <button onClick={onCancel} disabled={busy} style={cancelBtnStyle(t)}><X size={12} /> Annuler</button>
      <button onClick={() => val.trim() && onSave(val.trim())} disabled={busy || !val.trim()} style={confirmBtnStyle(busy || !val.trim(), t)}>
        <Check size={12} /> Enregistrer
      </button>
    </div>
  );
}

// ─── Confirm row ──────────────────────────────────────────────────────────────
function ConfirmRow({ name, onConfirm, onCancel, busy, t }: {
  name: string; onConfirm: () => void; onCancel: () => void; busy: boolean; t: ReturnType<typeof useTheme>["t"];
}) {
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "0 20px", height: "52px", background: "rgba(220,38,38,0.08)", borderLeft: "3px solid #dc2626",
      gap: "10px",
    }}>
      <span style={{ fontSize: "12px", color: "#ef4444", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>
        Supprimer « {name} » ?
      </span>
      <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
        <button onClick={onCancel} disabled={busy} style={cancelBtnStyle(t)}><X size={12} /></button>
        <button onClick={onConfirm} disabled={busy} style={{
          display: "flex", alignItems: "center", gap: "5px", height: "28px", padding: "0 12px", borderRadius: "4px",
          border: "1px solid #fecaca", background: "#dc2626", color: "#fff",
          fontSize: "12px", fontWeight: 600, cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.6 : 1,
        }}>
          <Trash2 size={12} />
        </button>
      </div>
    </div>
  );
}

// ─── Add child row ────────────────────────────────────────────────────────────
function AddChildRow({ parentId, depth, onSave, onCancel, busy, t }: {
  parentId: number; depth: number;
  onSave: (name: string, parentId: number) => void;
  onCancel: () => void; busy: boolean; t: ReturnType<typeof useTheme>["t"];
}) {
  const [val, setVal] = useState("");
  const cfg = DEPTH_CONFIG[depth] ?? DEPTH_CONFIG[2];
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: "8px",
      padding: `0 20px 0 ${20 + depth * 20}px`, height: "52px",
      background: t.bg, borderLeft: `3px solid ${t.muted}`,
    }}>
      <span style={{ fontSize: "10px", color: t.muted, flexShrink: 0 }}>{cfg.label}</span>
      <input autoFocus value={val} placeholder={`Nom de la ${cfg.label.toLowerCase()}…`}
        onChange={e => setVal(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter" && val.trim()) onSave(val.trim(), parentId); if (e.key === "Escape") onCancel(); }}
        style={{ flex: 1, height: "32px", padding: "0 10px", fontSize: "13px", color: t.text, background: t.surface, border: `1px solid ${t.line}`, borderRadius: "4px", outline: "none" }}
      />
      <button onClick={onCancel} disabled={busy} style={cancelBtnStyle(t)}><X size={12} /></button>
      <button onClick={() => val.trim() && onSave(val.trim(), parentId)} disabled={busy || !val.trim()} style={confirmBtnStyle(busy || !val.trim(), t)}>
        <Check size={12} />
      </button>
    </div>
  );
}

// ─── Row state ────────────────────────────────────────────────────────────────
interface RowState { expanded: boolean; busy: boolean; mode: "idle" | "edit" | "confirm-delete" | "add-child"; }
function defaultState(): RowState { return { expanded: false, busy: false, mode: "idle" }; }

// Column layout constants
const ROOT_GRID   = "5% 25% 40% 15% 15%";

// ─── Tree row ─────────────────────────────────────────────────────────────────
function CategoryRow({ node, state, onToggle, onEdit, onDelete, onAddChild, onImageChange, onDescriptionSaved, t, isMobile }: {
  node: CategoryNode; state: RowState;
  onToggle: () => void; onEdit: () => void; onDelete: () => void; onAddChild: () => void;
  onImageChange: (id: number, url: string | null) => void;
  onDescriptionSaved: (id: number, description: string | null) => void;
  t: ReturnType<typeof useTheme>["t"];
  isMobile: boolean;
}) {
  const INDENT      = [0, 48, 76];
  const indent      = INDENT[node.depth] ?? 76;
  const hasChildren = node.children.length > 0;
  const canAddChild = node.depth < 2;
  const isRoot      = node.depth === 0;

  if (isMobile) {
    // Mobile: compact stacked row
    return (
      <div style={{
        display: "flex", alignItems: "flex-start", gap: "10px",
        padding: `12px 14px 12px ${14 + node.depth * 16}px`,
        opacity: state.busy ? 0.4 : 1,
        transition: "background 0.1s",
      }}
        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = t.bg}
        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
      >
        {/* Expand toggle */}
        {hasChildren ? (
          <button onClick={onToggle} style={{
            width: "20px", height: "20px", flexShrink: 0, marginTop: "2px",
            display: "flex", alignItems: "center", justifyContent: "center",
            background: "none", border: "none", color: t.muted, cursor: "pointer", borderRadius: "4px",
          }}>
            {state.expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
          </button>
        ) : <span style={{ width: "20px", flexShrink: 0 }} />}

        {/* Image — root only on mobile */}
        {isRoot && (
          <div style={{ paddingTop: "1px", flexShrink: 0 }}>
            <CategoryImageCell node={node} t={t} onImageChange={onImageChange} size={36} />
          </div>
        )}

        {/* Content */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
            <span style={{ fontSize: "13px", fontWeight: isRoot ? 600 : 400, color: t.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {node.name}
            </span>
            <DepthBadge depth={node.depth} t={t} />
          </div>

          {/* Description — root only on mobile, collapsed */}
          {isRoot && node.description && (
            <p style={{ margin: "4px 0 0", fontSize: "11px", color: t.muted, lineHeight: 1.45,
              display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
              {node.description}
            </p>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: "flex", gap: "4px", flexShrink: 0 }}>
          {canAddChild && (
            <ActionBtn title="Ajouter enfant" onClick={onAddChild} disabled={state.busy} t={t} variant="neutral">
              <Plus size={12} />
            </ActionBtn>
          )}
          <ActionBtn title="Renommer" onClick={onEdit} disabled={state.busy} t={t} variant="neutral">
            <Pencil size={12} />
          </ActionBtn>
          <ActionBtn title="Supprimer" onClick={onDelete} disabled={state.busy} t={t} variant="danger">
            <Trash2 size={12} />
          </ActionBtn>
        </div>
      </div>
    );
  }

  // Desktop: original grid layout
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: isRoot ? ROOT_GRID : "1fr 15% 15%",
        padding: `0 20px 0 ${isRoot ? 20 : 20 + indent}px`,
        minHeight: isRoot ? "72px" : "52px",
        alignItems: isRoot ? "flex-start" : "center",
        paddingTop:    isRoot ? "14px" : "0",
        paddingBottom: isRoot ? "14px" : "0",
        transition: "background 0.1s", opacity: state.busy ? 0.4 : 1,
      }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = t.bg}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
    >
      {isRoot && (
        <div style={{ paddingTop: "2px" }}>
          <CategoryImageCell node={node} t={t} onImageChange={onImageChange} size={44} />
        </div>
      )}

      <div style={{
        display: "flex", alignItems: "center", gap: "6px", minWidth: 0,
        paddingLeft: isRoot ? "8px" : `${indent}px`,
        paddingTop: isRoot ? "2px" : "0",
      }}>
        {hasChildren ? (
          <button onClick={onToggle} style={{
            width: "18px", height: "18px", flexShrink: 0,
            display: "flex", alignItems: "center", justifyContent: "center",
            background: "none", border: "none", color: t.muted, cursor: "pointer", borderRadius: "4px",
          }}>
            {state.expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
          </button>
        ) : <span style={{ width: "18px", flexShrink: 0 }} />}
        <span style={{ fontSize: "13px", fontWeight: isRoot ? 600 : 400, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {node.name}
        </span>
      </div>

      {isRoot && (
        <div style={{ paddingRight: "12px" }}>
          <DescriptionCell node={node} t={t} onSaved={onDescriptionSaved} />
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", paddingTop: isRoot ? "2px" : "0" }}>
        <DepthBadge depth={node.depth} t={t} />
      </div>

      <div style={{ display: "flex", gap: "4px", justifyContent: "flex-end", alignItems: "center", paddingTop: isRoot ? "2px" : "0" }}>
        {canAddChild && (
          <ActionBtn title="Ajouter enfant" onClick={onAddChild} disabled={state.busy} t={t} variant="neutral">
            <Plus size={12} />
          </ActionBtn>
        )}
        <ActionBtn title="Renommer" onClick={onEdit} disabled={state.busy} t={t} variant="neutral">
          <Pencil size={12} />
        </ActionBtn>
        <ActionBtn title="Supprimer" onClick={onDelete} disabled={state.busy} t={t} variant="danger">
          <Trash2 size={12} />
        </ActionBtn>
      </div>
    </div>
  );
}

// ─── Add root form ────────────────────────────────────────────────────────────
function AddRootForm({ onSave, onCancel, busy, t }: {
  onSave: (name: string) => void; onCancel: () => void; busy: boolean; t: ReturnType<typeof useTheme>["t"];
}) {
  const [val, setVal] = useState("");
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "10px 20px", borderTop: `1px solid ${t.line}`, background: t.bg }}>
      <input autoFocus value={val} placeholder="Nom de la nouvelle catégorie…"
        onChange={e => setVal(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter" && val.trim()) onSave(val.trim()); if (e.key === "Escape") onCancel(); }}
        style={{ flex: 1, height: "34px", padding: "0 10px", fontSize: "13px", color: t.text, background: t.surface, border: `1px solid ${t.line}`, borderRadius: "4px", outline: "none" }}
      />
      <button onClick={onCancel} disabled={busy} style={cancelBtnStyle(t)}><X size={12} /></button>
      <button onClick={() => val.trim() && onSave(val.trim())} disabled={busy || !val.trim()} style={confirmBtnStyle(busy || !val.trim(), t)}>
        <Check size={12} />
      </button>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function CategoriesPage() {
  const { t } = useTheme();
  const isMobile = useIsMobile();

  const [tree,        setTree]        = useState<CategoryNode[]>([]);
  const [flat,        setFlat]        = useState<Category[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [rowStates,   setRowStates]   = useState<Record<number, RowState>>({});
  const [showAddRoot, setShowAddRoot] = useState(false);
  const [addRootBusy, setAddRootBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [treeRes, flatRes] = await Promise.all([
        api.get<{ data: CategoryNode[] }>("/api/categories/tree"),
        api.get<{ data: Category[] }>("/api/categories"),
      ]);
      setTree(treeRes.data);
      setFlat(flatRes.data);
      setRowStates(prev => {
        const next: Record<number, RowState> = {};
        for (const c of flatRes.data) next[c.id] = { ...defaultState(), expanded: prev[c.id]?.expanded ?? false };
        return next;
      });
    } catch { setTree([]); } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  function patchState(id: number, patch: Partial<RowState>) {
    setRowStates(prev => ({ ...prev, [id]: { ...(prev[id] ?? defaultState()), ...patch } }));
  }

  function handleImageChange(id: number, url: string | null) {
    setTree(prev => patchImageInTree(prev, id, url));
    setFlat(prev => prev.map(c => c.id === id ? { ...c, image: url } : c));
  }

  function handleDescriptionSaved(id: number, description: string | null) {
    setTree(prev => patchDescriptionInTree(prev, id, description));
    setFlat(prev => prev.map(c => c.id === id ? { ...c, description } : c));
  }

  async function handleCreate(name: string, parentId: number | null = null) {
    if (parentId !== null) patchState(parentId, { busy: true });
    else setAddRootBusy(true);
    try {
      await api.post("/api/categories", { name, parentId });
      await load();
      if (parentId !== null) patchState(parentId, { mode: "idle", busy: false, expanded: true });
      else { setShowAddRoot(false); setAddRootBusy(false); }
    } catch {
      if (parentId !== null) patchState(parentId, { busy: false });
      else setAddRootBusy(false);
    }
  }

  async function handleRename(id: number, name: string) {
    patchState(id, { busy: true });
    try { await api.put(`/api/categories/${id}`, { name }); await load(); patchState(id, { mode: "idle", busy: false }); }
    catch { patchState(id, { busy: false }); }
  }

  async function handleDelete(id: number) {
    patchState(id, { busy: true, mode: "idle" });
    try { await api.delete(`/api/categories/${id}`); await load(); }
    catch { patchState(id, { busy: false }); }
  }

  function flattenVisible(nodes: CategoryNode[]): CategoryNode[] {
    const result: CategoryNode[] = [];
    for (const node of nodes) {
      result.push(node);
      if ((rowStates[node.id]?.expanded !== false) && node.children.length > 0)
        result.push(...flattenVisible(node.children));
    }
    return result;
  }

  const visibleRows = flattenVisible(tree);
  const total       = flat.length;
  const rootCount   = flat.filter(c => c.depth === 0).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>

      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: "16px" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 700, color: t.text, letterSpacing: "-0.03em" }}>Catégories</h1>
          <p style={{ margin: "3px 0 0", fontSize: "13px", color: t.muted }}>
            {loading ? "Chargement…" : `${rootCount} catégorie${rootCount !== 1 ? "s" : ""} · ${total} au total`}
          </p>
        </div>
        <button
          onClick={() => setShowAddRoot(v => !v)}
          style={{ display: "flex", alignItems: "center", gap: "6px", height: isMobile ? "38px" : "34px", padding: "0 14px", borderRadius: "4px", border: `1px solid ${t.line}`, background: t.text, color: t.surface, fontSize: "13px", fontWeight: 500, cursor: "pointer", flexShrink: 0 }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = "0.85"}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = "1"}
        >
          <Plus size={14} /> {isMobile ? "Nouveau" : "Nouvelle catégorie"}
        </button>
      </div>

      <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: "4px", overflow: "hidden" }}>

        {/* Column headers — desktop only */}
        {!isMobile && (
          <div style={{
            display: "grid", gridTemplateColumns: ROOT_GRID,
            padding: "0 20px", height: "36px", alignItems: "center",
            borderBottom: `1px solid ${t.line}`, background: t.bg,
          }}>
            {["Image", "Nom", "Description", "Niveau", ""].map((h, i) => (
              <span key={i} style={{ fontSize: "10px", fontWeight: 600, color: t.muted, letterSpacing: "0.08em", textTransform: "uppercase", opacity: 0.7, paddingLeft: i === 1 ? "8px" : "0" }}>
                {h}
              </span>
            ))}
          </div>
        )}

        {/* Mobile mini-header */}
        {isMobile && (
          <div style={{ padding: "0 14px", height: "32px", display: "flex", alignItems: "center", borderBottom: `1px solid ${t.line}`, background: t.bg }}>
            <span style={{ fontSize: "10px", fontWeight: 600, color: t.muted, letterSpacing: "0.08em", textTransform: "uppercase", opacity: 0.7 }}>
              {loading ? "Chargement…" : `${visibleRows.length} entrée${visibleRows.length !== 1 ? "s" : ""}`}
            </span>
          </div>
        )}

        {loading ? (
          <div style={{ padding: "60px 20px", textAlign: "center", fontSize: "13px", color: t.muted }}>Chargement…</div>
        ) : visibleRows.length === 0 ? (
          <div style={{ padding: "60px 20px", textAlign: "center" }}>
            <p style={{ margin: 0, fontSize: "14px", fontWeight: 500, color: t.text }}>Aucune catégorie</p>
            <p style={{ margin: "4px 0 0", fontSize: "12px", color: t.muted }}>Créez votre première catégorie avec le bouton ci-dessus.</p>
          </div>
        ) : (
          visibleRows.map((node, i) => {
            const s         = rowStates[node.id] ?? defaultState();
            const isLast    = i === visibleRows.length - 1 && !showAddRoot;
            const borderBottom = isLast ? "none" : `1px solid ${t.line}`;

            if (s.mode === "edit") return (
              <div key={node.id} style={{ borderBottom }}>
                <EditRow initial={node.name} onSave={name => handleRename(node.id, name)} onCancel={() => patchState(node.id, { mode: "idle" })} busy={s.busy} t={t} />
              </div>
            );

            if (s.mode === "confirm-delete") return (
              <div key={node.id} style={{ borderBottom }}>
                <ConfirmRow name={node.name} onConfirm={() => handleDelete(node.id)} onCancel={() => patchState(node.id, { mode: "idle" })} busy={s.busy} t={t} />
              </div>
            );

            return (
              <div key={node.id} style={{ borderBottom }}>
                <CategoryRow
                  node={node} state={s}
                  onToggle={() => patchState(node.id, { expanded: !s.expanded })}
                  onEdit={() => patchState(node.id, { mode: "edit" })}
                  onDelete={() => patchState(node.id, { mode: "confirm-delete" })}
                  onAddChild={() => patchState(node.id, { mode: "add-child", expanded: true })}
                  onImageChange={handleImageChange}
                  onDescriptionSaved={handleDescriptionSaved}
                  t={t}
                  isMobile={isMobile}
                />
                {s.mode === "add-child" && (
                  <AddChildRow parentId={node.id} depth={node.depth + 1} onSave={handleCreate} onCancel={() => patchState(node.id, { mode: "idle" })} busy={s.busy} t={t} />
                )}
              </div>
            );
          })
        )}

        {showAddRoot && (
          <AddRootForm onSave={name => handleCreate(name, null)} onCancel={() => setShowAddRoot(false)} busy={addRootBusy} t={t} />
        )}
      </div>
    </div>
  );
}

function patchImageInTree(nodes: CategoryNode[], id: number, url: string | null): CategoryNode[] {
  return nodes.map(n => ({ ...n, image: n.id === id ? url : n.image, children: patchImageInTree(n.children, id, url) }));
}

function patchDescriptionInTree(nodes: CategoryNode[], id: number, description: string | null): CategoryNode[] {
  return nodes.map(n => ({ ...n, description: n.id === id ? description : n.description, children: patchDescriptionInTree(n.children, id, description) }));
}

function ActionBtn({ children, title, onClick, disabled, t, variant }: {
  children: React.ReactNode; title: string; onClick: () => void;
  disabled: boolean; t: ReturnType<typeof useTheme>["t"]; variant: "neutral" | "danger";
}) {
  const danger = variant === "danger";
  return (
    <button onClick={onClick} disabled={disabled} title={title} style={{
      width: "28px", height: "28px", borderRadius: "4px",
      border: `1px solid ${danger ? "#fecaca" : t.line}`, background: "transparent",
      color: danger ? "#dc2626" : t.muted,
      cursor: disabled ? "not-allowed" : "pointer",
      display: "flex", alignItems: "center", justifyContent: "center",
      transition: "background 0.1s, color 0.1s", flexShrink: 0,
    }}
      onMouseEnter={e => { if (disabled) return; (e.currentTarget as HTMLElement).style.background = danger ? "rgba(220,38,38,0.08)" : t.bg2; if (!danger) (e.currentTarget as HTMLElement).style.color = t.text; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "transparent"; (e.currentTarget as HTMLElement).style.color = danger ? "#dc2626" : t.muted; }}
    >
      {children}
    </button>
  );
}

function cancelBtnStyle(t: ReturnType<typeof useTheme>["t"]): React.CSSProperties {
  return { display: "flex", alignItems: "center", gap: "5px", height: "28px", padding: "0 12px", borderRadius: "4px", border: `1px solid ${t.line}`, background: t.surface, color: t.muted, fontSize: "12px", fontWeight: 500, cursor: "pointer" };
}

function confirmBtnStyle(disabled: boolean, t: ReturnType<typeof useTheme>["t"]): React.CSSProperties {
  return { display: "flex", alignItems: "center", gap: "5px", height: "28px", padding: "0 12px", borderRadius: "4px", border: `1px solid ${t.line}`, background: t.text, color: t.surface, fontSize: "12px", fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.45 : 1 };
}