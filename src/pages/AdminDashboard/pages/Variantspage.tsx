import { useState, useEffect, useCallback, useRef } from "react";
import { useTheme } from "../../../context/ThemeContext";
import { api } from "../../../services/api";
import {
    Layers2, Package, ChevronDown,
    Trash2, X, Check, Loader2, Search, Link2, Unlink,
    Tag, ToggleRight, ChevronLeft, ChevronRight,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface CategoryNode {
    id: number; name: string; slug: string; sub: CategoryNode | null;
}
interface Product {
    id: number; title: string; slug: string; reference: string | null;
    price: number | null; discountPercent: number; images: string[];
    inStock: boolean; categoryId: number | null; category: CategoryNode | null;
    isInVariant: boolean; variantId: string | null; createdAt: string;
}
interface RawProduct {
    id: number; title: string; slug: string; reference: string | null;
    price: string | number | null; discountPercent: string | number;
    images: string[] | string; inStock: number | boolean;
    categoryId: number | null; category: CategoryNode | null;
    isInVariant: number | boolean; variantId: string | null;
    createdAt: string;
}
interface VariantGroup { variantId: string; products: Product[]; }
interface Pagination { page: number; pageSize: number; total: number; totalPages: number; }

// ─── Helpers ──────────────────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const API_URL = (import.meta as any).env?.VITE_API_URL ?? "";

function withBase(src?: string): string | undefined {
    if (!src) return undefined;
    if (src.startsWith("http") || src.startsWith("blob:") || src.startsWith("data:")) return src;
    return `${API_URL}${src}`;
}

function normalise(raw: RawProduct): Product {
    return {
        id: raw.id, title: raw.title ?? "", slug: raw.slug ?? "",
        reference: raw.reference ?? null,
        price: raw.price != null ? parseFloat(String(raw.price)) : null,
        discountPercent: parseInt(String(raw.discountPercent ?? 0), 10),
        images: Array.isArray(raw.images) ? raw.images
            : typeof raw.images === "string"
                ? (() => { try { return JSON.parse(raw.images as string); } catch { return []; } })()
                : [],
        inStock: Boolean(Number(raw.inStock)),
        categoryId: raw.categoryId ?? null,
        category: raw.category ?? null,
        isInVariant: Boolean(Number(raw.isInVariant)),
        variantId: raw.variantId ?? null,
        createdAt: raw.createdAt ?? "",
    };
}

function fmtPrice(p: number | null) { return p == null || isNaN(p) ? "—" : `${p.toFixed(2)} €`; }
function leafName(cat: CategoryNode | null) {
    if (!cat) return "—";
    let n = cat;
    while (n.sub) n = n.sub;
    return n.name;
}

async function unlinkProduct(productId: number): Promise<void> {
    await api.patch(`/api/products/${productId}/variant`, { isInVariant: false, variantId: null });
}
async function dissolveGroup(products: Product[]): Promise<void> {
    await Promise.all(products.map(p => unlinkProduct(p.id)));
}

function buildPages(cur: number, total: number): (number | "…")[] {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const out: (number | "…")[] = [1];
    if (cur > 3) out.push("…");
    for (let p = Math.max(2, cur - 1); p <= Math.min(total - 1, cur + 1); p++) out.push(p);
    if (cur < total - 2) out.push("…");
    out.push(total);
    return out;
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

// ─── Thumb ────────────────────────────────────────────────────────────────────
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
        <span style={{ display: "inline-flex", alignItems: "center", height: "18px", padding: "0 7px", borderRadius: "4px", fontSize: "9px", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", whiteSpace: "nowrap", background: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
            {inStock ? "En stock" : "Épuisé"}
        </span>
    );
}

function PBtn({ label, disabled, active = false, onClick, t }: {
    label: React.ReactNode; disabled: boolean; active?: boolean;
    onClick: () => void; t: ReturnType<typeof useTheme>["t"];
}) {
    return (
        <button disabled={disabled} onClick={onClick} style={{ height: "28px", minWidth: "28px", padding: "0 6px", fontSize: "12px", fontWeight: active ? 600 : 400, border: `1px solid ${active ? t.text : t.line}`, borderRadius: "4px", background: active ? t.text : "transparent", color: active ? t.surface : disabled ? t.muted : t.text, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled && !active ? 0.45 : 1, display: "flex", alignItems: "center", justifyContent: "center", transition: "background 0.1s" }}>
            {label}
        </button>
    );
}

// ─── Add to variant dialog ────────────────────────────────────────────────────
function AddToVariantDialog({ variantId, existingIds, onClose, onAdded, t, isMobile }: {
    variantId: string; existingIds: number[];
    onClose: () => void; onAdded: () => void;
    t: ReturnType<typeof useTheme>["t"];
    isMobile: boolean;
}) {
    const [q, setQ] = useState("");
    const [results, setResults] = useState<Product[]>([]);
    const [selected, setSelected] = useState<number[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const debRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (!q.trim()) { setResults([]); return; }
        setLoading(true);
        if (debRef.current) clearTimeout(debRef.current);
        debRef.current = setTimeout(async () => {
            try {
                const res = await api.get<{ success: boolean; data: RawProduct[] }>(
                    `/api/products?search=${encodeURIComponent(q.trim())}&pagination[pageSize]=15&admin=1`
                );
                setResults((res.data ?? []).map(normalise).filter(p => !existingIds.includes(p.id)));
            } catch { setResults([]); }
            finally { setLoading(false); }
        }, 300);
    }, [existingIds, q]);

    async function save() {
        if (!selected.length) return;
        setSaving(true); setSaveError(null);
        try {
            await Promise.all(selected.map(id =>
                api.patch(`/api/products/${id}/variant`, { isInVariant: true, variantId })
            ));
            onAdded();
        } catch (e) {
            setSaveError(e instanceof Error ? e.message : "Erreur");
            setSaving(false);
        }
    }

    function toggle(id: number) {
        setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    }

    return (
        <>
            <style>{`@keyframes modalInMobile { from{opacity:0;transform:translateY(100%)} to{opacity:1;transform:translateY(0)} }`}</style>
            <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", backdropFilter: "blur(2px)", zIndex: 100 }} />
            <div style={{
                position: "fixed",
                // Mobile: bottom sheet; Desktop: centered
                ...(isMobile ? {
                    bottom: 0, left: 0, right: 0, top: "auto",
                    borderRadius: "12px 12px 0 0",
                    maxHeight: "85dvh",
                    animation: "modalInMobile 0.28s cubic-bezier(0.22,1,0.36,1)",
                } : {
                    top: "50%", left: "50%", transform: "translate(-50%, -50%)",
                    width: "460px", maxWidth: "95vw", maxHeight: "75vh",
                    borderRadius: "4px",
                }),
                background: t.surface,
                border: `1px solid ${t.line}`,
                zIndex: 101,
                display: "flex", flexDirection: "column", overflow: "hidden",
                boxShadow: "0 24px 64px rgba(0,0,0,0.25)",
            }}>
                {/* Mobile drag handle */}
                {isMobile && (
                    <div style={{ display: "flex", justifyContent: "center", padding: "10px 0 4px" }}>
                        <div style={{ width: "36px", height: "4px", borderRadius: "2px", background: t.line }} />
                    </div>
                )}
                <div style={{ padding: "18px 20px 14px", borderBottom: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div>
                        <div style={{ fontSize: isMobile ? "14px" : "15px", fontWeight: 700, color: t.text }}>Ajouter à ce groupe</div>
                        <div style={{ fontSize: "11px", color: t.muted, marginTop: "2px", fontFamily: "monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: isMobile ? "260px" : "340px" }}>{variantId}</div>
                    </div>
                    <button onClick={onClose} style={{ width: "28px", height: "28px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <X size={13} />
                    </button>
                </div>
                <div style={{ padding: "12px 20px", borderBottom: `1px solid ${t.line}`, position: "relative" }}>
                    <Search size={13} style={{ position: "absolute", left: "32px", top: "50%", transform: "translateY(-50%)", color: t.muted, pointerEvents: "none" }} />
                    <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un produit…"
                        style={{ height: isMobile ? "40px" : "36px", padding: "0 12px 0 34px", fontSize: "13px", color: t.text, background: t.bg, border: `1px solid ${t.line}`, borderRadius: "4px", outline: "none", width: "100%", boxSizing: "border-box" }} />
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: "8px 12px" }}>
                    {loading && <div style={{ padding: "20px", textAlign: "center", fontSize: "12px", color: t.muted }}>Recherche…</div>}
                    {!loading && q.trim() && !results.length && <div style={{ padding: "20px", textAlign: "center", fontSize: "12px", color: t.muted }}>Aucun résultat</div>}
                    {!loading && !q.trim() && <div style={{ padding: "20px", textAlign: "center", fontSize: "12px", color: t.muted }}>Saisissez un terme de recherche</div>}
                    {results.map(p => {
                        const checked = selected.includes(p.id);
                        return (
                            <div key={p.id} onClick={() => toggle(p.id)}
                                style={{ display: "flex", alignItems: "center", gap: "10px", padding: isMobile ? "10px" : "8px 10px", borderRadius: "4px", cursor: "pointer", background: checked ? t.bg : "transparent", marginBottom: "2px", transition: "background 0.1s" }}
                                onMouseEnter={e => { if (!checked) (e.currentTarget as HTMLElement).style.background = t.bg; }}
                                onMouseLeave={e => { if (!checked) (e.currentTarget as HTMLElement).style.background = "transparent"; }}
                            >
                                <div style={{ width: "18px", height: "18px", borderRadius: "4px", border: `2px solid ${checked ? t.text : t.line}`, background: checked ? t.text : "transparent", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.1s" }}>
                                    {checked && <Check size={11} color={t.surface} />}
                                </div>
                                <Thumb src={p.images[0]} size={32} />
                                <div style={{ minWidth: 0, flex: 1 }}>
                                    <div style={{ fontSize: "13px", fontWeight: 500, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.title}</div>
                                    <div style={{ fontSize: "11px", color: t.muted }}>{fmtPrice(p.price)}{p.reference ? ` · Réf. ${p.reference}` : ""}</div>
                                </div>
                                {p.isInVariant && (
                                    <span style={{ fontSize: "9px", fontWeight: 700, padding: "2px 5px", borderRadius: "4px", background: t.bg2, color: t.muted, border: `1px solid ${t.line}`, flexShrink: 0 }}>VARIANTE</span>
                                )}
                            </div>
                        );
                    })}
                </div>
                <div style={{ padding: isMobile ? "14px 20px 28px" : "14px 20px", borderTop: `1px solid ${t.line}`, background: t.bg, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "12px", color: saveError ? "#ef4444" : t.muted }}>
                        {saveError ?? `${selected.length} sélectionné${selected.length > 1 ? "s" : ""}`}
                    </span>
                    <div style={{ display: "flex", gap: "8px" }}>
                        <button onClick={onClose} disabled={saving} style={{ height: isMobile ? "40px" : "34px", padding: "0 14px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}>Annuler</button>
                        <button onClick={save} disabled={saving || !selected.length}
                            style={{ display: "flex", alignItems: "center", gap: "5px", height: isMobile ? "40px" : "34px", padding: "0 16px", borderRadius: "4px", border: "none", background: t.text, color: t.surface, fontSize: "12px", fontWeight: 600, cursor: saving || !selected.length ? "not-allowed" : "pointer", opacity: saving || !selected.length ? 0.45 : 1 }}>
                            {saving ? <Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} /> : <Link2 size={12} />}
                            Ajouter {selected.length > 0 ? `(${selected.length})` : ""}
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}

// ─── Variant Group Card ───────────────────────────────────────────────────────
function VariantGroupCard({ group, onRefresh, t, isMobile }: {
    group: VariantGroup; onRefresh: () => void;
    t: ReturnType<typeof useTheme>["t"];
    isMobile: boolean;
}) {
    const [expanded,        setExpanded]        = useState(false);
    const [showAddDialog,   setShowAddDialog]   = useState(false);
    const [unlinkTarget,    setUnlinkTarget]    = useState<Product | null>(null);
    const [unlinkBusy,      setUnlinkBusy]      = useState(false);
    const [dissolveConfirm, setDissolveConfirm] = useState(false);
    const [dissolveBusy,    setDissolveBusy]    = useState(false);
    const [dissolveError,   setDissolveError]   = useState<string | null>(null);

    async function doUnlink() {
        if (!unlinkTarget) return;
        setUnlinkBusy(true);
        try { await unlinkProduct(unlinkTarget.id); setUnlinkTarget(null); onRefresh(); }
        catch { setUnlinkBusy(false); }
    }

    async function doDissolve() {
        setDissolveBusy(true); setDissolveError(null);
        try { await dissolveGroup(group.products); setDissolveConfirm(false); onRefresh(); }
        catch (e) { setDissolveError(e instanceof Error ? e.message : "Erreur"); setDissolveBusy(false); }
    }

    const shortId = group.variantId.length > 36 ? group.variantId.slice(0, 36) + "…" : group.variantId;

    const confirmModalStyle: React.CSSProperties = {
        position: "fixed",
        ...(isMobile ? {
            bottom: 0, left: 0, right: 0, top: "auto",
            borderRadius: "12px 12px 0 0",
            padding: "20px 20px 32px",
        } : {
            top: "50%", left: "50%", transform: "translate(-50%, -50%)",
            width: "380px", maxWidth: "95vw",
            borderRadius: "4px",
            padding: "24px",
        }),
        background: t.surface,
        border: `1px solid ${t.line}`,
        zIndex: 101,
        boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
        display: "flex", flexDirection: "column", alignItems: "center", gap: "16px",
    };

    return (
        <>
            {/* Unlink confirmation */}
            {unlinkTarget && (
                <>
                    <div onClick={() => { if (!unlinkBusy) setUnlinkTarget(null); }} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", backdropFilter: "blur(2px)", zIndex: 100 }} />
                    <div style={confirmModalStyle}>
                        {isMobile && (
                            <div style={{ width: "36px", height: "4px", borderRadius: "2px", background: t.line, marginBottom: "-4px" }} />
                        )}
                        <div style={{ width: "44px", height: "44px", borderRadius: "4px", background: "rgba(220,38,38,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <Unlink size={20} color="#dc2626" />
                        </div>
                        <div style={{ textAlign: "center" }}>
                            <p style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: t.text }}>Retirer du groupe ?</p>
                            <p style={{ margin: "6px 0 0", fontSize: "13px", color: t.muted, lineHeight: 1.5 }}>
                                « {unlinkTarget.title} » sera dissocié de sa variante.<br />Le produit restera en base mais ne fera plus partie du groupe.
                            </p>
                        </div>
                        <div style={{ display: "flex", gap: "8px", width: "100%" }}>
                            <button onClick={() => setUnlinkTarget(null)} disabled={unlinkBusy} style={{ flex: 1, height: isMobile ? "44px" : "36px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "13px", cursor: "pointer", fontFamily: "inherit" }}>Annuler</button>
                            <button onClick={doUnlink} disabled={unlinkBusy} style={{ flex: 1, height: isMobile ? "44px" : "36px", borderRadius: "4px", border: "none", background: "#dc2626", color: "#fff", fontSize: "13px", fontWeight: 600, cursor: unlinkBusy ? "not-allowed" : "pointer", opacity: unlinkBusy ? 0.6 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                                {unlinkBusy ? <Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> : <Unlink size={13} />}
                                Retirer
                            </button>
                        </div>
                    </div>
                </>
            )}

            {/* Dissolve confirmation */}
            {dissolveConfirm && (
                <>
                    <div onClick={() => { if (!dissolveBusy) setDissolveConfirm(false); }} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", backdropFilter: "blur(2px)", zIndex: 100 }} />
                    <div style={confirmModalStyle}>
                        {isMobile && (
                            <div style={{ width: "36px", height: "4px", borderRadius: "2px", background: t.line, marginBottom: "-4px" }} />
                        )}
                        <div style={{ width: "44px", height: "44px", borderRadius: "4px", background: "rgba(220,38,38,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <Trash2 size={20} color="#dc2626" />
                        </div>
                        <div style={{ textAlign: "center" }}>
                            <p style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: t.text }}>Dissoudre le groupe ?</p>
                            <p style={{ margin: "6px 0 0", fontSize: "13px", color: t.muted, lineHeight: 1.5 }}>
                                Les {group.products.length} produits du groupe seront dissociés.<br />Les produits resteront en base mais ne seront plus liés.
                            </p>
                            {dissolveError && <p style={{ margin: "8px 0 0", fontSize: "12px", color: "#ef4444" }}>{dissolveError}</p>}
                        </div>
                        <div style={{ display: "flex", gap: "8px", width: "100%" }}>
                            <button onClick={() => setDissolveConfirm(false)} disabled={dissolveBusy} style={{ flex: 1, height: isMobile ? "44px" : "36px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "13px", cursor: "pointer", fontFamily: "inherit" }}>Annuler</button>
                            <button onClick={doDissolve} disabled={dissolveBusy} style={{ flex: 1, height: isMobile ? "44px" : "36px", borderRadius: "4px", border: "none", background: "#dc2626", color: "#fff", fontSize: "13px", fontWeight: 600, cursor: dissolveBusy ? "not-allowed" : "pointer", opacity: dissolveBusy ? 0.6 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                                {dissolveBusy ? <Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> : <Trash2 size={13} />}
                                Dissoudre
                            </button>
                        </div>
                    </div>
                </>
            )}

            {/* Add dialog */}
            {showAddDialog && (
                <AddToVariantDialog
                    variantId={group.variantId}
                    existingIds={group.products.map(p => p.id)}
                    onClose={() => setShowAddDialog(false)}
                    onAdded={() => { setShowAddDialog(false); onRefresh(); }}
                    t={t}
                    isMobile={isMobile}
                />
            )}

            {/* Card */}
            <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: "4px", overflow: "hidden" }}>
                {/* Header */}
                <div
                    style={{ display: "flex", alignItems: "center", gap: "12px", padding: isMobile ? "12px 14px" : "13px 18px", borderBottom: expanded ? `1px solid ${t.line}` : "none", background: t.bg, cursor: "pointer", userSelect: "none" }}
                    onClick={() => setExpanded(v => !v)}
                >
                    <div style={{ color: t.muted, display: "flex", flexShrink: 0, transition: "transform 0.15s", transform: expanded ? "rotate(0deg)" : "rotate(-90deg)" }}>
                        <ChevronDown size={15} />
                    </div>

                    {/* Stacked thumbnails */}
                    <div style={{ display: "flex", flexShrink: 0 }}>
                        {group.products.slice(0, isMobile ? 3 : 5).map((p, i) => (
                            <div key={p.id} style={{ marginLeft: i === 0 ? 0 : "-8px", zIndex: 5 - i, position: "relative" }}>
                                <Thumb src={p.images[0]} size={isMobile ? 24 : 28} />
                            </div>
                        ))}
                        {group.products.length > (isMobile ? 3 : 5) && (
                            <div style={{ width: isMobile ? "24px" : "28px", height: isMobile ? "24px" : "28px", borderRadius: "4px", background: t.bg2, border: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", fontWeight: 700, color: t.muted, marginLeft: "-8px", zIndex: 0, flexShrink: 0 }}>
                                +{group.products.length - (isMobile ? 3 : 5)}
                            </div>
                        )}
                    </div>

                    <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: isMobile ? "11px" : "12px", fontWeight: 600, color: t.text, fontFamily: "monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {shortId}
                        </div>
                        <div style={{ fontSize: "11px", color: t.muted, marginTop: "1px" }}>
                            {group.products.length} produit{group.products.length > 1 ? "s" : ""}
                        </div>
                    </div>

                    <div style={{ display: "flex", gap: "6px", flexShrink: 0 }} onClick={e => e.stopPropagation()}>
                        <button onClick={() => setShowAddDialog(true)}
                            style={{ display: "flex", alignItems: "center", gap: "5px", height: "28px", padding: isMobile ? "0 8px" : "0 10px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "11px", fontWeight: 500, cursor: "pointer", transition: "all 0.12s" }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = t.bg2; (e.currentTarget as HTMLElement).style.color = t.text; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "transparent"; (e.currentTarget as HTMLElement).style.color = t.muted; }}
                        >
                            <Link2 size={11} />
                            {!isMobile && " Ajouter"}
                        </button>
                        <button onClick={() => setDissolveConfirm(true)} title="Dissoudre le groupe"
                            style={{ width: "28px", height: "28px", borderRadius: "4px", border: "1px solid #fecaca", background: "transparent", color: "#dc2626", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "background 0.1s" }}
                            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "rgba(220,38,38,0.08)"}
                            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
                        >
                            <Trash2 size={12} />
                        </button>
                    </div>
                </div>

                {/* Expanded product rows */}
                {expanded && (
                    <div>
                        {group.products.map((product, i) => (
                            isMobile ? (
                                // Mobile: stacked card layout
                                <div key={product.id}
                                    style={{ padding: "12px 14px", borderBottom: i < group.products.length - 1 ? `1px solid ${t.line}` : "none", display: "flex", gap: "10px", alignItems: "flex-start" }}
                                >
                                    <Thumb src={product.images[0]} size={40} />
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontSize: "13px", fontWeight: 500, color: t.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{product.title}</div>
                                        {product.reference && <div style={{ fontSize: "11px", color: t.muted, marginTop: "2px" }}>Réf. {product.reference}</div>}
                                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "6px", flexWrap: "wrap" }}>
                                            <span style={{ fontSize: "12px", fontWeight: 500, color: t.text }}>{fmtPrice(product.price)}</span>
                                            <StockBadge inStock={product.inStock} />
                                            <span style={{ fontSize: "11px", color: t.muted, display: "flex", alignItems: "center", gap: "3px" }}>
                                                <Tag size={10} />{leafName(product.category)}
                                            </span>
                                        </div>
                                    </div>
                                    <button onClick={() => setUnlinkTarget(product)} title="Retirer du groupe"
                                        style={{ width: "28px", height: "28px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
                                    >
                                        <Unlink size={12} />
                                    </button>
                                </div>
                            ) : (
                                // Desktop: grid row (unchanged)
                                <div key={product.id}
                                    style={{ display: "grid", gridTemplateColumns: "40px 1fr 110px 90px 70px 90px", alignItems: "center", gap: "10px", padding: "10px 18px", borderBottom: i < group.products.length - 1 ? `1px solid ${t.line}` : "none", transition: "background 0.1s" }}
                                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = t.bg}
                                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
                                >
                                    <Thumb src={product.images[0]} size={34} />
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ fontSize: "13px", fontWeight: 500, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{product.title}</div>
                                        {product.reference && <div style={{ fontSize: "11px", color: t.muted, marginTop: "1px" }}>Réf. {product.reference}</div>}
                                    </div>
                                    <span style={{ fontSize: "11px", color: t.muted, display: "flex", alignItems: "center", gap: "4px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                        <Tag size={10} style={{ flexShrink: 0 }} />{leafName(product.category)}
                                    </span>
                                    <span style={{ fontSize: "13px", fontWeight: 500, color: t.text }}>{fmtPrice(product.price)}</span>
                                    <StockBadge inStock={product.inStock} />
                                    <div style={{ display: "flex", justifyContent: "flex-end" }}>
                                        <button onClick={() => setUnlinkTarget(product)} title="Retirer du groupe"
                                            style={{ display: "flex", alignItems: "center", gap: "4px", height: "26px", padding: "0 9px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "11px", cursor: "pointer", transition: "all 0.1s", whiteSpace: "nowrap" }}
                                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = "#fecaca"; (e.currentTarget as HTMLElement).style.color = "#dc2626"; (e.currentTarget as HTMLElement).style.background = "rgba(220,38,38,0.06)"; }}
                                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = t.line; (e.currentTarget as HTMLElement).style.color = t.muted; (e.currentTarget as HTMLElement).style.background = "transparent"; }}
                                        >
                                            <Unlink size={11} /> Retirer
                                        </button>
                                    </div>
                                </div>
                            )
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
const PAGE_SIZE = 20;

export default function VariantsPage() {
    const { t } = useTheme();
    const isMobile = useIsMobile();

    const [groups,     setGroups]     = useState<VariantGroup[]>([]);
    const [pagination, setPagination] = useState<Pagination | null>(null);
    const [loading,    setLoading]    = useState(true);
    const [error,      setError]      = useState<string | null>(null);
    const [search,     setSearch]     = useState("");
    const [focused,    setFocused]    = useState(false);
    const [page,       setPage]       = useState(1);

    const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

    const load = useCallback(async (p: number, q: string) => {
        setLoading(true); setError(null);
        try {
            const params = new URLSearchParams();
            params.set("pagination[page]",     String(p));
            params.set("pagination[pageSize]", String(PAGE_SIZE));
            if (q.trim()) params.set("search", q.trim());

            const res = await api.get<{
                success: boolean;
                data: { variantId: string; products: RawProduct[] }[];
                pagination: Pagination;
            }>(`/api/products/variant-groups?${params}`);

            const normalised: VariantGroup[] = (res.data ?? []).map(g => ({
                variantId: g.variantId,
                products:  g.products.map(normalise),
            }));

            setGroups(normalised);
            setPagination(res.pagination ?? null);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Erreur de chargement");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(1, ""); }, [load]);

    function handleSearch(val: string) {
        setSearch(val);
        if (searchDebounce.current) clearTimeout(searchDebounce.current);
        searchDebounce.current = setTimeout(() => {
            setPage(1);
            load(1, val);
        }, 350);
    }

    function handlePage(p: number) {
        setPage(p);
        load(p, search);
    }

    function handleRefresh() { load(page, search); }

    const totalPages    = pagination?.totalPages ?? 1;
    const totalGroups   = pagination?.total ?? 0;
    const totalProducts = groups.reduce((s, g) => s + g.products.length, 0);

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

            {/* Header */}
            <div style={{
                display: "flex",
                alignItems: isMobile ? "flex-start" : "flex-end",
                justifyContent: "space-between",
                gap: "16px",
                flexWrap: "wrap",
                flexDirection: isMobile ? "column" : "row",
            }}>
                <div>
                    <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 700, color: t.text, letterSpacing: "-0.03em" }}>Variantes</h1>
                    <p style={{ margin: "3px 0 0", fontSize: "13px", color: t.muted }}>
                        {loading
                            ? "Chargement…"
                            : `${totalGroups} groupe${totalGroups !== 1 ? "s" : ""} · ${totalProducts} produit${totalProducts !== 1 ? "s" : ""} sur cette page`}
                    </p>
                </div>
                <div style={{ position: "relative", width: isMobile ? "100%" : "auto" }}>
                    <Search size={13} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: t.muted, opacity: 0.6, pointerEvents: "none" }} />
                    <input
                        value={search}
                        onChange={e => handleSearch(e.target.value)}
                        onFocus={() => setFocused(true)}
                        onBlur={() => setFocused(false)}
                        placeholder="Rechercher…"
                        style={{ height: isMobile ? "40px" : "34px", paddingLeft: "32px", paddingRight: "12px", width: isMobile ? "100%" : "240px", boxSizing: "border-box", fontSize: "13px", color: t.text, background: t.surface, border: `1px solid ${focused ? t.muted : t.line}`, borderRadius: "4px", outline: "none", transition: "border-color 0.15s" }}
                    />
                </div>
            </div>

            {/* Stats */}
            {!loading && !error && totalGroups > 0 && (
                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                    {[
                        { label: "Groupes (total)",   value: totalGroups,                                                                  icon: <Layers2 size={14} /> },
                        { label: "Produits (page)",   value: totalProducts,                                                                icon: <Package size={14} /> },
                        { label: "Moy. / groupe",     value: groups.length ? (totalProducts / groups.length).toFixed(1) : "—",             icon: <ToggleRight size={14} /> },
                    ].map(s => (
                        <div key={s.label} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 16px", background: t.surface, border: `1px solid ${t.line}`, borderRadius: "4px", flexShrink: 0, flex: isMobile ? "1 1 calc(50% - 6px)" : "none" }}>
                            <span style={{ color: t.muted }}>{s.icon}</span>
                            <div>
                                <div style={{ fontSize: "18px", fontWeight: 700, color: t.text, lineHeight: 1 }}>{s.value}</div>
                                <div style={{ fontSize: "11px", color: t.muted, marginTop: "2px" }}>{s.label}</div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Error */}
            {error && (
                <div style={{ background: "rgba(220,38,38,0.08)", border: "1px solid #fecaca", borderRadius: "4px", padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
                    <span style={{ fontSize: "13px", color: "#ef4444" }}>{error}</span>
                    <button onClick={() => load(page, search)} style={{ height: "28px", padding: "0 12px", borderRadius: "4px", border: "1px solid #fecaca", background: "transparent", color: "#ef4444", fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}>Réessayer</button>
                </div>
            )}

            {/* Loading */}
            {loading && (
                <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: "4px", padding: "80px 20px", display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
                    <Loader2 size={24} color={t.muted} style={{ animation: "spin 1s linear infinite" }} />
                    <span style={{ fontSize: "13px", color: t.muted }}>Chargement des variantes…</span>
                </div>
            )}

            {/* Empty */}
            {!loading && !error && totalGroups === 0 && !search && (
                <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: "4px", padding: "80px 20px", textAlign: "center" }}>
                    <Layers2 size={36} color={t.muted} style={{ opacity: 0.35, marginBottom: "12px" }} />
                    <p style={{ margin: 0, fontSize: "14px", fontWeight: 600, color: t.text }}>Aucune variante</p>
                    <p style={{ margin: "6px 0 0", fontSize: "13px", color: t.muted }}>Créez des produits avec des variantes depuis la page Produits.</p>
                </div>
            )}

            {/* No search results */}
            {!loading && !error && totalGroups === 0 && search && (
                <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: "4px", padding: "40px 20px", textAlign: "center" }}>
                    <p style={{ margin: 0, fontSize: "13px", color: t.muted }}>Aucun résultat pour « {search} »</p>
                </div>
            )}

            {/* Group cards */}
            {!loading && !error && groups.map(group => (
                <VariantGroupCard key={group.variantId} group={group} onRefresh={handleRefresh} t={t} isMobile={isMobile} />
            ))}

            {/* Pagination */}
            {!loading && !error && totalPages > 1 && (
                <div style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "4px 0",
                    flexDirection: isMobile ? "column" : "row",
                    gap: isMobile ? "12px" : "0",
                }}>
                    <span style={{ fontSize: "12px", color: t.muted }}>
                        Page {page} sur {totalPages} · {totalGroups} groupe{totalGroups !== 1 ? "s" : ""}
                    </span>
                    <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
                        <PBtn label={<ChevronLeft size={13} />} disabled={page === 1} onClick={() => handlePage(page - 1)} t={t} />
                        {buildPages(page, totalPages).map((p, i) =>
                            p === "…"
                                ? <span key={`e${i}`} style={{ padding: "0 4px", fontSize: "12px", color: t.muted, display: "flex", alignItems: "center" }}>…</span>
                                : <PBtn key={p} label={String(p)} disabled={p === page} active={p === page} onClick={() => handlePage(p as number)} t={t} />
                        )}
                        <PBtn label={<ChevronRight size={13} />} disabled={page === totalPages} onClick={() => handlePage(page + 1)} t={t} />
                    </div>
                </div>
            )}
        </div>
    );
}