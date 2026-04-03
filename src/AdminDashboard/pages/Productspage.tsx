/* eslint-disable @typescript-eslint/no-unused-expressions */
import { useState, useEffect, useRef, useCallback } from "react";
import { useTheme } from "../../context/ThemeContext";
import { api } from "../../services/api";
import {
    Search, LayoutGrid, List, Trash2, X, Check,
    Package, Tag, ChevronLeft, ChevronRight,
    ToggleLeft, ToggleRight, Percent, Plus, ArrowLeft,
    ImagePlus, Loader2, Link2, ChevronDown,
    Pencil, Eye, EyeOff, Euro, FileText, ScanEye,
    Share2, Heart, ShoppingCart, Tag as TagIcon,
    Minus,
} from "lucide-react";

interface CategoryNode {
    id: number;
    name: string;
    slug: string;
    sub: CategoryNode | null;
}

interface RawProduct {
    id: number;
    title: string;
    slug: string;
    reference: string | null;
    description: string | null;
    price: string | number | null;
    originalPrice: string | number | null;
    discountPercent: string | number;
    discountEuro: string | number | null;
    images: string[] | string;
    inStock: number | boolean;
    isForSell: number | boolean;
    isHidden: number | boolean;
    ficheTechnique: string | null;
    categoryId: number | null;
    category: CategoryNode | null;
    dimensions: Record<string, string> | string | null;
    isInVariant: number | boolean;
    variantId: string | null;
    variantImages: string[];
    createdAt: string;
}

interface Product {
    id: number;
    title: string;
    slug: string;
    reference: string | null;
    description: string | null;
    price: number | null;
    originalPrice: number | null;
    discountPercent: number;
    discountEuro: number | null;
    images: string[];
    variantImages: string[];
    inStock: boolean;
    isForSell: boolean;
    isHidden: boolean;
    ficheTechnique: string | null;
    categoryId: number | null;
    category: CategoryNode | null;
    dimensions: Record<string, string> | null;
    isInVariant: boolean;
    variantId: string | null;
    createdAt: string;
}

interface Pagination {
    page: number; pageSize: number; total: number; totalPages: number;
}

interface RawCategory {
    id: number;
    name: string;
    slug: string;
    children?: RawCategory[];
    sub?: RawCategory | null;
}

type ViewMode = "grid" | "list";
type RowMode = "idle" | "confirm-delete" | "set-discount";
type PageView = "list" | "create" | "edit" | "view";
type DiscountMode = "percent" | "euro";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const API_URL = (import.meta as any).env?.VITE_API_URL ?? "";

function withBase(src?: string): string | undefined {
    if (!src) return undefined;
    if (src.startsWith("http") || src.startsWith("blob:") || src.startsWith("data:")) return src;
    return `${API_URL}${src}`;
}

function normalise(raw: RawProduct): Product {
    return {
        id: raw.id,
        title: raw.title ?? "",
        slug: raw.slug ?? "",
        reference: raw.reference ?? null,
        price: raw.price != null ? parseFloat(String(raw.price)) : null,
        originalPrice: raw.originalPrice != null ? parseFloat(String(raw.originalPrice)) : null,
        discountPercent: raw.discountPercent != null ? parseInt(String(raw.discountPercent), 10) : 0,
        discountEuro: raw.discountEuro != null ? parseFloat(String(raw.discountEuro)) : null,
        images: Array.isArray(raw.images) ? raw.images
            : typeof raw.images === "string"
                ? (() => { try { return JSON.parse(raw.images as string); } catch { return []; } })()
                : [],
        variantImages: Array.isArray(raw.variantImages) ? raw.variantImages : [],
        inStock: Boolean(Number(raw.inStock)),
        isForSell: raw.isForSell !== undefined ? Boolean(Number(raw.isForSell)) : true,
        isHidden: Boolean(Number(raw.isHidden)),
        ficheTechnique: raw.ficheTechnique ?? null,
        categoryId: raw.categoryId ?? null,
        category: raw.category ?? null,
        description: raw.description ?? null,
        dimensions: raw.dimensions != null
            ? (typeof raw.dimensions === "string"
                ? (() => { try { return JSON.parse(raw.dimensions as string); } catch { return null; } })()
                : raw.dimensions as Record<string, string>)
            : null,
        isInVariant: Boolean(Number(raw.isInVariant)),
        variantId: raw.variantId ?? null,
        createdAt: raw.createdAt ?? "",
    };
}

function fmtPrice(p: number | null, showTTC = false) {
    if (p == null || isNaN(p)) return "—";
    const ttc = p * 1.2;
    if (showTTC) return `${p.toFixed(2)} € HT soit ${ttc.toFixed(2)} € TTC`;
    return `${p.toFixed(2)} € HT`;
}

function leafName(cat: CategoryNode | null) {
    if (!cat) return "—";
    let n = cat;
    while (n.sub) n = n.sub;
    return n.name;
}

function useIsMobile() {
    const [isMobile, setIsMobile] = useState(() =>
        typeof window !== "undefined" ? window.innerWidth < 768 : false
    );
    useEffect(() => {
        const handler = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener("resize", handler);
        return () => window.removeEventListener("resize", handler);
    }, []);
    return isMobile;
}

function Thumb({ src, size = 36 }: { src?: string; size?: number }) {
    const { t } = useTheme();
    const [err, setErr] = useState(false);
    const resolved = withBase(src);
    if (!resolved || err) return (
        <div style={{ width: size, height: size, borderRadius: "4px", background: t.bg2, border: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Package size={Math.round(size * 0.45)} color={t.muted} />
        </div>
    );
    return <img src={resolved} onError={() => setErr(true)} style={{ width: size, height: size, borderRadius: "4px", objectFit: "cover", flexShrink: 0, border: `1px solid ${t.line}`, display: "block" }} />;
}

function StockBadge({ inStock }: { inStock: boolean }) {
    const { theme } = useTheme();
    const d = theme === "dark";
    const s = inStock
        ? { bg: d ? "#0d1a12" : "#f0fdf4", color: d ? "#6ee7a0" : "#16a34a", border: d ? "#1a3326" : "#bbf7d0" }
        : { bg: d ? "#1f1010" : "#fef2f2", color: d ? "#f87171" : "#dc2626", border: d ? "#3d1515" : "#fecaca" };
    return (
        <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 8px", borderRadius: "4px", fontSize: "10px", fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", whiteSpace: "nowrap", background: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
            {inStock ? "En stock" : "Épuisé"}
        </span>
    );
}

function HiddenBadge() {
    return (
        <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", height: "20px", padding: "0 7px", borderRadius: "4px", fontSize: "10px", fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", whiteSpace: "nowrap", background: "rgba(234,179,8,0.12)", color: "#ca8a04", border: "1px solid rgba(234,179,8,0.3)" }}>
            <EyeOff size={9} /> Masqué
        </span>
    );
}

function Btn({ children, title, onClick, disabled, t, danger = false, accent = false, warning = false }: {
    children: React.ReactNode; title: string; onClick: () => void; disabled: boolean;
    t: ReturnType<typeof useTheme>["t"]; danger?: boolean; accent?: boolean; warning?: boolean;
}) {
    const color = danger ? "#dc2626" : warning ? "#ca8a04" : accent ? t.text : t.muted;
    const borderColor = danger ? "#fecaca" : warning ? "rgba(234,179,8,0.4)" : t.line;
    return (
        <button onClick={onClick} disabled={disabled} title={title}
            style={{ width: "28px", height: "28px", borderRadius: "4px", border: `1px solid ${borderColor}`, background: "transparent", color, cursor: disabled ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "background 0.1s, color 0.1s", flexShrink: 0 }}
            onMouseEnter={e => {
                if (disabled) return;
                const el = e.currentTarget as HTMLElement;
                if (danger) { el.style.background = "rgba(220,38,38,0.08)"; }
                else if (warning) { el.style.background = "rgba(234,179,8,0.1)"; }
                else { el.style.background = t.bg2; if (!accent) el.style.color = t.text; }
            }}
            onMouseLeave={e => {
                const el = e.currentTarget as HTMLElement;
                el.style.background = "transparent";
                el.style.color = color;
            }}
        >{children}</button>
    );
}

function DeleteBanner({ name, onConfirm, onCancel, busy, t }: {
    name: string; onConfirm: () => void; onCancel: () => void; busy: boolean;
    t: ReturnType<typeof useTheme>["t"];
}) {
    return (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 16px", height: "52px", background: "rgba(220,38,38,0.08)", borderLeft: "3px solid #dc2626" }}>
            <span style={{ fontSize: "12px", color: "#ef4444", fontWeight: 500, minWidth: 0, marginRight: "12px" }}>Supprimer « {name} » ? Cette action est irréversible.</span>
            <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                <button onClick={onCancel} disabled={busy} style={{ display: "flex", alignItems: "center", gap: "4px", height: "28px", padding: "0 10px", borderRadius: "4px", border: `1px solid ${t.line}`, background: t.surface, color: t.muted, fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}><X size={11} /> Annuler</button>
                <button onClick={onConfirm} disabled={busy} style={{ display: "flex", alignItems: "center", gap: "4px", height: "28px", padding: "0 10px", borderRadius: "4px", border: "none", background: "#dc2626", color: "#fff", fontSize: "12px", fontWeight: 600, cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.6 : 1 }}><Trash2 size={11} /> Supprimer</button>
            </div>
        </div>
    );
}

function DiscountBanner({ product, onSave, onCancel, busy, t }: {
    product: Product;
    onSave: (mode: DiscountMode, value: number) => void;
    onCancel: () => void;
    busy: boolean;
    t: ReturnType<typeof useTheme>["t"];
}) {
    const [mode, setMode] = useState<DiscountMode>("percent");
    const [val, setVal] = useState(String(product.discountPercent ?? 0));
    const base = product.originalPrice ?? product.price ?? 0;
    const n = Math.max(0, parseFloat(val) || 0);
    const cappedPct = Math.min(100, n);

    return (
        <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "0 16px", minHeight: "52px", background: t.bg, borderLeft: `3px solid ${t.text}`, flexWrap: "wrap" }}>
            <div style={{ display: "flex", borderRadius: "4px", border: `1px solid ${t.line}`, overflow: "hidden", flexShrink: 0 }}>
                {(["percent", "euro"] as DiscountMode[]).map(m => (
                    <button key={m} onClick={() => { setMode(m); setVal(m === "percent" ? String(product.discountPercent ?? 0) : String(product.discountEuro ?? 0)); }}
                        style={{ width: "28px", height: "26px", border: "none", background: mode === m ? t.text : "transparent", color: mode === m ? t.surface : t.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.1s" }}>
                        {m === "percent" ? <Percent size={11} /> : <Euro size={11} />}
                    </button>
                ))}
            </div>
            <span style={{ fontSize: "12px", color: t.muted, whiteSpace: "nowrap" }}>Remise :</span>
            <input autoFocus type="number" min={0} max={mode === "percent" ? 100 : undefined} value={val}
                onChange={e => setVal(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") onSave(mode, mode === "percent" ? cappedPct : n); if (e.key === "Escape") onCancel(); }}
                style={{ width: "72px", height: "30px", padding: "0 8px", fontSize: "13px", color: t.text, background: t.surface, border: `1px solid ${t.line}`, borderRadius: "4px", outline: "none", fontFamily: "inherit" }} />
            <span style={{ fontSize: "12px", color: t.muted }}>{mode === "percent" ? "%" : "€"}</span>
            <button type="button" onClick={() => setVal("0")} disabled={busy}
                style={{ display: "flex", alignItems: "center", gap: "4px", height: "28px", padding: "0 10px", borderRadius: "4px", border: `1px solid ${t.line}`, background: t.surface, color: t.muted, fontSize: "12px", cursor: busy ? "not-allowed" : "pointer", fontFamily: "inherit", opacity: busy ? 0.45 : 1, whiteSpace: "nowrap" }}>
                Réinitialisation
            </button>
            {n > 0 && base > 0 && (
                <span style={{ fontSize: "11px", color: t.muted }}>
                    → {mode === "percent" ? `${Math.max(0, base * (1 - cappedPct / 100)).toFixed(2)} €` : `${Math.max(0, base - n).toFixed(2)} €`}
                </span>
            )}
            <button onClick={onCancel} disabled={busy} style={{ display: "flex", alignItems: "center", gap: "4px", height: "28px", padding: "0 10px", borderRadius: "4px", border: `1px solid ${t.line}`, background: t.surface, color: t.muted, fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}>
                <X size={11} /> Annuler
            </button>
            <button onClick={() => onSave(mode, mode === "percent" ? cappedPct : n)} disabled={busy}
                style={{ display: "flex", alignItems: "center", gap: "4px", height: "28px", padding: "0 10px", borderRadius: "4px", border: `1px solid ${t.line}`, background: t.text, color: t.surface, fontSize: "12px", fontWeight: 600, cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.45 : 1 }}>
                <Check size={11} /> Appliquer
            </button>
        </div>
    );
}

function CategoryTreeSelect({ value, onChange, rawTree, t }: {
    value: number | "";
    onChange: (id: number | "") => void;
    rawTree: RawCategory[];
    t: ReturnType<typeof useTheme>["t"];
}) {
    const [open, setOpen] = useState(false);
    const [collapsed, setCollapsed] = useState<Record<number, boolean>>({});

    function isCollapsed(id: number) { return collapsed[id] !== false; }
    function toggle(id: number) { setCollapsed(prev => ({ ...prev, [id]: !isCollapsed(id) })); }

    useEffect(() => {
        if (open) { document.body.style.overflow = "hidden"; }
        else { document.body.style.overflow = ""; }
        return () => { document.body.style.overflow = ""; };
    }, [open]);

    function findLabel(nodes: RawCategory[]): string | null {
        for (const n of nodes) {
            if (n.id === value) return n.name;
            const kids = n.children?.length ? n.children : n.sub ? [n.sub] : [];
            const found = findLabel(kids);
            if (found) return found;
        }
        return null;
    }
    const triggerLabel = value === "" ? null : findLabel(rawTree);

    function renderRoot(root: RawCategory) {
        const kids = root.children?.length ? root.children : root.sub ? [root.sub] : [];
        const isColl = isCollapsed(root.id);
        const isSelected = root.id === value;
        return (
            <div key={root.id} style={{ marginBottom: "1px" }}>
                <div style={{ display: "flex", alignItems: "center" }}>
                    {kids.length > 0 ? (
                        <button type="button" onClick={() => toggle(root.id)} style={{ width: "26px", height: "34px", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", color: t.muted, cursor: "pointer", borderRadius: "4px" }}
                            onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = t.text}
                            onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = t.muted}>
                            <ChevronRight size={12} style={{ transition: "transform 0.15s", transform: isColl ? "rotate(0deg)" : "rotate(90deg)" }} />
                        </button>
                    ) : <span style={{ width: "26px", flexShrink: 0 }} />}
                    <button type="button" onClick={() => { onChange(root.id); setOpen(false); }}
                        style={{ flex: 1, height: "34px", padding: "0 8px", display: "flex", alignItems: "center", gap: "6px", background: isSelected ? t.bg2 : "none", border: "none", borderRadius: "4px", fontSize: "13px", fontWeight: 600, color: t.text, cursor: "pointer", textAlign: "left", transition: "background 0.1s" }}
                        onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = t.bg; }}
                        onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = "none"; }}>
                        <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{root.name}</span>
                        {isSelected && <Check size={11} color={t.text} style={{ flexShrink: 0 }} />}
                    </button>
                </div>
                {!isColl && kids.length > 0 && <div style={{ paddingLeft: "26px" }}>{kids.map(sub => renderSub(sub))}</div>}
            </div>
        );
    }

    function renderSub(sub: RawCategory) {
        const kids = sub.children?.length ? sub.children : sub.sub ? [sub.sub] : [];
        const isColl = isCollapsed(sub.id);
        const isSelected = sub.id === value;
        return (
            <div key={sub.id} style={{ marginBottom: "1px" }}>
                <div style={{ display: "flex", alignItems: "center" }}>
                    {kids.length > 0 ? (
                        <button type="button" onClick={() => toggle(sub.id)} style={{ width: "22px", height: "32px", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", color: t.muted, cursor: "pointer", borderRadius: "4px" }}
                            onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = t.text}
                            onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = t.muted}>
                            <ChevronRight size={11} style={{ transition: "transform 0.15s", transform: isColl ? "rotate(0deg)" : "rotate(90deg)" }} />
                        </button>
                    ) : <span style={{ width: "22px", flexShrink: 0 }} />}
                    <button type="button" onClick={() => { onChange(sub.id); setOpen(false); }}
                        style={{ flex: 1, height: "32px", padding: "0 8px", display: "flex", alignItems: "center", gap: "7px", background: isSelected ? t.bg2 : "none", border: "none", borderRadius: "4px", fontSize: "12px", fontWeight: 500, color: isSelected ? t.text : t.muted, cursor: "pointer", textAlign: "left", transition: "background 0.1s" }}
                        onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = t.bg; }}
                        onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = "none"; }}>
                        <span style={{ width: "5px", height: "5px", borderRadius: "50%", flexShrink: 0, background: isSelected ? t.text : t.muted, opacity: isSelected ? 1 : 0.5 }} />
                        <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub.name}</span>
                        {isSelected && <Check size={11} color={t.text} style={{ flexShrink: 0 }} />}
                    </button>
                </div>
                {!isColl && kids.length > 0 && <div style={{ paddingLeft: "22px" }}>{kids.map(leaf => renderLeaf(leaf))}</div>}
            </div>
        );
    }

    function renderLeaf(leaf: RawCategory) {
        const isSelected = leaf.id === value;
        return (
            <button key={leaf.id} type="button" onClick={() => { onChange(leaf.id); setOpen(false); }}
                style={{ width: "100%", height: "30px", padding: "0 8px 0 28px", display: "flex", alignItems: "center", gap: "7px", background: isSelected ? t.bg2 : "none", border: "none", borderRadius: "4px", fontSize: "12px", fontWeight: 400, color: isSelected ? t.text : t.muted, cursor: "pointer", textAlign: "left", transition: "background 0.1s", marginBottom: "1px" }}
                onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = t.bg; }}
                onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = "none"; }}>
                <span style={{ width: "4px", height: "4px", borderRadius: "50%", flexShrink: 0, background: isSelected ? t.text : t.muted, opacity: isSelected ? 1 : 0.4 }} />
                <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{leaf.name}</span>
                {isSelected && <Check size={11} color={t.text} style={{ flexShrink: 0 }} />}
            </button>
        );
    }

    return (
        <>
            <button type="button" onClick={() => setOpen(true)}
                style={{ width: "100%", height: "36px", padding: "0 32px 0 12px", fontSize: "13px", color: value === "" ? t.muted : t.text, background: t.bg, border: `1px solid ${open ? t.muted : t.line}`, borderRadius: "4px", outline: "none", cursor: "pointer", textAlign: "left", boxSizing: "border-box", display: "flex", alignItems: "center", position: "relative", transition: "border-color 0.15s", whiteSpace: "nowrap", overflow: "hidden" }}>
                <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis" }}>{triggerLabel ?? "— Sans catégorie —"}</span>
                <ChevronDown size={13} color={t.muted} style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
            </button>
            {open && (
                <>
                    <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", backdropFilter: "blur(1px)", zIndex: 100 }} />
                    <div style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "340px", maxWidth: "95vw", maxHeight: "68vh", background: t.surface, border: `1px solid ${t.line}`, borderRadius: "4px", zIndex: 101, display: "flex", flexDirection: "column", boxShadow: "0 20px 60px rgba(0,0,0,0.2)", overflow: "hidden" }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px 12px", borderBottom: `1px solid ${t.line}`, flexShrink: 0 }}>
                            <span style={{ fontSize: "14px", fontWeight: 600, color: t.text }}>Choisir une catégorie</span>
                            <button type="button" onClick={() => setOpen(false)} style={{ width: "26px", height: "26px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><X size={13} /></button>
                        </div>
                        <div style={{ padding: "8px 10px 4px", flexShrink: 0 }}>
                            <button type="button" onClick={() => { onChange(""); setOpen(false); }}
                                style={{ width: "100%", height: "34px", padding: "0 10px", display: "flex", alignItems: "center", background: value === "" ? t.bg2 : "none", border: `1px solid ${value === "" ? t.line : "transparent"}`, borderRadius: "4px", fontSize: "12px", color: t.muted, cursor: "pointer", textAlign: "left", transition: "background 0.1s" }}
                                onMouseEnter={e => { if (value !== "") (e.currentTarget as HTMLElement).style.background = t.bg; }}
                                onMouseLeave={e => { if (value !== "") (e.currentTarget as HTMLElement).style.background = "none"; }}>
                                — Sans catégorie —
                                {value === "" && <Check size={11} color={t.muted} style={{ marginLeft: "auto" }} />}
                            </button>
                        </div>
                        <div style={{ height: "1px", background: t.line, margin: "0 10px 4px" }} />
                        <div style={{ flex: 1, overflowY: "auto", padding: "4px 10px 12px" }}>
                            {rawTree.length === 0
                                ? <p style={{ margin: 0, padding: "20px 0", textAlign: "center", fontSize: "12px", color: t.muted }}>Aucune catégorie</p>
                                : rawTree.map(root => renderRoot(root))}
                        </div>
                    </div>
                </>
            )}
        </>
    );
}

// ── Bulk Discount Modal ───────────────────────────────────────────────────────

function BulkDiscountModal({ count, onSave, onCancel, busy, t }: {
    count: number;
    onSave: (mode: DiscountMode, value: number) => void;
    onCancel: () => void;
    busy: boolean;
    t: ReturnType<typeof useTheme>["t"];
}) {
    const [mode, setMode] = useState<DiscountMode>("percent");
    const [val, setVal] = useState("0");
    const n = Math.max(0, parseFloat(val) || 0);
    const cappedPct = Math.min(100, n);

    return (
        <>
            <div onClick={onCancel} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", backdropFilter: "blur(2px)", zIndex: 200 }} />
            <div style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "360px", maxWidth: "95vw", background: t.surface, border: `1px solid ${t.line}`, borderRadius: "8px", zIndex: 201, boxShadow: "0 24px 64px rgba(0,0,0,0.25)", overflow: "hidden" }}>
                <div style={{ padding: "18px 20px 14px", borderBottom: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div>
                        <div style={{ fontSize: "15px", fontWeight: 700, color: t.text }}>Remise groupée</div>
                        <div style={{ fontSize: "12px", color: t.muted, marginTop: "2px" }}>{count} produit{count !== 1 ? "s" : ""} sélectionné{count !== 1 ? "s" : ""}</div>
                    </div>
                    <button onClick={onCancel} style={{ width: "28px", height: "28px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><X size={13} /></button>
                </div>
                <div style={{ padding: "20px" }}>
                    <div style={{ display: "flex", borderRadius: "6px", border: `1px solid ${t.line}`, overflow: "hidden", marginBottom: "14px" }}>
                        {(["percent", "euro"] as DiscountMode[]).map(m => (
                            <button key={m} onClick={() => { setMode(m); setVal("0"); }}
                                style={{ flex: 1, height: "38px", border: "none", background: mode === m ? t.text : "transparent", color: mode === m ? t.surface : t.muted, cursor: "pointer", fontSize: "13px", fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", transition: "all 0.1s" }}>
                                {m === "percent" ? <><Percent size={13} /> Pourcentage</> : <><Euro size={13} /> Euros</>}
                            </button>
                        ))}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                        <input autoFocus type="number" min={0} max={mode === "percent" ? 100 : undefined} value={val}
                            onChange={e => setVal(e.target.value)}
                            onKeyDown={e => { if (e.key === "Enter") onSave(mode, mode === "percent" ? cappedPct : n); if (e.key === "Escape") onCancel(); }}
                            style={{ flex: 1, height: "42px", padding: "0 14px", fontSize: "18px", fontWeight: 700, color: t.text, background: t.bg, border: `1px solid ${t.line}`, borderRadius: "6px", outline: "none", textAlign: "center", fontFamily: "inherit" }} />
                        <span style={{ fontSize: "20px", color: t.muted, fontWeight: 700, flexShrink: 0 }}>{mode === "percent" ? "%" : "€"}</span>
                    </div>
                    <p style={{ margin: "0 0 16px", fontSize: "11px", color: t.muted }}>La remise sera appliquée à tous les produits sélectionnés sur leur prix de base.</p>
                    <div style={{ display: "flex", gap: "8px" }}>
                        <button onClick={onCancel} disabled={busy} style={{ flex: 1, height: "38px", borderRadius: "6px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "13px", cursor: "pointer", fontFamily: "inherit" }}>Annuler</button>
                        <button onClick={() => onSave(mode, mode === "percent" ? cappedPct : n)} disabled={busy}
                            style={{ flex: 1, height: "38px", borderRadius: "6px", border: "none", background: t.text, color: t.surface, fontSize: "13px", fontWeight: 600, cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.45 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                            {busy ? <><Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> Application…</> : <><Check size={13} /> Appliquer</>}
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}

// ── Bulk Action Bar ───────────────────────────────────────────────────────────

function BulkActionBar({ selectedCount, totalCount, allPagesSelected, onSelectAllPages, onClearSelection, someHidden, onBulkShow, onBulkHide, onBulkDiscount, onBulkDelete, busy, t }: {
    selectedCount: number;
    totalCount: number;
    allPagesSelected: boolean;
    onSelectAllPages: () => void;
    onClearSelection: () => void;
    someHidden: boolean;  // ADD THIS
    onBulkHide: () => void;
    onBulkShow: () => void;
    onBulkDiscount: () => void;
    onBulkDelete: () => void;
    busy: boolean;
    t: ReturnType<typeof useTheme>["t"];
}) {
    return (
        <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 16px", background: t.bg2, border: `1px solid ${t.line}`, borderRadius: "6px", flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "13px", fontWeight: 700, color: t.text }}>
                    {selectedCount} sélectionné{selectedCount !== 1 ? "s" : ""}
                </span>
                {!allPagesSelected && selectedCount > 0 && (
                    <button onClick={onSelectAllPages} style={{ fontSize: "12px", color: "#6366f1", background: "none", border: "none", cursor: "pointer", padding: 0, fontFamily: "inherit", textDecoration: "underline" }}>
                        Tout sélectionner ({totalCount})
                    </button>
                )}
                {allPagesSelected && (
                    <span style={{ fontSize: "11px", color: "#6366f1", fontWeight: 600, padding: "2px 8px", borderRadius: "4px", background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.25)" }}>
                        Tous les {totalCount} produits
                    </span>
                )}
            </div>
            <div style={{ marginLeft: "auto", display: "flex", gap: "6px", flexWrap: "wrap" }}>
                <button onClick={someHidden ? onBulkShow : onBulkHide} disabled={busy}
                    style={{ display: "flex", alignItems: "center", gap: "5px", height: "30px", padding: "0 12px", borderRadius: "4px", border: "1px solid rgba(234,179,8,0.4)", background: "rgba(234,179,8,0.08)", color: "#ca8a04", fontSize: "12px", fontWeight: 600, cursor: busy ? "not-allowed" : "pointer", fontFamily: "inherit", opacity: busy ? 0.5 : 1 }}>
                    {someHidden ? <><Eye size={12} /> Afficher</> : <><EyeOff size={12} /> Masquer</>}
                </button>
                <button onClick={onBulkDiscount} disabled={busy}
                    style={{ display: "flex", alignItems: "center", gap: "5px", height: "30px", padding: "0 12px", borderRadius: "4px", border: `1px solid ${t.line}`, background: t.surface, color: t.muted, fontSize: "12px", cursor: busy ? "not-allowed" : "pointer", fontFamily: "inherit", opacity: busy ? 0.5 : 1 }}>
                    <Percent size={12} /> Remise
                </button>
                <button onClick={onBulkDelete} disabled={busy}
                    style={{ display: "flex", alignItems: "center", gap: "5px", height: "30px", padding: "0 12px", borderRadius: "4px", border: "1px solid #fecaca", background: "rgba(220,38,38,0.06)", color: "#dc2626", fontSize: "12px", fontWeight: 600, cursor: busy ? "not-allowed" : "pointer", fontFamily: "inherit", opacity: busy ? 0.5 : 1 }}>
                    <Trash2 size={12} /> Supprimer
                </button>
                <button onClick={onClearSelection} disabled={busy}
                    style={{ display: "flex", alignItems: "center", gap: "5px", height: "30px", padding: "0 10px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "12px", cursor: busy ? "not-allowed" : "pointer", fontFamily: "inherit" }}>
                    <X size={11} />
                </button>
            </div>
        </div>
    );
}

// ── Checkbox ──────────────────────────────────────────────────────────────────

function Checkbox({ checked, indeterminate, onChange, t }: {
    checked: boolean;
    indeterminate?: boolean;
    onChange: () => void;
    t: ReturnType<typeof useTheme>["t"];
}) {
    return (
        <button onClick={e => { e.stopPropagation(); onChange(); }} type="button"
            style={{ width: "18px", height: "18px", borderRadius: "4px", border: `2px solid ${checked || indeterminate ? t.text : t.line}`, background: checked || indeterminate ? t.text : "transparent", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0, transition: "all 0.1s" }}>
            {indeterminate && !checked ? <Minus size={10} color={t.surface} /> : checked ? <Check size={10} color={t.surface} /> : null}
        </button>
    );
}

interface RowProps {
    product: Product; mode: RowMode; busy: boolean;
    selected: boolean;
    onToggleSelect: () => void;
    onAskDelete: () => void; onConfirmDelete: () => void; onCancelDelete: () => void;
    onToggleStock: () => void; onOpenDiscount: () => void;
    onSaveDiscount: (mode: DiscountMode, value: number) => void;
    onCancelDiscount: () => void;
    onToggleHidden: () => void;
    onEdit: () => void; onView: () => void;
    t: ReturnType<typeof useTheme>["t"];
}

function ListRow({ product, mode, busy, selected, isLast, onToggleSelect, onAskDelete, onConfirmDelete, onCancelDelete, onToggleStock, onOpenDiscount, onSaveDiscount, onCancelDiscount, onToggleHidden, onEdit, onView, t }: RowProps & { isLast: boolean }) {
    const border = isLast ? "none" : `1px solid ${t.line}`;
    if (mode === "confirm-delete") return <div style={{ borderBottom: border }}><DeleteBanner name={product.title} onConfirm={onConfirmDelete} onCancel={onCancelDelete} busy={busy} t={t} /></div>;
    if (mode === "set-discount") return <div style={{ borderBottom: border }}><DiscountBanner product={product} onSave={onSaveDiscount} onCancel={onCancelDiscount} busy={busy} t={t} /></div>;
    return (
        <div style={{ display: "grid", gridTemplateColumns: "32px 44px 1fr 100px 160px 60px 40px 176px", padding: "0 16px", height: "56px", alignItems: "center", gap: "10px", borderBottom: border, opacity: busy ? 0.45 : 1, transition: "background 0.1s, opacity 0.15s", background: selected ? `${t.bg2}` : "transparent" }}
            onMouseEnter={e => { if (!selected) (e.currentTarget as HTMLElement).style.background = t.bg; }}
            onMouseLeave={e => { if (!selected) (e.currentTarget as HTMLElement).style.background = "transparent"; }}>
            <Checkbox checked={selected} onChange={onToggleSelect} t={t} />
            <Thumb src={product.images[0]} size={36} />
            <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <div style={{ fontSize: "13px", fontWeight: 500, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{product.title}</div>
                    {product.isHidden && <HiddenBadge />}
                </div>
                {product.reference && <div style={{ fontSize: "11px", color: t.muted, marginTop: "1px" }}>Réf. {product.reference}</div>}
            </div>
            <span style={{ fontSize: "12px", color: t.muted, display: "flex", alignItems: "center", gap: "4px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}><Tag size={11} style={{ flexShrink: 0 }} />{leafName(product.category)}</span>
            <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span style={{ fontSize: "12px", fontWeight: 500, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{fmtPrice(product.price, true)}</span>
                {product.discountPercent > 0 && (
                    <span style={{ fontSize: "10px", fontWeight: 600, padding: "1px 5px", borderRadius: "4px", background: "rgba(220,38,38,0.1)", color: "#ef4444", width: "fit-content" }}>
                        -{product.discountPercent}%{product.discountEuro ? ` (${product.discountEuro}€)` : ""}
                    </span>
                )}
            </div>
            <StockBadge inStock={product.inStock} />
            <button onClick={onToggleHidden} disabled={busy} title={product.isHidden ? "Afficher le produit" : "Masquer le produit"}
                style={{ width: "28px", height: "28px", borderRadius: "4px", border: `1px solid ${product.isHidden ? "rgba(234,179,8,0.4)" : t.line}`, background: product.isHidden ? "rgba(234,179,8,0.1)" : "transparent", color: product.isHidden ? "#ca8a04" : t.muted, cursor: busy ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.1s", flexShrink: 0 }}
                onMouseEnter={e => { if (!busy) { const el = e.currentTarget as HTMLElement; el.style.background = product.isHidden ? "rgba(234,179,8,0.18)" : t.bg2; } }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = product.isHidden ? "rgba(234,179,8,0.1)" : "transparent"; }}>
                {product.isHidden ? <EyeOff size={12} /> : <Eye size={12} />}
            </button>
            <div style={{ display: "flex", gap: "4px", justifyContent: "flex-end" }}>
                <Btn title="Voir" onClick={onView} disabled={busy} t={t}><ScanEye size={12} /></Btn>
                <Btn title="Modifier" onClick={onEdit} disabled={busy} t={t} accent><Pencil size={12} /></Btn>
                <Btn title={product.inStock ? "Marquer épuisé" : "Remettre en stock"} onClick={onToggleStock} disabled={busy} t={t}>{product.inStock ? <ToggleRight size={13} /> : <ToggleLeft size={13} />}</Btn>
                <Btn title="Modifier la remise" onClick={onOpenDiscount} disabled={busy} t={t}><Percent size={12} /></Btn>
                <Btn title="Supprimer" onClick={onAskDelete} disabled={busy} t={t} danger><Trash2 size={12} /></Btn>
            </div>
        </div>
    );
}

function MobileProductCard({ product, mode, busy, selected, onToggleSelect, onAskDelete, onConfirmDelete, onCancelDelete, onToggleStock, onOpenDiscount, onSaveDiscount, onCancelDiscount, onToggleHidden, onEdit, onView, t }: RowProps) {
    const img = withBase(product.images[0]);

    if (mode === "confirm-delete") {
        return (
            <div style={{ background: t.surface, border: `1px solid #fecaca`, borderRadius: "8px", overflow: "hidden" }}>
                <div style={{ display: "flex", gap: "12px", padding: "12px", alignItems: "center" }}>
                    <Thumb src={product.images[0]} size={44} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: "13px", fontWeight: 600, color: t.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{product.title}</div>
                        <div style={{ fontSize: "11px", color: "#ef4444", marginTop: "2px" }}>Supprimer ce produit ?</div>
                    </div>
                </div>
                <div style={{ display: "flex", gap: "8px", padding: "0 12px 12px" }}>
                    <button onClick={onCancelDelete} disabled={busy} style={{ flex: 1, height: "36px", borderRadius: "6px", border: `1px solid ${t.line}`, background: t.bg, color: t.muted, fontSize: "13px", cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: "5px" }}><X size={13} /> Annuler</button>
                    <button onClick={onConfirmDelete} disabled={busy} style={{ flex: 1, height: "36px", borderRadius: "6px", border: "none", background: "#dc2626", color: "#fff", fontSize: "13px", fontWeight: 600, cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.6 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "5px" }}><Trash2 size={13} /> Supprimer</button>
                </div>
            </div>
        );
    }

    if (mode === "set-discount") {
        return (
            <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: "8px", overflow: "hidden" }}>
                <MobileDiscountPanel product={product} onSave={onSaveDiscount} onCancel={onCancelDiscount} busy={busy} t={t} />
            </div>
        );
    }

    return (
        <div style={{ background: selected ? t.bg2 : t.surface, border: `1px solid ${selected ? t.text : t.line}`, borderRadius: "8px", overflow: "hidden", opacity: busy ? 0.5 : 1, transition: "opacity 0.15s, border-color 0.1s" }}>
            <div style={{ display: "flex", gap: "12px", padding: "12px", alignItems: "flex-start" }}>
                <div style={{ paddingTop: "2px", flexShrink: 0 }}>
                    <Checkbox checked={selected} onChange={onToggleSelect} t={t} />
                </div>
                <div style={{ width: "56px", height: "56px", borderRadius: "6px", overflow: "hidden", flexShrink: 0, background: t.bg2, border: `1px solid ${t.line}`, position: "relative" }}>
                    {img
                        ? <img src={img} style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
                        : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}><Package size={22} color={t.muted} /></div>}
                    {product.discountPercent > 0 && (
                        <span style={{ position: "absolute", top: "2px", right: "2px", fontSize: "8px", fontWeight: 700, padding: "1px 4px", borderRadius: "3px", background: "#dc2626", color: "#fff" }}>-{product.discountPercent}%</span>
                    )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "5px", flexWrap: "wrap" }}>
                        <div style={{ fontSize: "13px", fontWeight: 600, color: t.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{product.title}</div>
                        {product.isHidden && <HiddenBadge />}
                    </div>
                    {product.reference && <div style={{ fontSize: "11px", color: t.muted, marginTop: "1px" }}>Réf. {product.reference}</div>}
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "4px", flexWrap: "wrap" }}>
                        <span style={{ fontSize: "12px", fontWeight: 600, color: t.text }}>{product.price != null ? `${product.price.toFixed(2)} €` : "—"}</span>
                        <StockBadge inStock={product.inStock} />
                    </div>
                    {product.category && (
                        <div style={{ fontSize: "10px", color: t.muted, marginTop: "3px", display: "flex", alignItems: "center", gap: "3px" }}>
                            <Tag size={9} />{leafName(product.category)}
                        </div>
                    )}
                </div>
            </div>
            <div style={{ display: "flex", gap: "6px", padding: "0 12px 12px" }}>
                <button onClick={onView} style={{ flex: 1, height: "34px", borderRadius: "6px", border: `1px solid ${t.line}`, background: t.bg, color: t.muted, fontSize: "12px", cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}><ScanEye size={12} /> Voir</button>
                <button onClick={onEdit} style={{ flex: 1, height: "34px", borderRadius: "6px", border: `1px solid ${t.line}`, background: t.bg, color: t.text, fontSize: "12px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}><Pencil size={12} /> Modifier</button>
                <button onClick={onToggleHidden} title={product.isHidden ? "Afficher" : "Masquer"} style={{ width: "34px", height: "34px", borderRadius: "6px", border: `1px solid ${product.isHidden ? "rgba(234,179,8,0.4)" : t.line}`, background: product.isHidden ? "rgba(234,179,8,0.1)" : t.bg, color: product.isHidden ? "#ca8a04" : t.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    {product.isHidden ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
                <button onClick={onToggleStock} title={product.inStock ? "Marquer épuisé" : "Remettre en stock"} style={{ width: "34px", height: "34px", borderRadius: "6px", border: `1px solid ${t.line}`, background: t.bg, color: t.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    {product.inStock ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                </button>
                <button onClick={onOpenDiscount} title="Remise" style={{ width: "34px", height: "34px", borderRadius: "6px", border: `1px solid ${t.line}`, background: t.bg, color: t.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Percent size={13} />
                </button>
                <button onClick={onAskDelete} title="Supprimer" style={{ width: "34px", height: "34px", borderRadius: "6px", border: "1px solid #fecaca", background: "transparent", color: "#dc2626", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Trash2 size={13} />
                </button>
            </div>
        </div>
    );
}

function MobileDiscountPanel({ product, onSave, onCancel, busy, t }: {
    product: Product;
    onSave: (mode: DiscountMode, value: number) => void;
    onCancel: () => void;
    busy: boolean;
    t: ReturnType<typeof useTheme>["t"];
}) {
    const [mode, setMode] = useState<DiscountMode>("percent");
    const [val, setVal] = useState(String(product.discountPercent ?? 0));
    const base = product.originalPrice ?? product.price ?? 0;
    const n = Math.max(0, parseFloat(val) || 0);
    const cappedPct = Math.min(100, n);

    return (
        <div style={{ padding: "14px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                <span style={{ fontSize: "13px", fontWeight: 600, color: t.text }}>Modifier la remise</span>
                <button onClick={onCancel} style={{ background: "none", border: "none", cursor: "pointer", color: t.muted, display: "flex" }}><X size={16} /></button>
            </div>
            <div style={{ display: "flex", borderRadius: "6px", border: `1px solid ${t.line}`, overflow: "hidden", marginBottom: "12px" }}>
                {(["percent", "euro"] as DiscountMode[]).map(m => (
                    <button key={m} onClick={() => { setMode(m); setVal(m === "percent" ? String(product.discountPercent ?? 0) : String(product.discountEuro ?? 0)); }}
                        style={{ flex: 1, height: "36px", border: "none", background: mode === m ? t.text : "transparent", color: mode === m ? t.surface : t.muted, cursor: "pointer", fontSize: "13px", fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", transition: "all 0.1s" }}>
                        {m === "percent" ? <><Percent size={13} /> %</> : <><Euro size={13} /> €</>}
                    </button>
                ))}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                <input autoFocus type="number" min={0} max={mode === "percent" ? 100 : undefined} value={val}
                    onChange={e => setVal(e.target.value)}
                    style={{ flex: 1, height: "40px", padding: "0 12px", fontSize: "15px", fontWeight: 600, color: t.text, background: t.bg, border: `1px solid ${t.line}`, borderRadius: "6px", outline: "none", textAlign: "center", fontFamily: "inherit" }} />
                <span style={{ fontSize: "16px", color: t.muted, fontWeight: 600 }}>{mode === "percent" ? "%" : "€"}</span>
            </div>
            {n > 0 && base > 0 && (
                <div style={{ fontSize: "12px", color: t.muted, marginBottom: "12px", textAlign: "center" }}>
                    Prix final : {mode === "percent" ? `${Math.max(0, base * (1 - cappedPct / 100)).toFixed(2)} €` : `${Math.max(0, base - n).toFixed(2)} €`}
                </div>
            )}
            <div style={{ display: "flex", gap: "8px" }}>
                <button onClick={() => setVal("0")} disabled={busy} style={{ flex: 1, height: "36px", borderRadius: "6px", border: `1px solid ${t.line}`, background: t.bg, color: t.muted, fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}>
                    Réinitialiser
                </button>
                <button onClick={() => onSave(mode, mode === "percent" ? cappedPct : n)} disabled={busy}
                    style={{ flex: 1, height: "36px", borderRadius: "6px", border: "none", background: t.text, color: t.surface, fontSize: "13px", fontWeight: 600, cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.45 : 1 }}>
                    Appliquer
                </button>
            </div>
        </div>
    );
}

function DiscountOverlay({ product, onSave, onCancel, busy, t }: {
    product: Product;
    onSave: (mode: DiscountMode, value: number) => void;
    onCancel: () => void;
    busy: boolean;
    t: ReturnType<typeof useTheme>["t"];
}) {
    const [mode, setMode] = useState<DiscountMode>("percent");
    const [val, setVal] = useState(String(product.discountPercent));
    const base = product.originalPrice ?? product.price ?? 0;
    const n = Math.max(0, parseFloat(val) || 0);
    const cappedPct = Math.min(100, n);

    return (
        <div style={{ position: "absolute", inset: 0, background: t.surface + "ee", backdropFilter: "blur(3px)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "12px", padding: "20px", zIndex: 10 }}>
            <Percent size={24} color={t.text} />
            <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: t.text, textAlign: "center" }}>Modifier la remise</p>
            <div style={{ display: "flex", borderRadius: "4px", border: `1px solid ${t.line}`, overflow: "hidden" }}>
                {(["percent", "euro"] as DiscountMode[]).map(m => (
                    <button key={m} onClick={() => { setMode(m); setVal(m === "percent" ? String(product.discountPercent) : String(product.discountEuro ?? 0)); }}
                        style={{ padding: "6px 14px", border: "none", background: mode === m ? t.text : "transparent", color: mode === m ? t.surface : t.muted, cursor: "pointer", fontSize: "12px", fontWeight: 600, display: "flex", alignItems: "center", gap: "5px", transition: "all 0.1s" }}>
                        {m === "percent" ? <><Percent size={11} /> %</> : <><Euro size={11} /> €</>}
                    </button>
                ))}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <input autoFocus type="number" min={0} max={mode === "percent" ? 100 : undefined} value={val}
                    onChange={e => setVal(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") onSave(mode, mode === "percent" ? cappedPct : n); if (e.key === "Escape") onCancel(); }}
                    style={{ width: "80px", height: "34px", padding: "0 10px", fontSize: "14px", fontWeight: 600, color: t.text, background: t.bg, border: `1px solid ${t.line}`, borderRadius: "4px", outline: "none", textAlign: "center" }} />
                <span style={{ fontSize: "14px", color: t.muted }}>{mode === "percent" ? "%" : "€"}</span>
            </div>
            {n > 0 && base > 0 && (
                <span style={{ fontSize: "11px", color: t.muted }}>
                    Prix final : {mode === "percent" ? `${Math.max(0, base * (1 - cappedPct / 100)).toFixed(2)} €` : `${Math.max(0, base - n).toFixed(2)} €`}
                </span>
            )}
            <div style={{ display: "flex", gap: "8px" }}>
                <button onClick={onCancel} disabled={busy} style={{ display: "flex", alignItems: "center", gap: "5px", height: "32px", padding: "0 14px", borderRadius: "4px", border: `1px solid ${t.line}`, background: t.bg, color: t.muted, fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}><X size={12} /> Annuler</button>
                <button onClick={() => onSave(mode, mode === "percent" ? cappedPct : n)} disabled={busy}
                    style={{ display: "flex", alignItems: "center", gap: "5px", height: "32px", padding: "0 14px", borderRadius: "4px", border: `1px solid ${t.line}`, background: t.text, color: t.surface, fontSize: "12px", fontWeight: 600, cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.45 : 1 }}>
                    <Check size={12} /> Appliquer
                </button>
            </div>
        </div>
    );
}

function ProductCard({ product, mode, busy, selected, onToggleSelect, onAskDelete, onConfirmDelete, onCancelDelete, onToggleStock, onOpenDiscount, onSaveDiscount, onCancelDiscount, onToggleHidden, onEdit, onView, t }: RowProps) {
    const img = withBase(product.images[0]);
    return (
        <div style={{ background: selected ? t.bg2 : t.surface, border: `1px solid ${selected ? t.text : t.line}`, borderRadius: "4px", overflow: "hidden", opacity: busy ? 0.5 : 1, transition: "opacity 0.15s, border-color 0.1s", display: "flex", flexDirection: "column", position: "relative" }}>
            <div style={{ height: "150px", background: t.bg, display: "flex", alignItems: "center", justifyContent: "center", borderBottom: `1px solid ${t.line}`, overflow: "hidden", position: "relative" }}>
                {img ? <img src={img} style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} /> : <Package size={36} color={t.muted} />}
                {product.discountPercent > 0 && <span style={{ position: "absolute", top: "8px", right: "8px", fontSize: "11px", fontWeight: 700, padding: "2px 7px", borderRadius: "4px", background: "#dc2626", color: "#fff" }}>-{product.discountPercent}%</span>}
                {product.isHidden && <span style={{ position: "absolute", top: "8px", left: "8px", fontSize: "10px", fontWeight: 700, padding: "2px 6px", borderRadius: "4px", background: "rgba(234,179,8,0.9)", color: "#78350f" }}><EyeOff size={9} style={{ display: "inline", verticalAlign: "middle", marginRight: "2px" }} />Masqué</span>}
                <div style={{ position: "absolute", top: "8px", right: product.discountPercent > 0 ? "70px" : "8px" }}>
                    <Checkbox checked={selected} onChange={onToggleSelect} t={t} />
                </div>
            </div>
            <div style={{ padding: "12px", flex: 1, display: "flex", flexDirection: "column", gap: "5px" }}>
                <div style={{ fontSize: "13px", fontWeight: 600, color: t.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{product.title}</div>
                {product.reference && <div style={{ fontSize: "11px", color: t.muted }}>Réf. {product.reference}</div>}
                <div style={{ fontSize: "11px", color: t.muted, display: "flex", alignItems: "center", gap: "4px" }}><Tag size={10} /> {leafName(product.category)}</div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "auto", paddingTop: "8px" }}>
                    <span style={{ fontSize: "12px", fontWeight: 700, color: t.text }}>{fmtPrice(product.price, true)}</span>
                    <StockBadge inStock={product.inStock} />
                </div>
            </div>
            {mode === "idle" && (
                <div style={{ display: "flex", gap: "4px", padding: "8px 12px", borderTop: `1px solid ${t.line}`, justifyContent: "flex-end" }}>
                    <Btn title="Voir" onClick={onView} disabled={busy} t={t}><ScanEye size={12} /></Btn>
                    <Btn title="Modifier" onClick={onEdit} disabled={busy} t={t} accent><Pencil size={12} /></Btn>
                    <Btn title={product.isHidden ? "Afficher le produit" : "Masquer le produit"} onClick={onToggleHidden} disabled={busy} t={t} warning>{product.isHidden ? <Eye size={12} /> : <EyeOff size={12} />}</Btn>
                    <Btn title={product.inStock ? "Marquer épuisé" : "Remettre en stock"} onClick={onToggleStock} disabled={busy} t={t}>{product.inStock ? <ToggleRight size={13} /> : <ToggleLeft size={13} />}</Btn>
                    <Btn title="Modifier la remise" onClick={onOpenDiscount} disabled={busy} t={t}><Percent size={12} /></Btn>
                    <Btn title="Supprimer" onClick={onAskDelete} disabled={busy} t={t} danger><Trash2 size={12} /></Btn>
                </div>
            )}
            {mode === "confirm-delete" && (
                <div style={{ position: "absolute", inset: 0, background: "rgba(220,38,38,0.10)", backdropFilter: "blur(2px)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "14px", padding: "20px", zIndex: 10 }}>
                    <Trash2 size={28} color="#dc2626" />
                    <p style={{ margin: 0, textAlign: "center", fontSize: "13px", fontWeight: 600, color: "#dc2626", lineHeight: 1.4 }}>Supprimer<br /><span style={{ fontWeight: 400, fontSize: "12px" }}>« {product.title} »</span><br /><span style={{ fontWeight: 400, fontSize: "11px", opacity: 0.8 }}>Cette action est irréversible.</span></p>
                    <div style={{ display: "flex", gap: "8px" }}>
                        <button onClick={onCancelDelete} disabled={busy} style={{ display: "flex", alignItems: "center", gap: "5px", height: "32px", padding: "0 14px", borderRadius: "4px", border: `1px solid ${t.line}`, background: t.surface, color: t.muted, fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}><X size={12} /> Annuler</button>
                        <button onClick={onConfirmDelete} disabled={busy} style={{ display: "flex", alignItems: "center", gap: "5px", height: "32px", padding: "0 14px", borderRadius: "4px", border: "none", background: "#dc2626", color: "#fff", fontSize: "12px", fontWeight: 600, cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.6 : 1 }}><Trash2 size={12} /> Supprimer</button>
                    </div>
                </div>
            )}
            {mode === "set-discount" && <DiscountOverlay product={product} onSave={onSaveDiscount} onCancel={onCancelDiscount} busy={busy} t={t} />}
        </div>
    );
}

interface PState { mode: RowMode; busy: boolean; }
const defState = (): PState => ({ mode: "idle", busy: false });

function buildPages(cur: number, total: number): (number | "…")[] {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const out: (number | "…")[] = [1];
    if (cur > 3) out.push("…");
    for (let p = Math.max(2, cur - 1); p <= Math.min(total - 1, cur + 1); p++) out.push(p);
    if (cur < total - 2) out.push("…");
    out.push(total);
    return out;
}

function PBtn({ label, disabled, active = false, onClick, t }: { label: React.ReactNode; disabled: boolean; active?: boolean; onClick: () => void; t: ReturnType<typeof useTheme>["t"]; }) {
    return (
        <button disabled={disabled} onClick={onClick} style={{ height: "28px", minWidth: "28px", padding: "0 6px", fontSize: "12px", fontWeight: active ? 600 : 400, border: `1px solid ${active ? t.text : t.line}`, borderRadius: "4px", background: active ? t.text : "transparent", color: active ? t.surface : disabled ? t.muted : t.text, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled && !active ? 0.45 : 1, display: "flex", alignItems: "center", justifyContent: "center", transition: "background 0.1s" }}>
            {label}
        </button>
    );
}

function Label({ children, required, t }: { children: React.ReactNode; required?: boolean; t: ReturnType<typeof useTheme>["t"]; }) {
    return (
        <div style={{ fontSize: "11px", fontWeight: 700, color: t.muted, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "6px" }}>
            {children}{required && <span style={{ color: "#ef4444", marginLeft: "3px" }}>*</span>}
        </div>
    );
}

const inp = (t: ReturnType<typeof useTheme>["t"]): React.CSSProperties => ({
    height: "36px", padding: "0 12px", fontSize: "13px", color: t.text,
    background: t.bg, border: `1px solid ${t.line}`, borderRadius: "4px",
    outline: "none", width: "100%", boxSizing: "border-box", transition: "border-color 0.15s",
});
const focusIn = (e: React.FocusEvent<HTMLElement>, t: ReturnType<typeof useTheme>["t"]) => ((e.target as HTMLElement).style.borderColor = t.muted);
const focusOut = (e: React.FocusEvent<HTMLElement>, t: ReturnType<typeof useTheme>["t"]) => ((e.target as HTMLElement).style.borderColor = t.line);

function VariantDialogFull({ onClose, onConfirm, t }: {
    onClose: () => void;
    onConfirm: (selected: Product[], variantId: string) => void;
    t: ReturnType<typeof useTheme>["t"];
}) {
    const [q, setQ] = useState("");
    const [results, setResults] = useState<Product[]>([]);
    const [selected, setSelected] = useState<Product[]>([]);
    const [loading, setLoading] = useState(false);
    const debRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (!q.trim()) { setResults([]); return; }
        setLoading(true);
        if (debRef.current) clearTimeout(debRef.current);
        debRef.current = setTimeout(async () => {
            try {
                const res = await api.get<{ success: boolean; data: RawProduct[] }>(`/api/products?search=${encodeURIComponent(q.trim())}&pagination[pageSize]=10&admin=1`);
                setResults((res.data ?? []).map(normalise));
            } catch { setResults([]); }
            finally { setLoading(false); }
        }, 300);
    }, [q]);

    function toggle(p: Product) {
        setSelected(prev => prev.find(x => x.id === p.id) ? prev.filter(x => x.id !== p.id) : [...prev, p]);
    }

    function confirm() {
        if (!selected.length) return;
        const vid = selected[0].variantId || `variant_${Date.now()}`;
        onConfirm(selected, vid);
    }

    const is = inp(t);
    return (
        <>
            <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", backdropFilter: "blur(2px)", zIndex: 100 }} />
            <div style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "480px", maxWidth: "95vw", maxHeight: "80vh", background: t.surface, border: `1px solid ${t.line}`, borderRadius: "4px", zIndex: 101, display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 24px 64px rgba(0,0,0,0.25)" }}>
                <div style={{ padding: "18px 20px 14px", borderBottom: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div>
                        <div style={{ fontSize: "15px", fontWeight: 700, color: t.text }}>Lier des variantes</div>
                        <div style={{ fontSize: "12px", color: t.muted, marginTop: "2px" }}>Sélectionnez les produits à lier comme variantes</div>
                    </div>
                    <button onClick={onClose} style={{ width: "28px", height: "28px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><X size={13} /></button>
                </div>
                <div style={{ padding: "12px 20px", borderBottom: `1px solid ${t.line}`, position: "relative" }}>
                    <Search size={13} style={{ position: "absolute", left: "32px", top: "50%", transform: "translateY(-50%)", color: t.muted, pointerEvents: "none" }} />
                    <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un produit…" style={{ ...is, paddingLeft: "34px" }} onFocus={e => focusIn(e, t)} onBlur={e => focusOut(e, t)} />
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: "8px 12px" }}>
                    {loading && <div style={{ padding: "20px", textAlign: "center", fontSize: "12px", color: t.muted }}>Recherche…</div>}
                    {!loading && q.trim() && results.length === 0 && <div style={{ padding: "20px", textAlign: "center", fontSize: "12px", color: t.muted }}>Aucun résultat</div>}
                    {!loading && !q.trim() && <div style={{ padding: "20px", textAlign: "center", fontSize: "12px", color: t.muted }}>Saisissez un terme pour rechercher</div>}
                    {results.map(p => {
                        const checked = !!selected.find(x => x.id === p.id);
                        return (
                            <div key={p.id} onClick={() => toggle(p)} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px 10px", borderRadius: "4px", cursor: "pointer", background: checked ? t.bg : "transparent", border: `1px solid ${checked ? t.line : "transparent"}`, marginBottom: "2px", transition: "background 0.1s" }}
                                onMouseEnter={e => { if (!checked) (e.currentTarget as HTMLElement).style.background = t.bg; }}
                                onMouseLeave={e => { if (!checked) (e.currentTarget as HTMLElement).style.background = "transparent"; }}>
                                <div style={{ width: "18px", height: "18px", borderRadius: "4px", border: `2px solid ${checked ? t.text : t.line}`, background: checked ? t.text : "transparent", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.1s" }}>{checked && <Check size={11} color={t.surface} />}</div>
                                <Thumb src={p.images[0]} size={32} />
                                <div style={{ minWidth: 0, flex: 1 }}>
                                    <div style={{ fontSize: "13px", fontWeight: 500, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.title}</div>
                                    <div style={{ fontSize: "11px", color: t.muted }}>{[p.reference ? `Réf. ${p.reference}` : "", p.price != null ? fmtPrice(p.price) : ""].filter(Boolean).join(" · ")}</div>
                                </div>
                                {p.isInVariant && <span style={{ fontSize: "9px", fontWeight: 700, padding: "2px 6px", borderRadius: "4px", background: t.bg2, color: t.muted, border: `1px solid ${t.line}`, flexShrink: 0 }}>VARIANTE</span>}
                            </div>
                        );
                    })}
                </div>
                {selected.length > 0 && (
                    <div style={{ padding: "10px 20px", borderTop: `1px solid ${t.line}`, display: "flex", flexWrap: "wrap", gap: "6px", maxHeight: "80px", overflowY: "auto" }}>
                        {selected.map(p => (
                            <span key={p.id} style={{ display: "inline-flex", alignItems: "center", gap: "4px", height: "24px", padding: "0 8px", borderRadius: "4px", background: t.bg, border: `1px solid ${t.line}`, fontSize: "11px", color: t.text }}>
                                {p.title.length > 22 ? p.title.slice(0, 22) + "…" : p.title}
                                <button onClick={e => { e.stopPropagation(); toggle(p); }} style={{ background: "none", border: "none", cursor: "pointer", color: t.muted, display: "flex", padding: 0 }}><X size={10} /></button>
                            </span>
                        ))}
                    </div>
                )}
                <div style={{ padding: "14px 20px", borderTop: `1px solid ${t.line}`, background: t.bg, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "12px", color: t.muted }}>{selected.length} produit{selected.length !== 1 ? "s" : ""} sélectionné{selected.length !== 1 ? "s" : ""}</span>
                    <div style={{ display: "flex", gap: "8px" }}>
                        <button onClick={onClose} style={{ height: "34px", padding: "0 14px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}>Annuler</button>
                        <button onClick={confirm} disabled={selected.length === 0} style={{ display: "flex", alignItems: "center", gap: "5px", height: "34px", padding: "0 16px", borderRadius: "4px", border: "none", background: t.text, color: t.surface, fontSize: "12px", fontWeight: 600, cursor: selected.length === 0 ? "not-allowed" : "pointer", opacity: selected.length === 0 ? 0.45 : 1 }}>
                            <Link2 size={12} /> Lier {selected.length > 0 ? `(${selected.length})` : ""}
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}

function Lightbox({ images, index, onClose, onChange }: { images: string[]; index: number; onClose: () => void; onChange: (i: number) => void; }) {
    useEffect(() => {
        document.body.style.overflow = "hidden";
        const handler = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
            if (e.key === "ArrowLeft") onChange(Math.max(0, index - 1));
            if (e.key === "ArrowRight") onChange(Math.min(images.length - 1, index + 1));
        };
        window.addEventListener("keydown", handler);
        return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", handler); };
    }, [index, images.length, onClose, onChange]);
    return (
        <div style={{ position: "fixed", inset: 0, zIndex: 2000, background: "rgba(0,0,0,.92)", display: "flex", alignItems: "center", justifyContent: "center" }} onClick={onClose}>
            <button onClick={e => { e.stopPropagation(); onClose(); }} style={{ position: "absolute", top: "20px", right: "20px", width: "40px", height: "40px", borderRadius: "50%", border: "none", background: "rgba(255,255,255,.15)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><X size={18} /></button>
            {index > 0 && <button onClick={e => { e.stopPropagation(); onChange(index - 1); }} style={{ position: "absolute", left: "20px", width: "44px", height: "44px", borderRadius: "50%", border: "none", background: "rgba(255,255,255,.15)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><ChevronLeft size={20} /></button>}
            <img src={withBase(images[index])} onClick={e => e.stopPropagation()} style={{ maxWidth: "90vw", maxHeight: "88vh", objectFit: "contain", borderRadius: "4px" }} />
            {index < images.length - 1 && <button onClick={e => { e.stopPropagation(); onChange(index + 1); }} style={{ position: "absolute", right: "20px", width: "44px", height: "44px", borderRadius: "50%", border: "none", background: "rgba(255,255,255,.15)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><ChevronRight size={20} /></button>}
            <div style={{ position: "absolute", bottom: "20px", left: "50%", transform: "translateX(-50%)", display: "flex", gap: "6px" }}>
                {images.map((_, i) => <button key={i} onClick={e => { e.stopPropagation(); onChange(i); }} style={{ width: i === index ? "20px" : "6px", height: "6px", borderRadius: "4px", border: "none", background: i === index ? "#fff" : "rgba(255,255,255,.4)", cursor: "pointer", transition: "all .2s", padding: 0 }} />)}
            </div>
        </div>
    );
}

function AdminGallery({ images }: { images: string[] }) {
    const { t } = useTheme();
    const [active, setActive] = useState(0);
    const [lightbox, setLightbox] = useState<number | null>(null);
    return (
        <>
            {lightbox !== null && <Lightbox images={images} index={lightbox} onClose={() => setLightbox(null)} onChange={setLightbox} />}
            <div style={{ display: "flex", gap: "12px" }}>
                {images.length > 1 && (
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px", width: "64px", flexShrink: 0 }}>
                        {images.map((img, i) => (
                            <div key={i} onClick={() => setActive(i)} style={{ width: "64px", height: "64px", borderRadius: "4px", overflow: "hidden", cursor: "pointer", border: `2px solid ${i === active ? t.text : t.line}`, flexShrink: 0, transition: "border-color .15s" }}>
                                <img src={withBase(img)} style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
                            </div>
                        ))}
                    </div>
                )}
                <div style={{ flex: 1, position: "relative" }}>
                    <div style={{ paddingBottom: "100%", position: "relative", background: t.bg, borderRadius: "4px", overflow: "hidden" }}>
                        {images[active]
                            ? <img src={withBase(images[active])} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} onClick={() => setLightbox(active)} />
                            : <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><Package size={48} color={t.muted} /></div>}
                    </div>
                    {images.length > 1 && (
                        <>
                            {active > 0 && <button onClick={() => setActive(a => a - 1)} style={{ position: "absolute", left: "8px", top: "50%", transform: "translateY(-50%)", width: "32px", height: "32px", borderRadius: "50%", border: "none", background: `${t.surface}e6`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><ChevronLeft size={14} color={t.text} /></button>}
                            {active < images.length - 1 && <button onClick={() => setActive(a => a + 1)} style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)", width: "32px", height: "32px", borderRadius: "50%", border: "none", background: `${t.surface}e6`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><ChevronRight size={14} color={t.text} /></button>}
                        </>
                    )}
                </div>
            </div>
        </>
    );
}

function DescriptionSection({ description, t }: { description: string | null; t: ReturnType<typeof useTheme>["t"]; }) {
    const [open, setOpen] = useState(false);
    if (!description) return null;
    return (
        <div style={{ border: `1px solid ${t.line}`, borderRadius: "4px", overflow: "hidden", marginBottom: "10px" }}>
            <button onClick={() => setOpen(v => !v)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 14px", background: "none", border: "none", cursor: "pointer", fontFamily: "inherit" }}>
                <span style={{ fontSize: "13px", fontWeight: 700, color: t.text }}>Description</span>
                <ChevronDown size={15} color={t.muted} style={{ transition: "transform .2s", transform: open ? "rotate(180deg)" : "rotate(0)" }} />
            </button>
            {open && (
                <div style={{ padding: "12px 14px 14px", fontSize: "13px", color: t.muted, lineHeight: 1.7, borderTop: `1px solid ${t.line}` }}>
                    {description.split("\n").map((line, i) => <p key={i} style={{ margin: "0 0 6px 0" }}>{line}</p>)}
                </div>
            )}
        </div>
    );
}

function DimensionsSection({ dimensions, t }: { dimensions: Record<string, string> | null; t: ReturnType<typeof useTheme>["t"]; }) {
    const [open, setOpen] = useState(false);
    if (!dimensions || Object.keys(dimensions).length === 0) return null;
    return (
        <div style={{ border: `1px solid ${t.line}`, borderRadius: "4px", overflow: "hidden", marginBottom: "10px" }}>
            <button onClick={() => setOpen(v => !v)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 14px", background: "none", border: "none", cursor: "pointer", fontFamily: "inherit" }}>
                <span style={{ fontSize: "13px", fontWeight: 700, color: t.text }}>Dimensions & Caractéristiques</span>
                <ChevronDown size={15} color={t.muted} style={{ transition: "transform .2s", transform: open ? "rotate(180deg)" : "rotate(0)" }} />
            </button>
            {open && (
                <div style={{ borderTop: `1px solid ${t.line}` }}>
                    {Object.entries(dimensions).map(([key, val], i) => (
                        <div key={key} style={{ display: "flex", justifyContent: "space-between", padding: "8px 14px", background: i % 2 === 0 ? t.bg : t.surface, fontSize: "12px" }}>
                            <span style={{ color: t.muted, textTransform: "capitalize" }}>{key.replace(/_/g, " ")}</span>
                            <span style={{ fontWeight: 600, color: t.text }}>{val}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function FicheTechniqueLink({ url }: { url: string | null }) {
    const { t } = useTheme();
    if (!url) return null;
    return (
        <a href={url} target="_blank" rel="noopener noreferrer"
            style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "12px 16px", color: t.text, fontSize: "13px", fontWeight: 500, textDecoration: "none", marginBottom: "12px" }}>
            <FileText size={16} color="#ef4444" />
            <span>Voir la fiche technique</span>
            <ChevronRight size={13} color={t.muted} style={{ marginLeft: "auto" }} />
        </a>
    );
}

function ProductPreview({ product, onBack, onEdit, t, isMobile }: {
    product: Product; onBack: () => void; onEdit: () => void;
    t: ReturnType<typeof useTheme>["t"]; isMobile: boolean;
}) {
    function fmtPriceFull(p: number | null) {
        if (p == null || isNaN(p)) return <span style={{ color: t.muted }}>—</span>;
        const ttc = p * 1.2;
        return (
            <span>
                {p.toFixed(2)} € HT
                <span style={{ fontSize: isMobile ? "14px" : "18px", color: t.muted, marginLeft: "6px", fontWeight: 400 }}>
                    soit {ttc.toFixed(2)} € TTC
                </span>
            </span>
        );
    }

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "0" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", marginBottom: "24px", flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
                    <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: "6px", height: "34px", padding: "0 12px", borderRadius: "4px", border: `1px solid ${t.line}`, background: t.surface, color: t.muted, fontSize: "12px", cursor: "pointer", flexShrink: 0 }}>
                        <ArrowLeft size={13} /> Retour
                    </button>
                    {!isMobile && (
                        <div>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <h1 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: t.text, letterSpacing: "-0.02em" }}>{product.title}</h1>
                                {product.isHidden && <HiddenBadge />}
                            </div>
                            {product.reference && <p style={{ margin: "2px 0 0", fontSize: "12px", color: t.muted }}>Réf. {product.reference}</p>}
                        </div>
                    )}
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                    <div style={{ display: "inline-flex", alignItems: "center", gap: "5px", padding: "4px 10px", borderRadius: "4px", background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.25)", fontSize: "11px", color: "#6366f1", fontWeight: 600 }}>
                        <Eye size={11} /> Aperçu client
                    </div>
                    <button onClick={onEdit} style={{ display: "flex", alignItems: "center", gap: "6px", height: "34px", padding: "0 14px", borderRadius: "4px", border: `1px solid ${t.line}`, background: t.surface, color: t.text, fontSize: "13px", fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}>
                        <Pencil size={13} /> Modifier
                    </button>
                </div>
            </div>

            {isMobile ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                    <AdminGallery images={product.images} />
                    <div>
                        {product.category && (
                            <div style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "11px", fontWeight: 600, color: t.muted, marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                                <TagIcon size={10} />{leafName(product.category)}
                            </div>
                        )}
                        <h2 style={{ margin: "0 0 4px", fontSize: "22px", fontWeight: 800, color: t.text, letterSpacing: "-0.025em", lineHeight: 1.2 }}>{product.title}</h2>
                        {product.reference && <div style={{ fontSize: "12px", color: t.muted, marginBottom: "14px" }}>Référence : {product.reference}</div>}
                        <div style={{ display: "flex", alignItems: "baseline", gap: "10px", marginBottom: "8px", flexWrap: "wrap" }}>
                            <span style={{ fontSize: "22px", fontWeight: 800, color: t.text, letterSpacing: "-0.03em" }}>{fmtPriceFull(product.price)}</span>
                            {product.discountPercent > 0 && product.originalPrice != null && (
                                <>
                                    <span style={{ fontSize: "14px", color: t.muted, textDecoration: "line-through" }}>{fmtPrice(product.originalPrice)}</span>
                                    <span style={{ fontSize: "11px", fontWeight: 800, padding: "2px 7px", borderRadius: "4px", background: "#e53535", color: "#fff" }}>-{product.discountPercent}%</span>
                                </>
                            )}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "18px" }}>
                            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", fontWeight: 600, color: product.inStock ? "#16a34a" : "#e53535" }}>
                                <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: product.inStock ? "#16a34a" : "#e53535" }} />
                                {product.inStock ? "En stock" : "Épuisé"}
                            </div>
                        </div>
                        <div style={{ display: "flex", gap: "10px", marginBottom: "20px", opacity: 0.6 }}>
                            <div style={{ flex: 1, height: "44px", borderRadius: "4px", background: t.text, color: t.surface, fontSize: "13px", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                                <ShoppingCart size={14} /> Ajouter au devis
                            </div>
                            <div style={{ width: "44px", height: "44px", borderRadius: "4px", border: `1.5px solid ${t.line}`, background: t.surface, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <Heart size={16} color={t.muted} />
                            </div>
                            <div style={{ width: "44px", height: "44px", borderRadius: "4px", border: `1.5px solid ${t.line}`, background: t.surface, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <Share2 size={14} color={t.muted} />
                            </div>
                        </div>
                        <DescriptionSection description={product.description} t={t} />
                        <DimensionsSection dimensions={product.dimensions} t={t} />
                        <FicheTechniqueLink url={product.ficheTechnique} />
                    </div>
                </div>
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "40px", alignItems: "start" }}>
                    <div style={{ position: "sticky", top: "20px" }}>
                        <AdminGallery images={product.images} />
                    </div>
                    <div>
                        {product.category && (
                            <div style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "11px", fontWeight: 600, color: t.muted, marginBottom: "10px", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                                <TagIcon size={10} />{leafName(product.category)}
                            </div>
                        )}
                        <h2 style={{ margin: "0 0 4px", fontSize: "26px", fontWeight: 800, color: t.text, letterSpacing: "-0.025em", lineHeight: 1.2 }}>{product.title}</h2>
                        {product.reference && <div style={{ fontSize: "12px", color: t.muted, marginBottom: "18px" }}>Référence : {product.reference}</div>}
                        <div style={{ display: "flex", alignItems: "baseline", gap: "10px", marginBottom: "8px", flexWrap: "wrap" }}>
                            <span style={{ fontSize: "28px", fontWeight: 800, color: t.text, letterSpacing: "-0.03em" }}>{fmtPriceFull(product.price)}</span>
                            {product.discountPercent > 0 && product.originalPrice != null && (
                                <>
                                    <span style={{ fontSize: "16px", color: t.muted, textDecoration: "line-through" }}>{fmtPrice(product.originalPrice)}</span>
                                    <span style={{ fontSize: "12px", fontWeight: 800, padding: "3px 9px", borderRadius: "4px", background: "#e53535", color: "#fff" }}>-{product.discountPercent}%</span>
                                </>
                            )}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "22px", flexWrap: "wrap" }}>
                            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", fontWeight: 600, color: product.inStock ? "#16a34a" : "#e53535" }}>
                                <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: product.inStock ? "#16a34a" : "#e53535" }} />
                                {product.inStock ? "En stock" : "Épuisé"}
                            </div>
                            {product.isForSell && (
                                <span style={{ fontSize: "12px", color: t.muted, fontStyle: "italic" }}>Ce produit est disponible à l'achat - contactez-nous dès maintenant pour l'acquérir</span>
                            )}
                        </div>
                        <div style={{ display: "flex", gap: "10px", marginBottom: "24px", opacity: 0.6 }}>
                            <div style={{ flex: 1, height: "48px", borderRadius: "4px", background: t.text, color: t.surface, fontSize: "14px", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                                <ShoppingCart size={15} /> Ajouter au devis
                            </div>
                            <div style={{ width: "48px", height: "48px", borderRadius: "4px", border: `1.5px solid ${t.line}`, background: t.surface, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <Heart size={17} color={t.muted} />
                            </div>
                            <div style={{ width: "48px", height: "48px", borderRadius: "4px", border: `1.5px solid ${t.line}`, background: t.surface, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <Share2 size={15} color={t.muted} />
                            </div>
                        </div>
                        <DescriptionSection description={product.description} t={t} />
                        <DimensionsSection dimensions={product.dimensions} t={t} />
                        <FicheTechniqueLink url={product.ficheTechnique} />
                    </div>
                </div>
            )}
        </div>
    );
}

function ProductForm({ initial, onBack, onSaved, t, isMobile }: {
    initial?: Product; onBack: () => void; onSaved: () => void;
    t: ReturnType<typeof useTheme>["t"]; isMobile: boolean;
}) {
    const isEdit = !!initial;

    const [title, setTitle] = useState(initial?.title ?? "");
    const [reference, setReference] = useState(initial?.reference ?? "");
    const [price, setPrice] = useState(initial?.originalPrice != null ? String(initial.originalPrice) : initial?.price != null ? String(initial.price) : "");
    const [discountPercent, setDiscountPercent] = useState(String(initial?.discountPercent ?? 0));
    const [discountEuro, setDiscountEuro] = useState(initial?.discountEuro != null ? String(initial.discountEuro) : "");
    const [discountMode, setDiscountMode] = useState<DiscountMode>(initial?.discountEuro ? "euro" : "percent");
    const [description, setDescription] = useState(initial?.description ?? "");
    const [dimensions, setDimensions] = useState<{ key: string; value: string }[]>(
        initial?.dimensions
            ? Object.entries(initial.dimensions).map(([key, value]) => ({ key, value: String(value) }))
            : []
    );
    const [categoryId, setCategoryId] = useState<number | "">(initial?.categoryId ?? "");
    const [inStock, setInStock] = useState(initial?.inStock ?? true);
    const [isForSell, setIsForSell] = useState(initial?.isForSell ?? false);
    const [isHidden, setIsHidden] = useState(initial?.isHidden ?? false);
    const [ficheTechnique, setFicheTechnique] = useState(initial?.ficheTechnique ?? "");
    const [isInVariant, setIsInVariant] = useState(initial?.isInVariant ?? false);
    const [variantLinks, setVariantLinks] = useState<Product[]>([]);
    const [variantId, setVariantId] = useState<string | null>(initial?.variantId ?? null);
    const [showVDialog, setShowVDialog] = useState(false);
    const [images, setImages] = useState<string[]>(initial?.images ?? []);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [dragOver, setDragOver] = useState(false);
    const [categories, setCategories] = useState<RawCategory[]>([]);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const fileRef = useRef<HTMLInputElement>(null);

    const basePrice = parseFloat(price) || 0;
    const pctVal = parseInt(discountPercent, 10) || 0;
    const euroVal = parseFloat(discountEuro) || 0;
    const finalPrice = discountMode === "euro" && euroVal > 0
        ? Math.max(0, basePrice - euroVal)
        : pctVal > 0
            ? basePrice * (1 - pctVal / 100)
            : basePrice;

    useEffect(() => {
        api.get<{ success: boolean; data: RawCategory[] }>("/api/categories/tree")
            .then(res => setCategories(res.data ?? []))
            .catch(() => { });
    }, []);

    async function uploadFiles(files: File[]) {
        if (!files.length) return;
        setUploading(true); setUploadError(null);
        try {
            const fd = new FormData();
            files.forEach(f => fd.append("files", f));
            const res = await api.upload<{ success: boolean; data: { url: string }[] }>("/api/upload", fd);
            setImages(prev => [...prev, ...(res.data ?? []).map((f: { url: string }) => f.url)]);
        } catch (e) { setUploadError(e instanceof Error ? e.message : "Échec de l'upload"); }
        finally { setUploading(false); }
    }

    function handleVariantConfirm(sel: Product[], vid: string) {
        setVariantId(vid); setVariantLinks(sel); setShowVDialog(false);
    }

    async function handleSubmit() {
        if (!title.trim()) { setSubmitError("Le titre est requis."); return; }
        setSubmitting(true); setSubmitError(null);
        try {
            const body: Record<string, unknown> = {
                title: title.trim(),
                reference: reference.trim() || undefined,
                price: price !== "" ? parseFloat(price) : undefined,
                discountPercent: discountMode === "percent" ? (parseInt(discountPercent, 10) || 0) : 0,
                discountEuro: discountMode === "euro" ? (parseFloat(discountEuro) || null) : null,
                description: description.trim() || undefined,
                categoryId: categoryId !== "" ? Number(categoryId) : undefined,
                dimensions: dimensions.length > 0
                    ? Object.fromEntries(dimensions.filter(d => d.key.trim()).map(d => [d.key.trim(), d.value.trim()]))
                    : undefined,
                inStock,
                isForSell,
                isHidden,
                ficheTechnique: ficheTechnique.trim() || null,
                images,
                isInVariant: isInVariant && variantLinks.length > 0,
                variantId: isInVariant && variantId ? variantId : undefined,
            };
            if (isEdit && initial) {
                await api.put(`/api/products/${initial.id}`, body);
            } else {
                await api.post("/api/products", body);
            }
            if (isInVariant && variantLinks.length > 0 && variantId) {
                await Promise.all(variantLinks.map(p =>
                    api.patch(`/api/products/${p.id}/variant`, { isInVariant: true, variantId }).catch(() => { })
                ));
            }
            onSaved();
        } catch (e) {
            setSubmitError(e instanceof Error ? e.message : "Erreur lors de l'enregistrement");
            setSubmitting(false);
        }
    }

    const is = inp(t);

    const formFields = (
        <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: "4px", overflow: "hidden" }}>
            <div style={{ padding: isMobile ? "16px" : "20px 22px", display: "flex", flexDirection: "column", gap: "16px" }}>
                <div><Label required t={t}>Titre</Label>
                    <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Nom du produit" style={is} onFocus={e => focusIn(e, t)} onBlur={e => focusOut(e, t)} />
                </div>
                <div><Label t={t}>Référence</Label>
                    <input value={reference} onChange={e => setReference(e.target.value)} placeholder="REF-001" style={is} onFocus={e => focusIn(e, t)} onBlur={e => focusOut(e, t)} />
                </div>
                <div>
                    <Label t={t}>Prix & Remise</Label>
                    <div style={{ display: isMobile ? "flex" : "grid", flexDirection: isMobile ? "column" : undefined, gridTemplateColumns: isMobile ? undefined : "1fr auto 1fr auto", gap: "10px", alignItems: "start" }}>
                        <div>
                            <div style={{ fontSize: "10px", color: t.muted, marginBottom: "4px", fontWeight: 600 }}>PRIX DE BASE HT (€)</div>
                            <input type="number" min="0" step="0.01" value={price} onChange={e => setPrice(e.target.value)} placeholder="0.00" style={is} onFocus={e => focusIn(e, t)} onBlur={e => focusOut(e, t)} />
                            {price !== "" && !isNaN(parseFloat(price)) && (
                                <div style={{ fontSize: "10px", color: t.muted, marginTop: "3px" }}>TTC : {(parseFloat(price) * 1.2).toFixed(2)} €</div>
                            )}
                        </div>
                        {isMobile ? (
                            <div style={{ display: "flex", gap: "10px", alignItems: "flex-end" }}>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: "10px", color: t.muted, marginBottom: "4px", fontWeight: 600 }}>{discountMode === "percent" ? "REMISE (%)" : "REMISE (€)"}</div>
                                    <input type="number" min="0" max={discountMode === "percent" ? 100 : undefined}
                                        value={discountMode === "percent" ? discountPercent : discountEuro}
                                        onChange={e => discountMode === "percent" ? setDiscountPercent(e.target.value) : setDiscountEuro(e.target.value)}
                                        placeholder="0" style={is} onFocus={e => focusIn(e, t)} onBlur={e => focusOut(e, t)} />
                                </div>
                                <div style={{ display: "flex", borderRadius: "4px", border: `1px solid ${t.line}`, overflow: "hidden", flexShrink: 0, marginBottom: "1px" }}>
                                    {(["percent", "euro"] as DiscountMode[]).map(m => (
                                        <button key={m} type="button" onClick={() => { setDiscountMode(m); setDiscountPercent("0"); setDiscountEuro(""); }}
                                            style={{ width: "36px", height: "36px", border: "none", background: discountMode === m ? t.text : t.bg, color: discountMode === m ? t.surface : t.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.1s" }}>
                                            {m === "percent" ? <Percent size={13} /> : <Euro size={13} />}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <>
                                <div style={{ paddingTop: "18px" }}>
                                    <div style={{ display: "flex", borderRadius: "4px", border: `1px solid ${t.line}`, overflow: "hidden" }}>
                                        {(["percent", "euro"] as DiscountMode[]).map(m => (
                                            <button key={m} type="button" onClick={() => { setDiscountMode(m); setDiscountPercent("0"); setDiscountEuro(""); }}
                                                style={{ width: "36px", height: "36px", border: "none", background: discountMode === m ? t.text : t.bg, color: discountMode === m ? t.surface : t.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.1s" }}>
                                                {m === "percent" ? <Percent size={13} /> : <Euro size={13} />}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <div style={{ fontSize: "10px", color: t.muted, marginBottom: "4px", fontWeight: 600 }}>{discountMode === "percent" ? "REMISE (%)" : "REMISE (€)"}</div>
                                    <input type="number" min="0" max={discountMode === "percent" ? 100 : undefined}
                                        value={discountMode === "percent" ? discountPercent : discountEuro}
                                        onChange={e => discountMode === "percent" ? setDiscountPercent(e.target.value) : setDiscountEuro(e.target.value)}
                                        placeholder="0" style={is} onFocus={e => focusIn(e, t)} onBlur={e => focusOut(e, t)} />
                                </div>
                                <div style={{ paddingTop: "18px" }}>
                                    <button type="button" onClick={() => { discountMode === "percent" ? setDiscountPercent("0") : setDiscountEuro("0"); }}
                                        style={{ height: "36px", padding: "0 12px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "12px", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", fontFamily: "inherit", transition: "all 0.1s" }}
                                        onMouseEnter={e => { const el = e.currentTarget as HTMLButtonElement; el.style.borderColor = t.muted; el.style.color = t.text; el.style.background = t.bg; }}
                                        onMouseLeave={e => { const el = e.currentTarget as HTMLButtonElement; el.style.borderColor = t.line; el.style.color = t.muted; el.style.background = "transparent"; }}>
                                        Réinitialisation
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                    {basePrice > 0 && (discountMode === "percent" ? pctVal > 0 : euroVal > 0) && (
                        <div style={{ marginTop: "8px", padding: "8px 12px", background: t.bg, borderRadius: "4px", border: `1px solid ${t.line}`, fontSize: "12px", color: t.text, display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                            <span style={{ color: t.muted }}>Prix final :</span>
                            <span style={{ fontWeight: 700 }}>{finalPrice.toFixed(2)} € HT</span>
                            <span style={{ color: t.muted }}>soit {(finalPrice * 1.2).toFixed(2)} € TTC</span>
                            <span style={{ marginLeft: "auto", fontSize: "11px", fontWeight: 700, padding: "1px 7px", borderRadius: "4px", background: "rgba(220,38,38,0.1)", color: "#ef4444" }}>
                                -{discountMode === "percent" ? `${pctVal}%` : `${euroVal}€`}
                            </span>
                        </div>
                    )}
                </div>
                <div><Label t={t}>Catégorie</Label>
                    <CategoryTreeSelect value={categoryId} onChange={setCategoryId} rawTree={categories} t={t} />
                </div>
                <div><Label t={t}>Description</Label>
                    <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Description du produit…" rows={5} style={{ ...is, height: "auto", padding: "10px 12px", resize: "vertical", lineHeight: "1.55" }} onFocus={e => focusIn(e, t)} onBlur={e => focusOut(e, t)} />
                </div>
                <div>
                    <Label t={t}>Dimensions</Label>
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                        {dimensions.map((dim, i) => (
                            <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 28px", gap: "6px", alignItems: "center" }}>
                                <input value={dim.key} onChange={e => setDimensions(prev => prev.map((d, j) => j === i ? { ...d, key: e.target.value } : d))} placeholder="ex: longueur" style={{ ...is, fontSize: "12px" }} onFocus={e => focusIn(e, t)} onBlur={e => focusOut(e, t)} />
                                <input value={dim.value} onChange={e => setDimensions(prev => prev.map((d, j) => j === i ? { ...d, value: e.target.value } : d))} placeholder="ex: 50 cm" style={{ ...is, fontSize: "12px" }} onFocus={e => focusIn(e, t)} onBlur={e => focusOut(e, t)} />
                                <button type="button" onClick={() => setDimensions(prev => prev.filter((_, j) => j !== i))} style={{ width: "28px", height: "36px", display: "flex", alignItems: "center", justifyContent: "center", border: `1px solid ${t.line}`, borderRadius: "4px", background: "transparent", color: t.muted, cursor: "pointer", flexShrink: 0 }}
                                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = "#fecaca"; (e.currentTarget as HTMLElement).style.color = "#dc2626"; }}
                                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = t.line; (e.currentTarget as HTMLElement).style.color = t.muted; }}>
                                    <X size={12} />
                                </button>
                            </div>
                        ))}
                        <button type="button" onClick={() => setDimensions(prev => [...prev, { key: "", value: "" }])}
                            style={{ display: "inline-flex", alignItems: "center", gap: "6px", height: "32px", padding: "0 12px", borderRadius: "4px", border: `1px dashed ${t.line}`, background: "transparent", color: t.muted, fontSize: "12px", cursor: "pointer", alignSelf: "flex-start", transition: "all 0.1s" }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = t.muted; (e.currentTarget as HTMLElement).style.color = t.text; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = t.line; (e.currentTarget as HTMLElement).style.color = t.muted; }}>
                            <Plus size={12} /> Ajouter une dimension
                        </button>
                    </div>
                </div>
                <div>
                    <Label t={t}>Fiche technique (URL PDF)</Label>
                    <div style={{ position: "relative" }}>
                        <FileText size={13} style={{ position: "absolute", left: "11px", top: "50%", transform: "translateY(-50%)", color: t.muted, pointerEvents: "none" }} />
                        <input value={ficheTechnique} onChange={e => setFicheTechnique(e.target.value)} placeholder="https://…/fiche.pdf" style={{ ...is, paddingLeft: "34px" }} onFocus={e => focusIn(e, t)} onBlur={e => focusOut(e, t)} />
                    </div>
                    {ficheTechnique && (
                        <a href={ficheTechnique} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: "5px", marginTop: "5px", fontSize: "11px", color: t.muted, textDecoration: "none" }}>
                            <Eye size={10} /> Prévisualiser le lien
                        </a>
                    )}
                </div>
                <div style={{ height: "1px", background: t.line, margin: isMobile ? "0 -16px" : "0 -22px" }} />
                <div><Label t={t}>Disponibilité</Label>
                    <div style={{ display: "flex", gap: "8px" }}>
                        {([true, false] as const).map(v => (
                            <button key={String(v)} onClick={() => setInStock(v)} style={{ flex: 1, height: "36px", borderRadius: "4px", border: `1px solid ${inStock === v ? t.text : t.line}`, background: inStock === v ? t.text : "transparent", color: inStock === v ? t.surface : t.muted, fontSize: "12px", fontWeight: 600, cursor: "pointer", transition: "all 0.12s" }}>
                                {v ? "En stock" : "Épuisé"}
                            </button>
                        ))}
                    </div>
                </div>
                <div>
                    <Label t={t}>Visibilité</Label>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", background: isHidden ? "rgba(234,179,8,0.06)" : t.bg, border: `1px solid ${isHidden ? "rgba(234,179,8,0.35)" : t.line}`, borderRadius: "4px", cursor: "pointer", transition: "all 0.15s" }} onClick={() => setIsHidden(v => !v)}>
                        <div>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", fontWeight: 500, color: t.text }}>
                                {isHidden ? <EyeOff size={14} color="#ca8a04" /> : <Eye size={14} color={t.muted} />}
                                {isHidden ? "Produit masqué" : "Produit visible"}
                            </div>
                            <div style={{ fontSize: "11px", color: t.muted, marginTop: "2px" }}>
                                {isHidden ? "Invisible pour les clients — accessible uniquement en admin" : "Visible par tous les visiteurs du site"}
                            </div>
                        </div>
                        <div style={{ width: "38px", height: "22px", borderRadius: "11px", background: isHidden ? "#ca8a04" : t.line, transition: "background 0.2s", position: "relative", flexShrink: 0 }}>
                            <div style={{ width: "16px", height: "16px", borderRadius: "50%", background: "#fff", position: "absolute", top: "3px", left: isHidden ? "19px" : "3px", transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
                        </div>
                    </div>
                </div>
                <div>
                    <Label t={t}>Vente</Label>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", background: t.bg, border: `1px solid ${t.line}`, borderRadius: "4px", cursor: "pointer" }} onClick={() => setIsForSell(v => !v)}>
                        <div>
                            <div style={{ fontSize: "13px", fontWeight: 500, color: t.text }}>Produit sur demande</div>
                            <div style={{ fontSize: "11px", color: t.muted, marginTop: "2px" }}>Affiche "Ce produit est disponible à l'achat - contactez-nous dès maintenant pour l'acquérir"</div>
                        </div>
                        <div style={{ width: "38px", height: "22px", borderRadius: "11px", background: isForSell ? t.text : t.line, transition: "background 0.2s", position: "relative", flexShrink: 0 }}>
                            <div style={{ width: "16px", height: "16px", borderRadius: "50%", background: "#fff", position: "absolute", top: "3px", left: isForSell ? "19px" : "3px", transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
                        </div>
                    </div>
                </div>
                <div style={{ height: "1px", background: t.line, margin: isMobile ? "0 -16px" : "0 -22px" }} />
                <div>
                    <Label t={t}>Variantes</Label>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", background: t.bg, border: `1px solid ${t.line}`, borderRadius: "4px", cursor: "pointer" }}
                        onClick={() => { setIsInVariant(v => !v); if (isInVariant) { setVariantLinks([]); setVariantId(null); } }}>
                        <div>
                            <div style={{ fontSize: "13px", fontWeight: 500, color: t.text }}>Ce produit a des variantes</div>
                            <div style={{ fontSize: "11px", color: t.muted, marginTop: "2px" }}>Lier à d'autres produits comme variantes</div>
                        </div>
                        <div style={{ width: "38px", height: "22px", borderRadius: "11px", background: isInVariant ? t.text : t.line, transition: "background 0.2s", position: "relative", flexShrink: 0 }}>
                            <div style={{ width: "16px", height: "16px", borderRadius: "50%", background: "#fff", position: "absolute", top: "3px", left: isInVariant ? "19px" : "3px", transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
                        </div>
                    </div>
                    {isInVariant && (
                        <div style={{ marginTop: "10px", padding: "12px 14px", background: t.bg, border: `1px solid ${t.line}`, borderRadius: "4px", display: "flex", flexDirection: "column", gap: "10px" }}>
                            {variantLinks.length === 0 ? (
                                <div style={{ textAlign: "center", padding: "8px 0" }}>
                                    <p style={{ margin: "0 0 10px", fontSize: "12px", color: t.muted }}>Aucun produit lié</p>
                                    <button onClick={() => setShowVDialog(true)} style={{ display: "inline-flex", alignItems: "center", gap: "6px", height: "32px", padding: "0 14px", borderRadius: "4px", border: `1px solid ${t.line}`, background: t.surface, color: t.text, fontSize: "12px", fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}>
                                        <Search size={12} /> Rechercher des produits
                                    </button>
                                </div>
                            ) : (
                                <>
                                    {variantLinks.map(p => (
                                        <div key={p.id} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                            <Thumb src={p.images[0]} size={30} />
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ fontSize: "12px", fontWeight: 500, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.title}</div>
                                                {p.reference && <div style={{ fontSize: "10px", color: t.muted }}>Réf. {p.reference}</div>}
                                            </div>
                                            <button onClick={() => setVariantLinks(prev => prev.filter(x => x.id !== p.id))} style={{ background: "none", border: "none", cursor: "pointer", color: t.muted, padding: 0, display: "flex" }}><X size={13} /></button>
                                        </div>
                                    ))}
                                    <button onClick={() => setShowVDialog(true)} style={{ display: "inline-flex", alignItems: "center", gap: "6px", height: "28px", padding: "0 10px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "11px", cursor: "pointer", alignSelf: "flex-start" }}>
                                        <Plus size={11} /> Ajouter d'autres
                                    </button>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>
            <div style={{ padding: isMobile ? "12px 16px" : "14px 22px", borderTop: `1px solid ${t.line}`, background: t.bg, display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
                {submitError ? <span style={{ fontSize: "12px", color: "#ef4444" }}>{submitError}</span> : <span />}
                <div style={{ display: "flex", gap: "8px", marginLeft: "auto" }}>
                    <button onClick={onBack} disabled={submitting} style={{ height: "36px", padding: "0 16px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "13px", cursor: "pointer", fontFamily: "inherit" }}>Annuler</button>
                    <button onClick={handleSubmit} disabled={submitting || !title.trim()} style={{ display: "flex", alignItems: "center", gap: "6px", height: "36px", padding: "0 20px", borderRadius: "4px", border: "none", background: t.text, color: t.surface, fontSize: "13px", fontWeight: 600, cursor: submitting || !title.trim() ? "not-allowed" : "pointer", opacity: submitting || !title.trim() ? 0.5 : 1, transition: "opacity 0.15s" }}>
                        {submitting ? <><Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> Enregistrement…</> : <><Check size={13} /> {isEdit ? "Enregistrer" : "Créer le produit"}</>}
                    </button>
                </div>
            </div>
        </div>
    );

    const imagePanel = (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div
                onClick={() => fileRef.current?.click()}
                onDrop={e => { e.preventDefault(); setDragOver(false); uploadFiles(Array.from(e.dataTransfer.files).filter(f => f.type.startsWith("image/"))); }}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                style={{ height: isMobile ? "200px" : "240px", borderRadius: "4px", border: `2px dashed ${dragOver ? t.text : t.line}`, background: dragOver ? t.bg2 : t.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "10px", cursor: uploading ? "not-allowed" : "pointer", transition: "all 0.15s", overflow: "hidden", position: "relative" }}>
                {images.length > 0 ? (
                    <>
                        <img src={withBase(images[0])} style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0 }} />
                        <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "6px", opacity: 0, transition: "opacity 0.15s" }}
                            onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = "1"}
                            onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = "0"}>
                            <ImagePlus size={28} color="#fff" />
                            <span style={{ fontSize: "12px", color: "#fff", fontWeight: 500 }}>Changer l'image principale</span>
                        </div>
                    </>
                ) : uploading ? (
                    <><Loader2 size={28} color={t.muted} style={{ animation: "spin 1s linear infinite" }} /><span style={{ fontSize: "12px", color: t.muted }}>Upload en cours…</span></>
                ) : (
                    <><ImagePlus size={28} color={t.muted} /><span style={{ fontSize: "13px", color: t.muted, fontWeight: 500 }}>Cliquez ou glissez des images</span><span style={{ fontSize: "11px", color: t.muted, opacity: 0.6 }}>JPG, PNG, WebP</span></>
                )}
            </div>
            {images.length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px" }}>
                    {images.map((url, i) => (
                        <div key={i} style={{ position: "relative", aspectRatio: "1", borderRadius: "4px", overflow: "hidden", border: `1px solid ${t.line}`, cursor: "pointer" }}
                            onClick={() => setImages(prev => [prev[i], ...prev.filter((_, j) => j !== i)])}>
                            <img src={withBase(url)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                            {i === 0 && <div style={{ position: "absolute", bottom: "3px", left: "3px", fontSize: "9px", fontWeight: 700, background: t.text, color: t.surface, padding: "1px 5px", borderRadius: "4px" }}>MAIN</div>}
                            <button onClick={e => { e.stopPropagation(); setImages(prev => prev.filter((_, j) => j !== i)); }} style={{ position: "absolute", top: "3px", right: "3px", width: "18px", height: "18px", borderRadius: "50%", border: "none", background: "rgba(220,38,38,0.85)", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><X size={9} /></button>
                        </div>
                    ))}
                    <div onClick={() => fileRef.current?.click()} style={{ aspectRatio: "1", borderRadius: "4px", border: `2px dashed ${t.line}`, background: t.bg, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all 0.15s" }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = t.muted}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = t.line}>
                        <Plus size={16} color={t.muted} />
                    </div>
                </div>
            )}
            <input ref={fileRef} type="file" multiple accept="image/*" style={{ display: "none" }} onChange={e => { uploadFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
            {uploadError && <p style={{ margin: 0, fontSize: "12px", color: "#ef4444" }}>{uploadError}</p>}
        </div>
    );

    return (
        <>
            {showVDialog && <VariantDialogFull onClose={() => setShowVDialog(false)} onConfirm={handleVariantConfirm} t={t} />}
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: "6px", height: "34px", padding: "0 12px", borderRadius: "4px", border: `1px solid ${t.line}`, background: t.surface, color: t.muted, fontSize: "12px", cursor: "pointer", flexShrink: 0 }}>
                        <ArrowLeft size={13} /> Retour
                    </button>
                    <div>
                        <h1 style={{ margin: 0, fontSize: isMobile ? "16px" : "20px", fontWeight: 700, color: t.text, letterSpacing: "-0.03em" }}>
                            {isEdit ? `Modifier — ${initial!.title}` : "Nouveau produit"}
                        </h1>
                        <p style={{ margin: "2px 0 0", fontSize: "13px", color: t.muted }}>
                            {isEdit ? "Mettez à jour les informations du produit" : "Remplissez les informations du produit"}
                        </p>
                    </div>
                </div>
                {isMobile ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                        {imagePanel}
                        {formFields}
                    </div>
                ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: "20px", alignItems: "start" }}>
                        {imagePanel}
                        {formFields}
                    </div>
                )}
            </div>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </>
    );
}

const PAGE_SIZE = 20;

export default function ProductsPage() {
    const { t } = useTheme();
    const isMobile = useIsMobile();
    const [view, setView] = useState<PageView>("list");
    const [activeProduct, setActiveProduct] = useState<Product | null>(null);
    const [products, setProducts] = useState<Product[]>([]);
    const [pagination, setPagination] = useState<Pagination | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [inputVal, setInputVal] = useState("");
    const [viewMode, setViewMode] = useState<ViewMode>("list");
    const [states, setStates] = useState<Record<number, PState>>({});
    const [focused, setFocused] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

    // ── Selection state ───────────────────────────────────────────────────────
    // selectedIds = Set of IDs explicitly selected on current page
    // allPagesSelected = flag meaning "all N products across all pages are selected"
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [allPagesSelected, setAllPagesSelected] = useState(false);
    const [bulkBusy, setBulkBusy] = useState(false);
    const [showBulkDiscount, setShowBulkDiscount] = useState(false);
    const someSelectedHidden = allPagesSelected
        ? products.some(p => p.isHidden)  // approximate from current page
        : products.filter(p => selectedIds.has(p.id)).some(p => p.isHidden);

    const totalCount = pagination?.total ?? 0;

    // Current page product IDs
    const pageIds = products.map(p => p.id);
    const allPageSelected = pageIds.length > 0 && pageIds.every(id => selectedIds.has(id));
    const somePageSelected = pageIds.some(id => selectedIds.has(id));
    const selectionCount = allPagesSelected ? totalCount : selectedIds.size;

    const load = useCallback(async (p: number, q: string) => {
        setLoading(true); setError(null);
        try {
            const params = new URLSearchParams({ "pagination[page]": String(p), "pagination[pageSize]": String(PAGE_SIZE) });
            if (q.trim()) params.set("search", q.trim());
            params.set("admin", "1");
            const res = await api.get<{ success: boolean; data: RawProduct[]; pagination: Pagination }>(`/api/products?${params}`);
            const norm = (res.data ?? []).map(normalise);
            setProducts(norm);
            setPagination(res.pagination ?? null);
            setStates(prev => { const next: Record<number, PState> = {}; for (const pr of norm) next[pr.id] = prev[pr.id] ?? defState(); return next; });
        } catch (err) { setError(err instanceof Error ? err.message : "Erreur de chargement"); setProducts([]); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { load(page, search); }, [page, search, load]);

    // Clear selection when page changes
    useEffect(() => {
        if (!allPagesSelected) {
            setSelectedIds(new Set());
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, search]);

    function handleSearch(val: string) {
        setInputVal(val);
        if (debounce.current) clearTimeout(debounce.current);
        debounce.current = setTimeout(() => { setPage(1); setSearch(val); }, 350);
    }

    function patch(id: number, p: Partial<PState>) {
        setStates(prev => ({ ...prev, [id]: { ...(prev[id] ?? defState()), ...p } }));
    }

    // ── Selection handlers ────────────────────────────────────────────────────

    function toggleSelectProduct(id: number) {
        setAllPagesSelected(false);
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id); else next.add(id);
            return next;
        });
    }

    function toggleSelectPage() {
        setAllPagesSelected(false);
        if (allPageSelected) {
            setSelectedIds(prev => {
                const next = new Set(prev);
                pageIds.forEach(id => next.delete(id));
                return next;
            });
        } else {
            setSelectedIds(prev => {
                const next = new Set(prev);
                pageIds.forEach(id => next.add(id));
                return next;
            });
        }
    }

    function selectAllPages() {
        setAllPagesSelected(true);
        setSelectedIds(new Set(pageIds));
    }

    function clearSelection() {
        setSelectedIds(new Set());
        setAllPagesSelected(false);
    }

    // ── Fetch all IDs for bulk ops when allPagesSelected ──────────────────────
    async function doGlobalHide(hidden: boolean) {
        setBulkBusy(true);
        try {
            await api.patch('/api/products/bulk-hidden', { isHidden: hidden });
            await load(page, search);
        } finally { setBulkBusy(false); }
    }

    async function getAllIds(): Promise<number[]> {
        if (!allPagesSelected) return Array.from(selectedIds);
        try {
            const allIds: number[] = [];
            let p = 1;
            const size = 100;
            while (true) {
                const params = new URLSearchParams({
                    "pagination[page]": String(p),
                    "pagination[pageSize]": String(size),
                });
                if (search.trim()) params.set("search", search.trim());
                params.set("admin", "1");
                const res = await api.get<{ success: boolean; data: RawProduct[]; pagination: Pagination }>(`/api/products?${params}`);
                const batch = (res.data ?? []).map((pr: RawProduct) => pr.id);
                allIds.push(...batch);
                if (batch.length < size) break;
                p++;
            }
            return allIds;
        } catch {
            return Array.from(selectedIds);
        }
    }

    // ── Bulk actions ──────────────────────────────────────────────────────────

    async function doBulkHide(hidden: boolean) {
        setBulkBusy(true);
        try {
            if (allPagesSelected) {
                // Use the fast global endpoint
                await api.patch('/api/products/bulk-hidden', { isHidden: hidden });
            } else {
                const ids = Array.from(selectedIds);
                await Promise.all(ids.map(id =>
                    api.patch(`/api/products/${id}/hidden`, { isHidden: hidden }).catch(() => { })
                ));
            }
            await load(page, search);
            clearSelection();
        } finally { setBulkBusy(false); }
    }
    async function doBulkDiscount(mode: DiscountMode, value: number) {
        setBulkBusy(true);
        setShowBulkDiscount(false);
        try {
            const body = mode === 'euro'
                ? { discountMode: 'euro', discountEuro: value }
                : { discountMode: 'percent', discountPercent: value };

            if (allPagesSelected) {
                // No ids = apply to all
                await api.patch('/api/products/bulk-discount', body);
            } else {
                const ids = Array.from(selectedIds);
                await api.patch('/api/products/bulk-discount', { ...body, ids });
            }

            await load(page, search);
            clearSelection();
        } finally { setBulkBusy(false); }
    }

    async function doBulkDelete() {
        if (!confirm(`Supprimer ${selectionCount} produit${selectionCount !== 1 ? "s" : ""} ? Cette action est irréversible.`)) return;
        setBulkBusy(true);
        try {
            const ids = await getAllIds();
            await Promise.all(ids.map(id => api.delete(`/api/products/${id}`).catch(() => { })));
            const np = products.length <= ids.filter(id => pageIds.includes(id)).length && page > 1 ? page - 1 : page;
            setPage(np);
            await load(np, search);
            clearSelection();
        } finally { setBulkBusy(false); }
    }

    // ── Single product actions ────────────────────────────────────────────────

    async function doDelete(id: number) {
        patch(id, { busy: true, mode: "idle" });
        try {
            await api.delete(`/api/products/${id}`);
            const np = products.length === 1 && page > 1 ? page - 1 : page;
            setPage(np); await load(np, search);
        } catch { patch(id, { busy: false }); }
    }

    async function doToggleStock(product: Product) {
        const next = !product.inStock;
        setProducts(prev => prev.map(p => p.id === product.id ? { ...p, inStock: next } : p));
        patch(product.id, { busy: true });
        try {
            await api.patch(`/api/products/${product.id}/stock`, { inStock: next });
        } catch {
            setProducts(prev => prev.map(p => p.id === product.id ? { ...p, inStock: product.inStock } : p));
        } finally {
            patch(product.id, { busy: false });
        }
    }

    async function doToggleHidden(product: Product) {
        const next = !product.isHidden;
        setProducts(prev => prev.map(p => p.id === product.id ? { ...p, isHidden: next } : p));
        patch(product.id, { busy: true });
        try {
            await api.patch(`/api/products/${product.id}/hidden`, { isHidden: next });
        } catch {
            setProducts(prev => prev.map(p => p.id === product.id ? { ...p, isHidden: product.isHidden } : p));
        } finally {
            patch(product.id, { busy: false });
        }
    }

    async function doDiscount(id: number, mode: DiscountMode, value: number) {
        patch(id, { busy: true, mode: "idle" });
        try {
            const body = mode === "euro"
                ? { discountMode: "euro", discountEuro: value }
                : { discountMode: "percent", discountPercent: value };
            const res = await api.patch<{ success: boolean; data: RawProduct }>(`/api/products/${id}/discount`, body);
            const updated = normalise(res.data);
            setProducts(prev => prev.map(p => p.id === id ? updated : p));
        } catch {
            load(page, search);
        } finally {
            patch(id, { busy: false, mode: "idle" });
        }
    }

    function goEdit(product: Product) { setActiveProduct(product); setView("edit"); }
    function goView(product: Product) { setActiveProduct(product); setView("view"); }

    function rowProps(product: Product): RowProps {
        const s = states[product.id] ?? defState();
        return {
            product, mode: s.mode, busy: s.busy || bulkBusy,
            selected: selectedIds.has(product.id),
            onToggleSelect: () => toggleSelectProduct(product.id),
            onAskDelete: () => patch(product.id, { mode: "confirm-delete" }),
            onConfirmDelete: () => doDelete(product.id),
            onCancelDelete: () => patch(product.id, { mode: "idle" }),
            onToggleStock: () => doToggleStock(product),
            onOpenDiscount: () => patch(product.id, { mode: "set-discount" }),
            onSaveDiscount: (mode, val) => doDiscount(product.id, mode, val),
            onCancelDiscount: () => patch(product.id, { mode: "idle" }),
            onToggleHidden: () => doToggleHidden(product),
            onEdit: () => goEdit(product),
            onView: () => goView(product),
            t,
        };
    }

    const totalPages = pagination?.totalPages ?? 1;
    const total = pagination?.total ?? 0;

    if (view === "create") return <ProductForm t={t} isMobile={isMobile} onBack={() => setView("list")} onSaved={() => { setView("list"); setPage(1); load(1, search); }} />;
    if (view === "edit" && activeProduct) return <ProductForm initial={activeProduct} t={t} isMobile={isMobile} onBack={() => setView("list")} onSaved={() => { setView("list"); load(page, search); }} />;
    if (view === "view" && activeProduct) return <ProductPreview product={activeProduct} t={t} isMobile={isMobile} onBack={() => setView("list")} onEdit={() => setView("edit")} />;

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

            {/* Bulk discount modal */}
            {showBulkDiscount && (
                <BulkDiscountModal
                    count={selectionCount}
                    onSave={doBulkDiscount}
                    onCancel={() => setShowBulkDiscount(false)}
                    busy={bulkBusy}
                    t={t}
                />
            )}

            {isMobile ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <div>
                            <h1 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: t.text, letterSpacing: "-0.03em" }}>Produits</h1>
                            <p style={{ margin: "2px 0 0", fontSize: "12px", color: t.muted }}>{loading ? "Chargement…" : `${total} produit${total !== 1 ? "s" : ""}`}</p>
                        </div>
                        <div style={{ display: "flex", gap: "6px" }}>
                            <button onClick={() => setSearchOpen(v => !v)} style={{ width: "36px", height: "36px", borderRadius: "6px", border: `1px solid ${searchOpen ? t.muted : t.line}`, background: searchOpen ? t.bg2 : t.surface, color: searchOpen ? t.text : t.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <Search size={15} />
                            </button>
                            <div style={{ display: "flex", gap: "2px", padding: "3px", background: t.bg, border: `1px solid ${t.line}`, borderRadius: "6px" }}>
                                {(["list", "grid"] as ViewMode[]).map(v => (
                                    <button key={v} onClick={() => setViewMode(v)} style={{ width: "30px", height: "30px", borderRadius: "4px", display: "flex", alignItems: "center", justifyContent: "center", border: "none", cursor: "pointer", background: viewMode === v ? t.surface : "transparent", color: viewMode === v ? t.text : t.muted, boxShadow: viewMode === v ? `0 0 0 1px ${t.line}` : "none" }}>
                                        {v === "list" ? <List size={13} /> : <LayoutGrid size={13} />}
                                    </button>
                                ))}
                            </div>
                            <button onClick={() => doGlobalHide(true)} disabled={bulkBusy} title="Tout masquer"
                                style={{ width: "36px", height: "36px", borderRadius: "6px", border: "1px solid rgba(234,179,8,0.4)", background: "rgba(234,179,8,0.08)", color: "#ca8a04", cursor: bulkBusy ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <EyeOff size={14} />
                            </button>
                            <button onClick={() => doGlobalHide(false)} disabled={bulkBusy} title="Tout afficher"
                                style={{ width: "36px", height: "36px", borderRadius: "6px", border: `1px solid ${t.line}`, background: t.surface, color: t.muted, cursor: bulkBusy ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <Eye size={14} />
                            </button>
                            <button onClick={() => setView("create")} style={{ height: "36px", padding: "0 12px", borderRadius: "6px", border: "none", background: t.text, color: t.surface, fontSize: "12px", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: "5px" }}>
                                <Plus size={13} /> Nouveau
                            </button>
                        </div>
                    </div>
                    {searchOpen && (
                        <div style={{ position: "relative" }}>
                            <Search size={13} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: t.muted, pointerEvents: "none" }} />
                            <input autoFocus value={inputVal} onChange={e => handleSearch(e.target.value)}
                                placeholder="Rechercher un produit…"
                                style={{ width: "100%", height: "40px", paddingLeft: "36px", paddingRight: "12px", boxSizing: "border-box", fontSize: "14px", color: t.text, background: t.surface, border: `1px solid ${t.muted}`, borderRadius: "6px", outline: "none" }} />
                        </div>
                    )}
                </div>
            ) : (
                <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: "16px", flexWrap: "wrap" }}>
                    <div>
                        <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 700, color: t.text, letterSpacing: "-0.03em" }}>Produits</h1>
                        <p style={{ margin: "3px 0 0", fontSize: "13px", color: t.muted }}>{loading ? "Chargement…" : `${total} produit${total !== 1 ? "s" : ""}`}</p>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <div style={{ position: "relative" }}>
                            <Search size={13} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: t.muted, opacity: 0.6, pointerEvents: "none" }} />
                            <input value={inputVal} onChange={e => handleSearch(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} placeholder="Rechercher…" style={{ height: "34px", paddingLeft: "32px", paddingRight: "12px", width: "210px", fontSize: "13px", color: t.text, background: t.surface, border: `1px solid ${focused ? t.muted : t.line}`, borderRadius: "4px", outline: "none", transition: "border-color 0.15s" }} />
                        </div>
                        <div style={{ display: "flex", gap: "2px", padding: "3px", background: t.bg, border: `1px solid ${t.line}`, borderRadius: "4px" }}>
                            {(["list", "grid"] as ViewMode[]).map(v => (
                                <button key={v} onClick={() => setViewMode(v)} style={{ width: "28px", height: "28px", borderRadius: "4px", display: "flex", alignItems: "center", justifyContent: "center", border: "none", cursor: "pointer", background: viewMode === v ? t.surface : "transparent", color: viewMode === v ? t.text : t.muted, boxShadow: viewMode === v ? `0 0 0 1px ${t.line}` : "none", transition: "background 0.12s, color 0.12s" }}>
                                    {v === "list" ? <List size={14} /> : <LayoutGrid size={14} />}
                                </button>
                            ))}
                        </div>
                        <button
                            onClick={() => doGlobalHide(true)}
                            disabled={bulkBusy}
                            title="Masquer tous les produits"
                            style={{
                                display: "flex", alignItems: "center", gap: "6px",
                                height: "34px", padding: "0 12px", borderRadius: "4px",
                                border: "1px solid rgba(234,179,8,0.4)",
                                background: "rgba(234,179,8,0.08)", color: "#ca8a04",
                                fontSize: "12px", fontWeight: 600, cursor: bulkBusy ? "not-allowed" : "pointer",
                                opacity: bulkBusy ? 0.5 : 1,
                            }}
                        >
                            <EyeOff size={13} /> Tout masquer
                        </button>
                        <button
                            onClick={() => doGlobalHide(false)}
                            disabled={bulkBusy}
                            title="Afficher tous les produits"
                            style={{
                                display: "flex", alignItems: "center", gap: "6px",
                                height: "34px", padding: "0 12px", borderRadius: "4px",
                                border: `1px solid ${t.line}`,
                                background: t.surface, color: t.muted,
                                fontSize: "12px", cursor: bulkBusy ? "not-allowed" : "pointer",
                                opacity: bulkBusy ? 0.5 : 1,
                            }}
                        >
                            <Eye size={13} /> Tout afficher
                        </button>
                        <button onClick={() => setView("create")} style={{ display: "flex", alignItems: "center", gap: "6px", height: "34px", padding: "0 14px", borderRadius: "4px", border: "none", background: t.text, color: t.surface, fontSize: "13px", fontWeight: 600, cursor: "pointer", flexShrink: 0, transition: "opacity 0.15s" }}
                            onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = "0.82"}
                            onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = "1"}>
                            <Plus size={14} /> Nouveau produit
                        </button>
                    </div>
                </div>
            )}

            {/* Bulk action bar */}
            {selectionCount > 0 && (
                <BulkActionBar
                    selectedCount={selectionCount}
                    totalCount={totalCount}
                    allPagesSelected={allPagesSelected}
                    onSelectAllPages={selectAllPages}
                    onClearSelection={clearSelection}
                    someHidden={someSelectedHidden}
                    onBulkHide={() => doBulkHide(true)}
                    onBulkShow={() => doBulkHide(false)}
                    onBulkDiscount={() => setShowBulkDiscount(true)}
                    onBulkDelete={doBulkDelete}
                    busy={bulkBusy}
                    t={t}
                />
            )}

            {error && (
                <div style={{ background: "rgba(220,38,38,0.08)", border: "1px solid #fecaca", borderRadius: "4px", padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
                    <span style={{ fontSize: "13px", color: "#ef4444" }}>{error}</span>
                    <button onClick={() => load(page, search)} style={{ height: "28px", padding: "0 12px", borderRadius: "4px", border: "1px solid #fecaca", background: "transparent", color: "#ef4444", fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}>Réessayer</button>
                </div>
            )}

            {loading ? (
                isMobile ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        {Array.from({ length: 5 }).map((_, i) => (
                            <div key={i} style={{ height: "84px", borderRadius: "8px", background: t.bg2, animation: "pulse 1.4s ease-in-out infinite", animationDelay: `${i * 0.08}s` }} />
                        ))}
                        <style>{`@keyframes pulse { 0%,100%{opacity:.4} 50%{opacity:.8} }`}</style>
                    </div>
                ) : (
                    <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: "4px", padding: "80px 20px", textAlign: "center", fontSize: "13px", color: t.muted }}>Chargement…</div>
                )
            ) : !error && products.length === 0 ? (
                <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: isMobile ? "8px" : "4px", padding: "80px 20px", textAlign: "center" }}>
                    <p style={{ margin: 0, fontSize: "14px", fontWeight: 500, color: t.text }}>Aucun produit</p>
                    {search && <p style={{ margin: "4px 0 0", fontSize: "12px", color: t.muted }}>Aucun résultat pour « {search} »</p>}
                </div>
            ) : isMobile ? (
                viewMode === "list" ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        {products.map(p => <MobileProductCard key={p.id} {...rowProps(p)} />)}
                    </div>
                ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                        {products.map(p => <ProductCard key={p.id} {...rowProps(p)} />)}
                    </div>
                )
            ) : viewMode === "list" ? (
                <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: "4px", overflow: "hidden" }}>
                    {/* List header with select-all for current page */}
                    <div style={{ display: "grid", gridTemplateColumns: "32px 44px 1fr 100px 160px 60px 40px 176px", padding: "0 16px", height: "36px", alignItems: "center", gap: "10px", borderBottom: `1px solid ${t.line}`, background: t.bg }}>
                        <Checkbox checked={allPageSelected} indeterminate={somePageSelected && !allPageSelected} onChange={toggleSelectPage} t={t} />
                        {["", "Produit", "Catégorie", "Prix", "Stock", "Vis.", ""].map((h, i) => (
                            <span key={i} style={{ fontSize: "10px", fontWeight: 600, color: t.muted, letterSpacing: "0.08em", textTransform: "uppercase", opacity: 0.7 }}>{h}</span>
                        ))}
                    </div>
                    {products.map((p, i) => <ListRow key={p.id} {...rowProps(p)} isLast={i === products.length - 1} />)}
                </div>
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: "14px" }}>
                    {products.map(p => <ProductCard key={p.id} {...rowProps(p)} />)}
                </div>
            )}

            {!loading && totalPages > 1 && (
                isMobile ? (
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", paddingTop: "4px" }}>
                        <button disabled={page === 1} onClick={() => setPage(p => p - 1)} style={{ width: "36px", height: "36px", borderRadius: "6px", border: `1px solid ${t.line}`, background: t.surface, color: page === 1 ? t.muted : t.text, cursor: page === 1 ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <ChevronLeft size={16} />
                        </button>
                        <span style={{ fontSize: "13px", color: t.muted, fontWeight: 500 }}>{page} / {totalPages}</span>
                        <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} style={{ width: "36px", height: "36px", borderRadius: "6px", border: `1px solid ${t.line}`, background: t.surface, color: page === totalPages ? t.muted : t.text, cursor: page === totalPages ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <ChevronRight size={16} />
                        </button>
                    </div>
                ) : (
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 0" }}>
                        <span style={{ fontSize: "12px", color: t.muted }}>Page {page} sur {totalPages} · {total} au total</span>
                        <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
                            <PBtn label={<ChevronLeft size={13} />} disabled={page === 1} onClick={() => setPage(p => p - 1)} t={t} />
                            {buildPages(page, totalPages).map((p, i) =>
                                p === "…"
                                    ? <span key={`e${i}`} style={{ padding: "0 4px", fontSize: "12px", color: t.muted, display: "flex", alignItems: "center" }}>…</span>
                                    : <PBtn key={p} label={String(p)} disabled={p === page} active={p === page} onClick={() => setPage(p as number)} t={t} />
                            )}
                            <PBtn label={<ChevronRight size={13} />} disabled={page === totalPages} onClick={() => setPage(p => p + 1)} t={t} />
                        </div>
                    </div>
                )
            )}
        </div>
    );
}