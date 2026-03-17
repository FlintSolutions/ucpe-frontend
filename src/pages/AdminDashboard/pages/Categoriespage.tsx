import { useState, useEffect, useCallback } from "react";
import { useTheme } from "../../../context/ThemeContext";
import { api } from "../../../services/api";
import {
    Plus, Trash2, Pencil, X, Check, ChevronRight,
    ChevronDown, Tag, Layers, FolderOpen,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Category {
    id: number;
    name: string;
    slug: string;
    parentId: number | null;
    depth: number;
}

interface CategoryNode extends Category {
    children: CategoryNode[];
}


// ─── Depth config ─────────────────────────────────────────────────────────────
const DEPTH_CONFIG = [
    { label: "Catégorie",      icon: <Tag size={13} />,    indent: 0  },
    { label: "Sous-catégorie", icon: <Layers size={13} />, indent: 20 },
    { label: "Niveau 3",       icon: <FolderOpen size={13}/>, indent: 40 },
];

// ─── Badge ────────────────────────────────────────────────────────────────────
function DepthBadge({ depth, t }: { depth: number; t: ReturnType<typeof useTheme>["t"] }) {
    const cfg = DEPTH_CONFIG[depth] ?? DEPTH_CONFIG[2];
    const colors = [
        { bg: t.bg2, color: t.text, border: t.line },
        { bg: t.bg2, color: t.muted, border: t.line },
        { bg: t.bg2, color: t.muted, border: t.line },
    ];
    const c = colors[depth] ?? colors[2];
    return (
        <span style={{
            display: "inline-flex", alignItems: "center", gap: "4px",
            height: "20px", padding: "0 8px", borderRadius: "5px",
            fontSize: "10px", fontWeight: 600, letterSpacing: "0.04em",
            textTransform: "uppercase", whiteSpace: "nowrap",
            background: c.bg, color: c.color, border: `1px solid ${c.border}`,
        }}>
            {cfg.icon}
            {cfg.label}
        </span>
    );
}

// ─── Inline editor row ────────────────────────────────────────────────────────
function EditRow({
    initial,
    onSave,
    onCancel,
    busy,
    t,
}: {
    initial: string;
    onSave: (name: string) => void;
    onCancel: () => void;
    busy: boolean;
    t: ReturnType<typeof useTheme>["t"];
}) {
    const [val, setVal] = useState(initial);
    return (
        <div style={{
            display: "flex", alignItems: "center", gap: "8px",
            padding: "0 20px", height: "52px",
            background: t.bg,
            borderLeft: `3px solid ${t.text}`,
        }}>
            <input
                autoFocus
                value={val}
                onChange={e => setVal(e.target.value)}
                onKeyDown={e => {
                    if (e.key === "Enter" && val.trim()) onSave(val.trim());
                    if (e.key === "Escape") onCancel();
                }}
                style={{
                    flex: 1, height: "32px", padding: "0 10px",
                    fontSize: "13px", color: t.text,
                    background: t.surface, border: `1px solid ${t.line}`,
                    borderRadius: "8px", outline: "none", fontFamily: "inherit",
                }}
            />
            <button onClick={onCancel} disabled={busy} style={cancelBtnStyle(t)}>
                <X size={12} /> Annuler
            </button>
            <button
                onClick={() => val.trim() && onSave(val.trim())}
                disabled={busy || !val.trim()}
                style={confirmBtnStyle(busy || !val.trim(), t)}
            >
                <Check size={12} /> Enregistrer
            </button>
        </div>
    );
}

// ─── Confirm row ──────────────────────────────────────────────────────────────
function ConfirmRow({
    name,
    onConfirm,
    onCancel,
    busy,
    t,
}: {
    name: string;
    onConfirm: () => void;
    onCancel: () => void;
    busy: boolean;
    t: ReturnType<typeof useTheme>["t"];
}) {
    return (
        <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "0 20px", height: "52px",
            background: "rgba(220,38,38,0.08)",
            borderLeft: "3px solid #dc2626",
        }}>
            <span style={{ fontSize: "12px", color: "#ef4444", fontWeight: 500 }}>
                Supprimer « {name} » ? Cette action est irréversible.
            </span>
            <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                <button onClick={onCancel} disabled={busy} style={cancelBtnStyle(t)}>
                    <X size={12} /> Annuler
                </button>
                <button
                    onClick={onConfirm} disabled={busy}
                    style={{
                        display: "flex", alignItems: "center", gap: "5px",
                        height: "28px", padding: "0 12px", borderRadius: "7px",
                        border: "1px solid #fecaca",
                        background: "#dc2626", color: "#fff",
                        fontSize: "12px", fontWeight: 600,
                        cursor: busy ? "not-allowed" : "pointer",
                        fontFamily: "inherit", opacity: busy ? 0.6 : 1,
                    }}
                >
                    <Trash2 size={12} /> Supprimer
                </button>
            </div>
        </div>
    );
}

// ─── Add child row ────────────────────────────────────────────────────────────
function AddChildRow({
    parentId,
    depth,
    onSave,
    onCancel,
    busy,
    t,
}: {
    parentId: number;
    depth: number;
    onSave: (name: string, parentId: number) => void;
    onCancel: () => void;
    busy: boolean;
    t: ReturnType<typeof useTheme>["t"];
}) {
    const [val, setVal] = useState("");
    const cfg = DEPTH_CONFIG[depth] ?? DEPTH_CONFIG[2];
    return (
        <div style={{
            display: "flex", alignItems: "center", gap: "8px",
            padding: `0 20px 0 ${20 + (depth) * 20}px`, height: "52px",
            background: t.bg,
            borderLeft: `3px solid ${t.muted}`,
        }}>
            <span style={{ fontSize: "10px", color: t.muted, flexShrink: 0 }}>
                {cfg.label}
            </span>
            <input
                autoFocus
                value={val}
                placeholder={`Nom de la ${cfg.label.toLowerCase()}…`}
                onChange={e => setVal(e.target.value)}
                onKeyDown={e => {
                    if (e.key === "Enter" && val.trim()) onSave(val.trim(), parentId);
                    if (e.key === "Escape") onCancel();
                }}
                style={{
                    flex: 1, height: "32px", padding: "0 10px",
                    fontSize: "13px", color: t.text,
                    background: t.surface, border: `1px solid ${t.line}`,
                    borderRadius: "8px", outline: "none", fontFamily: "inherit",
                }}
            />
            <button onClick={onCancel} disabled={busy} style={cancelBtnStyle(t)}>
                <X size={12} />
            </button>
            <button
                onClick={() => val.trim() && onSave(val.trim(), parentId)}
                disabled={busy || !val.trim()}
                style={confirmBtnStyle(busy || !val.trim(), t)}
            >
                <Check size={12} />
            </button>
        </div>
    );
}

// ─── Tree row ─────────────────────────────────────────────────────────────────
function CategoryRow({
    node,
    state,
    onToggle,
    onEdit,
    onDelete,
    onAddChild,
    t,
}: {
    node: CategoryNode;
    state: RowState;
    onToggle: () => void;
    onEdit: () => void;
    onDelete: () => void;
    onAddChild: () => void;
    t: ReturnType<typeof useTheme>["t"];
}) {
    const INDENT = [20, 48, 76];
    const indent = INDENT[node.depth] ?? 76;
    const hasChildren = node.children.length > 0;
    const canAddChild = node.depth < 2;

    return (
        <div
            style={{
                display: "grid",
                gridTemplateColumns: "1fr 160px 80px",
                padding: `0 20px 0 ${20 + indent}px`,
                height: "52px", alignItems: "center",
                transition: "background 0.1s",
                opacity: state.busy ? 0.4 : 1,
            }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = t.bg}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
        >
            {/* Name + expand toggle */}
            <div style={{ display: "flex", alignItems: "center", gap: "6px", minWidth: 0 }}>
                {hasChildren ? (
                    <button
                        onClick={onToggle}
                        style={{
                            width: "18px", height: "18px", flexShrink: 0,
                            display: "flex", alignItems: "center", justifyContent: "center",
                            background: "none", border: "none",
                            color: t.muted, cursor: "pointer", borderRadius: "4px",
                            transition: "background 0.1s",
                        }}
                    >
                        {state.expanded
                            ? <ChevronDown size={13} />
                            : <ChevronRight size={13} />}
                    </button>
                ) : (
                    <span style={{ width: "18px", flexShrink: 0 }} />
                )}
                <span style={{
                    fontSize: "13px", fontWeight: node.depth === 0 ? 600 : 400,
                    color: t.text, whiteSpace: "nowrap",
                    overflow: "hidden", textOverflow: "ellipsis",
                }}>
                    {node.name}
                </span>
            </div>

            {/* Depth badge */}
            <div><DepthBadge depth={node.depth} t={t} /></div>

            {/* Actions */}
            <div style={{ display: "flex", gap: "4px", justifyContent: "flex-end" }}>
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

// ─── Row state per category id ────────────────────────────────────────────────
interface RowState {
    expanded: boolean;
    busy:     boolean;
    mode:     "idle" | "edit" | "confirm-delete" | "add-child";
}

function defaultState(): RowState {
    return { expanded: false, busy: false, mode: "idle" };
}

// ─── Add root form ────────────────────────────────────────────────────────────
function AddRootForm({ onSave, onCancel, busy, t }: {
    onSave: (name: string) => void;
    onCancel: () => void;
    busy: boolean;
    t: ReturnType<typeof useTheme>["t"];
}) {
    const [val, setVal] = useState("");
    return (
        <div style={{
            display: "flex", alignItems: "center", gap: "8px",
            padding: "10px 20px",
            borderTop: `1px solid ${t.line}`,
            background: t.bg,
        }}>
            <input
                autoFocus
                value={val}
                placeholder="Nom de la nouvelle catégorie…"
                onChange={e => setVal(e.target.value)}
                onKeyDown={e => {
                    if (e.key === "Enter" && val.trim()) onSave(val.trim());
                    if (e.key === "Escape") onCancel();
                }}
                style={{
                    flex: 1, height: "34px", padding: "0 10px",
                    fontSize: "13px", color: t.text,
                    background: t.surface, border: `1px solid ${t.line}`,
                    borderRadius: "8px", outline: "none", fontFamily: "inherit",
                }}
            />
            <button onClick={onCancel} disabled={busy} style={cancelBtnStyle(t)}>
                <X size={12} /> Annuler
            </button>
            <button
                onClick={() => val.trim() && onSave(val.trim())}
                disabled={busy || !val.trim()}
                style={confirmBtnStyle(busy || !val.trim(), t)}
            >
                <Check size={12} /> Créer
            </button>
        </div>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function CategoriesPage() {
    const { t } = useTheme();

    const [tree, setTree]       = useState<CategoryNode[]>([]);
    const [flat, setFlat]       = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [rowStates, setRowStates] = useState<Record<number, RowState>>({});
    const [showAddRoot, setShowAddRoot] = useState(false);
    const [addRootBusy, setAddRootBusy] = useState(false);

    // ── Fetch ──────────────────────────────────────────────────────────────────
    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [treeRes, flatRes] = await Promise.all([
                api.get<{ data: CategoryNode[] }>("/api/categories/tree"),
                api.get<{ data: Category[] }>("/api/categories"),
            ]);
            setTree(treeRes.data);
            setFlat(flatRes.data);
            // init row states preserving existing expanded flags
            setRowStates(prev => {
                const next: Record<number, RowState> = {};
                for (const c of flatRes.data) {
                    next[c.id] = { ...defaultState(), expanded: prev[c.id]?.expanded ?? false };
                }
                return next;
            });
        } catch {
            setTree([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    // ── State helpers ──────────────────────────────────────────────────────────
    function patchState(id: number, patch: Partial<RowState>) {
        setRowStates(prev => ({ ...prev, [id]: { ...(prev[id] ?? defaultState()), ...patch } }));
    }

    // ── CRUD ───────────────────────────────────────────────────────────────────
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
        try {
            await api.put(`/api/categories/${id}`, { name });
            await load();
            patchState(id, { mode: "idle", busy: false });
        } catch {
            patchState(id, { busy: false });
        }
    }

    async function handleDelete(id: number) {
        patchState(id, { busy: true, mode: "idle" });
        try {
            await api.delete(`/api/categories/${id}`);
            await load();
        } catch {
            patchState(id, { busy: false });
        }
    }

    // ── Flatten tree into ordered display rows ─────────────────────────────────
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    function flattenVisible(nodes: CategoryNode[], _parentExpanded = true): CategoryNode[] {
        const result: CategoryNode[] = [];
        for (const node of nodes) {
            result.push(node);
            const s = rowStates[node.id];
            if (s?.expanded !== false && node.children.length > 0) {
                result.push(...flattenVisible(node.children));
            }
        }
        return result;
    }

    const visibleRows = flattenVisible(tree);
    const total = flat.length;
    const rootCount = flat.filter(c => c.depth === 0).length;

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>

            {/* ── Header ── */}
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: "16px" }}>
                <div>
                    <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 700, color: t.text, letterSpacing: "-0.03em" }}>
                        Catégories
                    </h1>
                    <p style={{ margin: "3px 0 0", fontSize: "13px", color: t.muted }}>
                        {loading ? "Chargement…" : `${rootCount} catégorie${rootCount !== 1 ? "s" : ""} · ${total} au total`}
                    </p>
                </div>

                <button
                    onClick={() => setShowAddRoot(v => !v)}
                    style={{
                        display: "flex", alignItems: "center", gap: "6px",
                        height: "34px", padding: "0 14px", borderRadius: "8px",
                        border: `1px solid ${t.line}`, background: t.text,
                        color: t.surface, fontSize: "13px", fontWeight: 500,
                        cursor: "pointer", fontFamily: "inherit",
                        transition: "opacity 0.1s",
                        flexShrink: 0,
                    }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = "0.85"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = "1"}
                >
                    <Plus size={14} /> Nouvelle catégorie
                </button>
            </div>

            {/* ── Table ── */}
            <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: "12px", overflow: "hidden" }}>

                {/* Column headers */}
                <div style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 160px 80px",
                    padding: "0 20px", height: "36px", alignItems: "center",
                    borderBottom: `1px solid ${t.line}`, background: t.bg,
                }}>
                    {["Nom", "Niveau", ""].map((h, i) => (
                        <span key={i} style={{
                            fontSize: "10px", fontWeight: 600, color: t.muted,
                            letterSpacing: "0.08em", textTransform: "uppercase", opacity: 0.7,
                        }}>
                            {h}
                        </span>
                    ))}
                </div>

                {/* Body */}
                {loading ? (
                    <div style={{ padding: "60px 20px", textAlign: "center", fontSize: "13px", color: t.muted }}>
                        Chargement…
                    </div>
                ) : visibleRows.length === 0 ? (
                    <div style={{ padding: "60px 20px", textAlign: "center" }}>
                        <p style={{ margin: 0, fontSize: "14px", fontWeight: 500, color: t.text }}>Aucune catégorie</p>
                        <p style={{ margin: "4px 0 0", fontSize: "12px", color: t.muted }}>
                            Créez votre première catégorie avec le bouton ci-dessus.
                        </p>
                    </div>
                ) : (
                    visibleRows.map((node, i) => {
                        const s = rowStates[node.id] ?? defaultState();
                        const isLast = i === visibleRows.length - 1 && !showAddRoot;
                        const borderBottom = isLast ? "none" : `1px solid ${t.line}`;

                        // ── Edit mode ──
                        if (s.mode === "edit") {
                            return (
                                <div key={node.id} style={{ borderBottom }}>
                                    <EditRow
                                        initial={node.name}
                                        onSave={name => handleRename(node.id, name)}
                                        onCancel={() => patchState(node.id, { mode: "idle" })}
                                        busy={s.busy}
                                        t={t}
                                    />
                                </div>
                            );
                        }

                        // ── Delete confirm ──
                        if (s.mode === "confirm-delete") {
                            return (
                                <div key={node.id} style={{ borderBottom }}>
                                    <ConfirmRow
                                        name={node.name}
                                        onConfirm={() => handleDelete(node.id)}
                                        onCancel={() => patchState(node.id, { mode: "idle" })}
                                        busy={s.busy}
                                        t={t}
                                    />
                                </div>
                            );
                        }

                        // ── Normal row ──
                        return (
                            <div key={node.id} style={{ borderBottom }}>
                                <CategoryRow
                                    node={node}
                                    state={s}
                                    onToggle={() => patchState(node.id, { expanded: !s.expanded })}
                                    onEdit={() => patchState(node.id, { mode: "edit" })}
                                    onDelete={() => patchState(node.id, { mode: "confirm-delete" })}
                                    onAddChild={() => patchState(node.id, { mode: "add-child", expanded: true })}
                                    t={t}
                                />
                                {/* Add child row appears just below its parent */}
                                {s.mode === "add-child" && (
                                    <AddChildRow
                                        parentId={node.id}
                                        depth={node.depth + 1}
                                        onSave={handleCreate}
                                        onCancel={() => patchState(node.id, { mode: "idle" })}
                                        busy={s.busy}
                                        t={t}
                                    />
                                )}
                            </div>
                        );
                    })
                )}

                {/* Add root form at bottom */}
                {showAddRoot && (
                    <AddRootForm
                        onSave={name => handleCreate(name, null)}
                        onCancel={() => setShowAddRoot(false)}
                        busy={addRootBusy}
                        t={t}
                    />
                )}
            </div>
        </div>
    );
}

// ─── ActionBtn ────────────────────────────────────────────────────────────────
function ActionBtn({ children, title, onClick, disabled, t, variant }: {
    children: React.ReactNode;
    title: string;
    onClick: () => void;
    disabled: boolean;
    t: ReturnType<typeof useTheme>["t"];
    variant: "neutral" | "danger";
}) {
    const danger = variant === "danger";
    return (
        <button onClick={onClick} disabled={disabled} title={title} style={{
            width: "28px", height: "28px", borderRadius: "7px",
            border: `1px solid ${danger ? "#fecaca" : t.line}`,
            background: "transparent",
            color: danger ? "#dc2626" : t.muted,
            cursor: disabled ? "not-allowed" : "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "background 0.1s, color 0.1s", flexShrink: 0,
        }}
            onMouseEnter={e => {
                if (disabled) return;
                (e.currentTarget as HTMLElement).style.background = danger ? "rgba(220,38,38,0.08)" : t.bg2;
                if (!danger) (e.currentTarget as HTMLElement).style.color = t.text;
            }}
            onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.background = "transparent";
                (e.currentTarget as HTMLElement).style.color = danger ? "#dc2626" : t.muted;
            }}
        >
            {children}
        </button>
    );
}

// ─── Button style helpers ─────────────────────────────────────────────────────
function cancelBtnStyle(t: ReturnType<typeof useTheme>["t"]): React.CSSProperties {
    return {
        display: "flex", alignItems: "center", gap: "5px",
        height: "28px", padding: "0 12px", borderRadius: "7px",
        border: `1px solid ${t.line}`, background: t.surface,
        color: t.muted, fontSize: "12px", fontWeight: 500,
        cursor: "pointer", fontFamily: "inherit",
    };
}

function confirmBtnStyle(disabled: boolean, t: ReturnType<typeof useTheme>["t"]): React.CSSProperties {
    return {
        display: "flex", alignItems: "center", gap: "5px",
        height: "28px", padding: "0 12px", borderRadius: "7px",
        border: `1px solid ${t.line}`, background: t.text,
        color: t.surface, fontSize: "12px", fontWeight: 600,
        cursor: disabled ? "not-allowed" : "pointer",
        fontFamily: "inherit", opacity: disabled ? 0.45 : 1,
    };
}