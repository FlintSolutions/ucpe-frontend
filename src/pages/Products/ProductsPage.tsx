import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { api } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useCart, type CartItem } from "../../context/CartContext";
import { useTheme } from "../../context/ThemeContext";
import {
    Search, LayoutGrid, List, ChevronRight, ChevronDown,
    Package, SlidersHorizontal, X, Home,
    Check, Heart, ShoppingCart, ArrowUpDown, Filter,
} from "lucide-react";
import { CartToast, useCartToast } from "../../services/useCartToast";

const BASE_WIDTH = 1440;
const MOBILE_BREAKPOINT = 768;
const NAVBAR_H = 56; // px — height of the fixed navbar

function useIsMobile() {
    const [v, setV] = useState(() => window.innerWidth < MOBILE_BREAKPOINT);
    useEffect(() => {
        const fn = () => setV(window.innerWidth < MOBILE_BREAKPOINT);
        window.addEventListener("resize", fn);
        return () => window.removeEventListener("resize", fn);
    }, []);
    return v;
}

function useZoom() {
    const [zoom, setZoom] = useState(1);
    const [isMobile, setIsMobile] = useState(() => window.innerWidth < MOBILE_BREAKPOINT);
    const [windowH, setWindowH] = useState(() => window.innerHeight);
    useEffect(() => {
        const update = () => {
            const mobile = window.innerWidth < MOBILE_BREAKPOINT;
            setIsMobile(mobile);
            setZoom(mobile ? 1 : window.innerWidth / BASE_WIDTH);
            setWindowH(window.innerHeight);
        };
        update();
        window.addEventListener("resize", update);
        return () => window.removeEventListener("resize", update);
    }, []);
    return { zoom, isMobile, windowH };
}

function useWishlist() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [wishedIds, setWishedIds] = useState<Set<number>>(new Set());
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (!user) { setWishedIds(new Set()); return; }
        api.get<{ success: boolean; data: { products: { id: number }[] } }>("/api/wishlists/me")
            .then(res => setWishedIds(new Set((res.data?.products ?? []).map((p: { id: number }) => p.id))))
            .catch(() => { });
    }, [user]);
    function toggle(productId: number) {
        if (!user) { navigate(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`); return; }
        const isWished = wishedIds.has(productId);
        // eslint-disable-next-line @typescript-eslint/no-unused-expressions
        setWishedIds(prev => { const n = new Set(prev); isWished ? n.delete(productId) : n.add(productId); return n; });
        if (isWished) api.delete(`/api/wishlists/me/remove/${productId}`).catch(() => setWishedIds(prev => { const n = new Set(prev); n.add(productId); return n; }));
        else api.post("/api/wishlists/me/add", { productId }).catch(() => setWishedIds(prev => { const n = new Set(prev); n.delete(productId); return n; }));
    }
    return { wishedIds, toggle };
}

interface CategoryNode { id: number; name: string; slug: string; sub: CategoryNode | null; }
interface RawProduct {
    id: number; title: string; slug: string; reference: string | null;
    price: string | number | null; originalPrice: string | number | null;
    discountPercent: string | number; images: string[] | string; variantImages: string[];
    inStock: number | boolean; category: CategoryNode | null; description: string | null;
}
interface Product {
    id: number; title: string; slug: string; reference: string | null;
    price: number | null; originalPrice: number | null; discountPercent: number;
    images: string[]; variantImages: string[]; inStock: boolean;
    category: CategoryNode | null; description: string | null;
}
interface RawCategory { id: number; name: string; slug: string; children?: RawCategory[]; sub?: RawCategory | null; }
interface Pagination { page: number; pageSize: number; total: number; totalPages: number; }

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
        reference: raw.reference ?? null, description: raw.description ?? null,
        price: raw.price != null ? parseFloat(String(raw.price)) : null,
        originalPrice: raw.originalPrice != null ? parseFloat(String(raw.originalPrice)) : null,
        discountPercent: parseInt(String(raw.discountPercent ?? 0), 10),
        images: Array.isArray(raw.images) ? raw.images : typeof raw.images === "string" ? (() => { try { return JSON.parse(raw.images as string); } catch { return []; } })() : [],
        inStock: Boolean(Number(raw.inStock)),
        category: raw.category ?? null,
        variantImages: Array.isArray(raw.variantImages) ? raw.variantImages : [],
    };
}
function fmtPrice(p: number | null) { return p == null || isNaN(p) ? "—" : `${p.toFixed(2)} € HT`; }
function buildCatMap(nodes: RawCategory[], ancestors: RawCategory[] = []): Map<string, { name: string; ancestors: RawCategory[] }> {
    const map = new Map<string, { name: string; ancestors: RawCategory[] }>();
    for (const n of nodes) {
        map.set(n.slug, { name: n.name, ancestors });
        const kids = n.children?.length ? n.children : n.sub ? [n.sub] : [];
        if (kids.length) { const cm = buildCatMap(kids, [...ancestors, n]); cm.forEach((v, k) => map.set(k, v)); }
    }
    return map;
}
const PAGE_SIZE = 24;
const SORT_OPTIONS = [
    { value: "newest", label: "Plus récents", icon: "✦" },
    { value: "price_asc", label: "Prix croissant", icon: "↑" },
    { value: "price_desc", label: "Prix décroissant", icon: "↓" },
    { value: "name_asc", label: "Nom A→Z", icon: "A" },
];
function scrollToTop() { document.documentElement.scrollTop = 0; document.body.scrollTop = 0; window.scrollTo(0, 0); }

// ─── CatTree ──────────────────────────────────────────────────────────────────
function CatTree({ nodes, activeSlugs, onSelect }: { nodes: RawCategory[]; activeSlugs: string[]; onSelect: (s: string) => void; }) {
    const { t } = useTheme();
    const [col, setCol] = useState<Record<number, boolean>>({});
    const isColl = (id: number) => col[id] !== false;
    const toggle = (id: number) => setCol(p => ({ ...p, [id]: !isColl(id) }));
    function renderNode(node: RawCategory, depth: number) {
        const kids = node.children?.length ? node.children : node.sub ? [node.sub] : [];
        const active = activeSlugs.includes(node.slug);
        return (
            <div key={node.id}>
                <div style={{ display: "flex", alignItems: "center", paddingLeft: `${depth * 14}px` }}>
                    {kids.length > 0
                        ? <button type="button" onClick={() => toggle(node.id)} style={{ width: "20px", height: "28px", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", color: t.muted, cursor: "pointer" }}>
                            <ChevronRight size={11} style={{ transition: "transform .15s", transform: isColl(node.id) ? "rotate(0)" : "rotate(90deg)" }} />
                        </button>
                        : <span style={{ width: "20px", flexShrink: 0 }} />}
                    <button type="button" onClick={() => onSelect(node.slug)}
                        style={{ flex: 1, height: "28px", padding: "0 6px", display: "flex", alignItems: "center", gap: "6px", background: active ? t.bg2 : "none", border: "none", borderRadius: "6px", fontSize: depth === 0 ? "12px" : "11px", fontWeight: active ? 600 : depth === 0 ? 500 : 400, color: active ? t.text : depth === 0 ? t.text : t.muted, cursor: "pointer", fontFamily: "inherit", transition: "background .1s" }}
                        onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.background = t.bg; }}
                        onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.background = "none"; }}>
                        {depth > 0 && <span style={{ width: "4px", height: "4px", borderRadius: "50%", flexShrink: 0, background: active ? t.text : t.muted, opacity: 0.5 }} />}
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{node.name}</span>
                    </button>
                </div>
                {!isColl(node.id) && kids.length > 0 && kids.map(kid => renderNode(kid, depth + 1))}
            </div>
        );
    }
    return <div>{nodes.map(n => renderNode(n, 0))}</div>;
}

// ─── PriceSlider ──────────────────────────────────────────────────────────────
function PriceSlider({ min, max, value, onChange }: { min: number; max: number; value: [number, number]; onChange: (v: [number, number]) => void; }) {
    const { t } = useTheme();
    const trackRef = useRef<HTMLDivElement>(null);
    const [loInput, setLoInput] = useState(String(value[0]));
    const [hiInput, setHiInput] = useState(String(value[1]));
    // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
    useEffect(() => { setLoInput(String(value[0])); }, [value[0]]);
    // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
    useEffect(() => { setHiInput(String(value[1])); }, [value[1]]);
    const pct = (v: number) => max === min ? 0 : ((v - min) / (max - min)) * 100;
    const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
    function handleDrag(thumb: "lo" | "hi", e: React.MouseEvent | React.TouchEvent) {
        e.preventDefault();
        const track = trackRef.current; if (!track) return;
        const rect = track.getBoundingClientRect();
        function move(ev: MouseEvent | TouchEvent) {
            const x = "touches" in ev ? ev.touches[0].clientX : ev.clientX;
            const p = Math.max(0, Math.min(1, (x - rect.left) / rect.width));
            const snapped = Math.round((min + p * (max - min)) / 50) * 50;
            if (thumb === "lo") onChange([clamp(snapped, min, value[1] - 50), value[1]]);
            else onChange([value[0], clamp(snapped, value[0] + 50, max)]);
        }
        function up() { ["mousemove", "touchmove", "mouseup", "touchend"].forEach(ev => window.removeEventListener(ev, move as EventListener)); window.removeEventListener("mouseup", up); window.removeEventListener("touchend", up); }
        ["mousemove", "touchmove"].forEach(ev => window.addEventListener(ev, move as EventListener));
        window.addEventListener("mouseup", up); window.addEventListener("touchend", up);
    }
    const commitLo = (s: string) => { const n = parseInt(s, 10); if (!isNaN(n)) onChange([clamp(n, min, value[1] - 1), value[1]]); };
    const commitHi = (s: string) => { const n = parseInt(s, 10); if (!isNaN(n)) onChange([value[0], clamp(n, value[0] + 1, max)]); };
    const loP = pct(value[0]); const hiP = pct(value[1]);
    const inp: React.CSSProperties = { width: "100%", height: "38px", padding: "0 28px 0 10px", fontSize: "13px", color: t.text, background: t.bg, border: `1.5px solid ${t.line}`, borderRadius: "10px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" as const };
    return (
        <div style={{ width: "90%", margin: "0 auto" }}>
            <div ref={trackRef} style={{ position: "relative", height: "3px", background: t.line, borderRadius: "2px", margin: "22px 10px 30px" }}>
                <div style={{ position: "absolute", left: `${loP}%`, right: `${100 - hiP}%`, height: "100%", background: t.text, borderRadius: "2px" }} />
                {(["lo", "hi"] as const).map(thumb => (
                    <div key={thumb} onMouseDown={e => handleDrag(thumb, e)} onTouchStart={e => handleDrag(thumb, e)}
                        style={{ position: "absolute", left: `${thumb === "lo" ? loP : hiP}%`, top: "50%", transform: "translate(-50%,-50%)", width: "22px", height: "22px", borderRadius: "50%", background: t.surface, border: `2px solid ${t.text}`, cursor: "ew-resize", zIndex: 2, touchAction: "none", boxShadow: "0 1px 4px rgba(0,0,0,.15)" }} />
                ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 20px 1fr", alignItems: "center", gap: "6px" }}>
                <div style={{ position: "relative" }}><input type="number" min={min} max={value[1] - 1} value={loInput} onChange={e => setLoInput(e.target.value)} onBlur={e => commitLo(e.target.value)} onKeyDown={e => e.key === "Enter" && commitLo(loInput)} style={inp} /><span style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", fontSize: "11px", color: t.muted, pointerEvents: "none" }}>€</span></div>
                <span style={{ textAlign: "center", fontSize: "12px", color: t.muted }}>—</span>
                <div style={{ position: "relative" }}><input type="number" min={value[0] + 1} max={max} value={hiInput} onChange={e => setHiInput(e.target.value)} onBlur={e => commitHi(e.target.value)} onKeyDown={e => e.key === "Enter" && commitHi(hiInput)} style={inp} /><span style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", fontSize: "11px", color: t.muted, pointerEvents: "none" }}>€</span></div>
            </div>
        </div>
    );
}

// ─── Desktop ProductCard ──────────────────────────────────────────────────────
function ProductCard({ product, wishedIds, onWishToggle, onAddToCart }: { product: Product; wishedIds: Set<number>; onWishToggle: (id: number) => void; onAddToCart: (p: Product) => void; }) {
    const { t } = useTheme();
    const img = withBase(product.images[0]);
    const hearted = wishedIds.has(product.id);
    const [inCart, setInCart] = useState(false);
    const oos = !product.inStock;
    return (
        <div style={{ background: oos ? t.bg : t.surface, border: `1px solid ${t.line}`, borderRadius: "12px", overflow: "hidden", display: "flex", flexDirection: "column", position: "relative", transition: "box-shadow .15s, transform .15s", opacity: oos ? 0.7 : 1 }}
            onMouseEnter={e => { if (!oos) { const el = e.currentTarget as HTMLElement; el.style.boxShadow = "0 4px 20px rgba(0,0,0,.12)"; el.style.transform = "translateY(-2px)"; } }}
            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = "none"; el.style.transform = "none"; }}>
            <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none", display: "block" }}>
                <div style={{ height: "200px", background: oos ? t.bg2 : t.bg, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden" }}>
                    {img ? <img src={img} style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform .3s", filter: oos ? "grayscale(55%) brightness(1.05)" : "none" }} onMouseEnter={e => { if (!oos) (e.currentTarget as HTMLElement).style.transform = "scale(1.04)"; }} onMouseLeave={e => (e.currentTarget as HTMLElement).style.transform = "scale(1)"} /> : <Package size={40} color={t.muted} />}
                    {product.discountPercent > 0 && !oos && <span style={{ position: "absolute", top: "8px", left: "8px", fontSize: "10px", fontWeight: 700, padding: "2px 7px", borderRadius: "5px", background: "#e53535", color: "#fff" }}>-{product.discountPercent}%</span>}
                    {oos && <div style={{ position: "absolute", inset: 0, background: `${t.bg2}88`, display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ fontSize: "11px", fontWeight: 700, color: t.muted, padding: "4px 12px", borderRadius: "6px", background: `${t.surface}ee`, border: `1px solid ${t.line}`, letterSpacing: "0.05em", textTransform: "uppercase" }}>Épuisé</span></div>}
                </div>
            </Link>
            <button onClick={e => { e.preventDefault(); onWishToggle(product.id); }} style={{ position: "absolute", top: "8px", right: "8px", width: "30px", height: "30px", borderRadius: "50%", background: `${t.surface}cc`, backdropFilter: "blur(4px)", border: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: hearted ? "#ef4444" : t.muted, transition: "color .15s" }}>
                <Heart size={13} fill={hearted ? "currentColor" : "none"} />
            </button>
            <div style={{ padding: "12px 12px 10px", flex: 1, display: "flex", flexDirection: "column", gap: "3px" }}>
                <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none" }}>
                    <div style={{ fontSize: "13px", fontWeight: 600, color: oos ? t.muted : t.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{product.title}</div>
                </Link>
                {product.reference && <div style={{ fontSize: "10px", color: t.muted }}>Réf. {product.reference}</div>}
                {product.variantImages.length > 0 && (
                    <div style={{ display: "flex", gap: "4px", marginTop: "4px", flexWrap: "wrap" }}>
                        <div style={{ width: "20px", height: "20px", borderRadius: "4px", overflow: "hidden", border: `2px solid ${t.text}`, flexShrink: 0 }}>
                            {product.images[0] ? <img src={withBase(product.images[0])} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <div style={{ width: "100%", height: "100%", background: t.bg2 }} />}
                        </div>
                        {product.variantImages.slice(0, 4).map((url, i) => <div key={i} style={{ width: "20px", height: "20px", borderRadius: "4px", overflow: "hidden", border: `1px solid ${t.line}`, flexShrink: 0, opacity: .85 }}><img src={withBase(url)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div>)}
                        {product.variantImages.length > 4 && <div style={{ height: "20px", padding: "0 5px", borderRadius: "4px", background: t.bg2, border: `1px solid ${t.line}`, display: "flex", alignItems: "center", fontSize: "9px", color: t.muted, fontWeight: 700 }}>+{product.variantImages.length - 4}</div>}
                    </div>
                )}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "auto", paddingTop: "8px" }}>
                    <div>
                        {product.discountPercent > 0 && product.originalPrice != null && !oos
                            ? <div style={{ display: "flex", alignItems: "baseline", gap: "5px" }}><span style={{ fontSize: "14px", fontWeight: 700, color: t.text }}>{fmtPrice(product.price)}</span><span style={{ fontSize: "11px", color: t.muted, textDecoration: "line-through" }}>{fmtPrice(product.originalPrice)}</span></div>
                            : <span style={{ fontSize: "14px", fontWeight: 700, color: oos ? t.muted : t.text }}>{fmtPrice(product.price)}</span>}
                    </div>
                    <button disabled={oos} onClick={e => { e.preventDefault(); if (!oos) { onAddToCart(product); setInCart(v => !v); } }} style={{ width: "32px", height: "32px", borderRadius: "8px", border: `1px solid ${oos ? t.bg2 : inCart ? t.text : t.line}`, background: oos ? t.bg2 : inCart ? t.text : "transparent", color: oos ? t.line : inCart ? t.surface : t.muted, display: "flex", alignItems: "center", justifyContent: "center", cursor: oos ? "not-allowed" : "pointer", transition: "all .15s", flexShrink: 0 }}
                        onMouseEnter={e => { const el = e.currentTarget as HTMLElement; if (!inCart && !oos) { el.style.borderColor = t.text; el.style.color = t.text; } }}
                        onMouseLeave={e => { const el = e.currentTarget as HTMLElement; if (!inCart && !oos) { el.style.borderColor = t.line; el.style.color = t.muted; } }}>
                        <ShoppingCart size={14} />
                    </button>
                </div>
            </div>
        </div>
    );
}

// ─── Desktop ProductRow ───────────────────────────────────────────────────────
function ProductRow({ product, wishedIds, onWishToggle, onAddToCart }: { product: Product; wishedIds: Set<number>; onWishToggle: (id: number) => void; onAddToCart: (p: Product) => void; }) {
    const { t } = useTheme();
    const img = withBase(product.images[0]);
    return (
        <div style={{ display: "grid", gridTemplateColumns: "80px 1fr auto auto auto", gap: "16px", padding: "14px 16px", alignItems: "center", borderBottom: `1px solid ${t.line}`, transition: "background .1s" }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = t.bg}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}>
            <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none" }}>
                <div style={{ width: "80px", height: "64px", borderRadius: "8px", overflow: "hidden", background: t.bg2, border: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {img ? <img src={img} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Package size={24} color={t.muted} />}
                </div>
            </Link>
            <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none", minWidth: 0 }}>
                <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: "13px", fontWeight: 600, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{product.title}</div>
                    {product.reference && <div style={{ fontSize: "11px", color: t.muted, marginTop: "1px" }}>Réf. {product.reference}</div>}
                </div>
            </Link>
            <div style={{ textAlign: "right", flexShrink: 0 }}>
                {product.discountPercent > 0 && product.originalPrice != null
                    ? <><div style={{ fontSize: "14px", fontWeight: 700, color: t.text }}>{fmtPrice(product.price)}</div><div style={{ fontSize: "11px", color: t.muted, textDecoration: "line-through" }}>{fmtPrice(product.originalPrice)}</div></>
                    : <div style={{ fontSize: "14px", fontWeight: 700, color: t.text }}>{fmtPrice(product.price)}</div>}
                {!product.inStock && <div style={{ fontSize: "10px", color: "#e53535", fontWeight: 600, marginTop: "2px" }}>Épuisé</div>}
            </div>
            <button onClick={() => onAddToCart(product)} style={{ width: "36px", height: "36px", borderRadius: "8px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0, transition: "all .15s" }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = t.text; (e.currentTarget as HTMLElement).style.color = t.text; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = t.line; (e.currentTarget as HTMLElement).style.color = t.muted; }}>
                <ShoppingCart size={14} />
            </button>
            <button onClick={() => onWishToggle(product.id)} style={{ width: "30px", height: "30px", borderRadius: "50%", border: `1px solid ${t.line}`, background: "transparent", color: wishedIds.has(product.id) ? "#ef4444" : t.muted, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0, transition: "color .15s" }}>
                <Heart size={13} fill={wishedIds.has(product.id) ? "currentColor" : "none"} />
            </button>
        </div>
    );
}

// ─── Mobile components (kept, themed) ────────────────────────────────────────
function MobileProductCard({ product, wishedIds, onWishToggle, onAddToCart }: { product: Product; wishedIds: Set<number>; onWishToggle: (id: number) => void; onAddToCart: (p: Product) => void; }) {
    const { t } = useTheme();
    const img = withBase(product.images[0]);
    const hearted = wishedIds.has(product.id);
    const oos = !product.inStock;
    return (
        <div style={{ position: "relative", background: oos ? t.bg : t.surface, borderRadius: "12px", overflow: "hidden", border: `1px solid ${t.line}`, opacity: oos ? 0.75 : 1 }}>
            <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none", display: "block" }}>
                <div style={{ paddingBottom: "120%", position: "relative", background: t.bg2, overflow: "hidden" }}>
                    {img ? <img src={img} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", filter: oos ? "grayscale(55%) brightness(1.05)" : "none" }} /> : <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><Package size={32} color={t.muted} /></div>}
                    {oos && <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "6px 8px", background: `${t.bg2}bb`, textAlign: "center" }}><span style={{ fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>Épuisé</span></div>}
                    {product.discountPercent > 0 && !oos && <div style={{ position: "absolute", top: "8px", left: "8px", background: "#e53535", color: "#fff", fontSize: "10px", fontWeight: 800, padding: "3px 7px", borderRadius: "4px" }}>-{product.discountPercent}%</div>}
                </div>
            </Link>
            <button onClick={e => { e.preventDefault(); onWishToggle(product.id); }} style={{ position: "absolute", top: "8px", right: "8px", width: "32px", height: "32px", borderRadius: "50%", background: `${t.surface}ee`, border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: hearted ? "#ef4444" : t.muted }}>
                <Heart size={14} fill={hearted ? "currentColor" : "none"} strokeWidth={1.8} />
            </button>
            <div style={{ padding: "10px 10px 12px" }}>
                <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none" }}>
                    <div style={{ fontSize: "12px", fontWeight: 500, color: oos ? t.muted : t.text, lineHeight: 1.35, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as React.CSSProperties["WebkitBoxOrient"] }}>{product.title}</div>
                </Link>
                <div style={{ marginTop: "6px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div>
                        {product.discountPercent > 0 && product.originalPrice != null && !oos
                            ? <div style={{ display: "flex", flexDirection: "column" }}><span style={{ fontSize: "13px", fontWeight: 700, color: t.text }}>{fmtPrice(product.price)}</span><span style={{ fontSize: "10px", color: t.muted, textDecoration: "line-through" }}>{fmtPrice(product.originalPrice)}</span></div>
                            : <span style={{ fontSize: "13px", fontWeight: 700, color: oos ? t.muted : t.text }}>{fmtPrice(product.price)}</span>}
                    </div>
                    <button disabled={oos} onClick={() => { if (!oos) onAddToCart(product); }} style={{ width: "32px", height: "32px", borderRadius: "8px", border: "none", background: oos ? t.bg2 : t.text, color: oos ? t.muted : t.surface, display: "flex", alignItems: "center", justifyContent: "center", cursor: oos ? "not-allowed" : "pointer", flexShrink: 0 }}>
                        <ShoppingCart size={13} />
                    </button>
                </div>
            </div>
        </div>
    );
}

function MobileProductRow({ product, wishedIds, onWishToggle, onAddToCart }: { product: Product; wishedIds: Set<number>; onWishToggle: (id: number) => void; onAddToCart: (p: Product) => void; }) {
    const { t } = useTheme();
    const img = withBase(product.images[0]);
    const hearted = wishedIds.has(product.id);
    return (
        <div style={{ display: "flex", gap: "12px", padding: "14px 16px", background: t.surface, borderBottom: `1px solid ${t.line}`, alignItems: "flex-start" }}>
            <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none", flexShrink: 0 }}>
                <div style={{ width: "90px", height: "110px", borderRadius: "8px", overflow: "hidden", background: t.bg2, position: "relative" }}>
                    {img ? <img src={img} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}><Package size={24} color={t.muted} /></div>}
                    {product.discountPercent > 0 && <div style={{ position: "absolute", top: "5px", left: "5px", background: "#e53535", color: "#fff", fontSize: "9px", fontWeight: 800, padding: "2px 5px", borderRadius: "3px" }}>-{product.discountPercent}%</div>}
                </div>
            </Link>
            <div style={{ flex: 1, minWidth: 0 }}>
                <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none" }}>
                    <div style={{ fontSize: "13px", fontWeight: 500, color: t.text, lineHeight: 1.35, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as React.CSSProperties["WebkitBoxOrient"] }}>{product.title}</div>
                </Link>
                {product.reference && <div style={{ fontSize: "10px", color: t.muted, marginTop: "2px" }}>Réf. {product.reference}</div>}
                <div style={{ marginTop: "8px" }}>
                    {product.discountPercent > 0 && product.originalPrice != null
                        ? <><span style={{ fontSize: "15px", fontWeight: 700, color: t.text }}>{fmtPrice(product.price)}</span><span style={{ fontSize: "12px", color: t.muted, textDecoration: "line-through", marginLeft: "5px" }}>{fmtPrice(product.originalPrice)}</span></>
                        : <span style={{ fontSize: "15px", fontWeight: 700, color: t.text }}>{fmtPrice(product.price)}</span>}
                </div>
                {!product.inStock && <div style={{ fontSize: "10px", color: "#e53535", fontWeight: 600, marginTop: "3px" }}>Épuisé</div>}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", flexShrink: 0 }}>
                <button onClick={() => onWishToggle(product.id)} style={{ width: "34px", height: "34px", borderRadius: "50%", border: `1px solid ${t.line}`, background: t.surface, color: hearted ? "#ef4444" : t.muted, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                    <Heart size={15} fill={hearted ? "currentColor" : "none"} strokeWidth={1.8} />
                </button>
                <button onClick={() => onAddToCart(product)} style={{ width: "34px", height: "34px", borderRadius: "6px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                    <ShoppingCart size={14} />
                </button>
            </div>
        </div>
    );
}

// ─── BottomSheet ──────────────────────────────────────────────────────────────
function BottomSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; }) {
    const { t } = useTheme();
    useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [open]);
    return (
        <>
            <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 400, opacity: open ? 1 : 0, pointerEvents: open ? "auto" : "none", transition: "opacity .25s" }} />
            <div style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 401, background: t.surface, borderRadius: "20px 20px 0 0", maxHeight: "640px", display: "flex", flexDirection: "column", transform: open ? "translateY(0)" : "translateY(100%)", transition: "transform .32s cubic-bezier(0.32,0.72,0,1)", boxShadow: "0 -8px 40px rgba(0,0,0,.18)" }}>
                <div style={{ flexShrink: 0, padding: "10px 0 0", display: "flex", justifyContent: "center" }}><div style={{ width: "40px", height: "4px", borderRadius: "2px", background: t.line }} /></div>
                <div style={{ flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 20px 14px", borderBottom: `1px solid ${t.line}` }}>
                    <span style={{ fontSize: "17px", fontWeight: 700, color: t.text }}>{title}</span>
                    <button onClick={onClose} style={{ width: "30px", height: "30px", borderRadius: "50%", border: "none", background: t.bg2, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><X size={14} color={t.text} /></button>
                </div>
                <div style={{ overflowY: "auto", flex: 1, padding: "0 20px 40px" }}>{children}</div>
            </div>
        </>
    );
}

function SortSheet({ open, onClose, sort, onSort }: { open: boolean; onClose: () => void; sort: string; onSort: (v: string) => void; }) {
    const { t } = useTheme();
    return (
        <BottomSheet open={open} onClose={onClose} title="Trier par">
            <div style={{ paddingTop: "8px" }}>
                {SORT_OPTIONS.map(o => (
                    <button key={o.value} onClick={() => { onSort(o.value); onClose(); }} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", padding: "16px 4px", background: "none", border: "none", borderBottom: `1px solid ${t.line}`, cursor: "pointer", fontFamily: "inherit" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                            <span style={{ width: "28px", height: "28px", borderRadius: "8px", background: sort === o.value ? t.text : t.bg2, color: sort === o.value ? t.surface : t.muted, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", fontWeight: 700 }}>{o.icon}</span>
                            <span style={{ fontSize: "15px", fontWeight: sort === o.value ? 600 : 400, color: t.text }}>{o.label}</span>
                        </div>
                        {sort === o.value && <Check size={18} color={t.text} strokeWidth={2.5} />}
                    </button>
                ))}
            </div>
        </BottomSheet>
    );
}

function MobileCatTree({ nodes, activeSlug, onSelect, depth = 0 }: { nodes: RawCategory[]; activeSlug: string | null; onSelect: (s: string) => void; depth?: number; }) {
    const { t } = useTheme();
    const [collapsed, setCollapsed] = useState<Record<number, boolean>>({});
    const isColl = (id: number) => collapsed[id] !== false;
    const toggle = (id: number) => setCollapsed(p => ({ ...p, [id]: !isColl(id) }));
    return (
        <div>
            {nodes.map(node => {
                const kids = node.children?.length ? node.children : node.sub ? [node.sub] : [];
                const active = activeSlug === node.slug;
                return (
                    <div key={node.id}>
                        <div style={{ display: "flex", alignItems: "center", borderBottom: `1px solid ${t.line}`, paddingLeft: `${depth * 16}px` }}>
                            {kids.length > 0 ? <button onClick={() => toggle(node.id)} style={{ width: "44px", height: "44px", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", cursor: "pointer", color: t.muted }}><ChevronRight size={14} style={{ transition: "transform .18s", transform: isColl(node.id) ? "rotate(0deg)" : "rotate(90deg)" }} /></button> : <span style={{ width: "44px", flexShrink: 0 }} />}
                            <button onClick={() => onSelect(node.slug)} style={{ flex: 1, height: "44px", display: "flex", alignItems: "center", justifyContent: "space-between", paddingRight: "8px", background: "none", border: "none", cursor: "pointer", fontFamily: "inherit" }}>
                                <span style={{ fontSize: depth === 0 ? "15px" : "14px", fontWeight: active ? 700 : depth === 0 ? 500 : 400, color: active ? t.text : depth === 0 ? t.text : t.muted }}>{node.name}</span>
                                {active && <Check size={16} color={t.text} strokeWidth={2.5} />}
                            </button>
                        </div>
                        {!isColl(node.id) && kids.length > 0 && <MobileCatTree nodes={kids} activeSlug={activeSlug} onSelect={onSelect} depth={depth + 1} />}
                    </div>
                );
            })}
        </div>
    );
}

function FilterSheet({ open, onClose, catTree, catSlug, onCatSelect, priceRange, onPriceChange, onReset, hasFilters }: {
    open: boolean; onClose: () => void; catTree: RawCategory[]; catSlug: string | null;
    onCatSelect: (s: string) => void; priceRange: [number, number]; onPriceChange: (v: [number, number]) => void;
    onReset: () => void; hasFilters: boolean;
}) {
    const { t } = useTheme();
    const [section, setSection] = useState<"cat" | "price">("cat");
    return (
        <BottomSheet open={open} onClose={onClose} title="Filtres">
            <div style={{ display: "flex", marginTop: "16px", background: t.bg, borderRadius: "12px", padding: "3px" }}>
                {(["cat", "price"] as const).map(s => (
                    <button key={s} onClick={() => setSection(s)} style={{ flex: 1, height: "38px", borderRadius: "9px", border: "none", background: section === s ? t.surface : "transparent", color: section === s ? t.text : t.muted, fontSize: "13px", fontWeight: section === s ? 700 : 500, cursor: "pointer", fontFamily: "inherit", transition: "all .15s" }}>
                        {s === "cat" ? "Catégories" : "Prix"}
                    </button>
                ))}
            </div>
            {section === "cat" && (
                <div style={{ marginTop: "12px" }}>
                    <button onClick={() => onCatSelect("")} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", height: "44px", padding: "0 8px 0 4px", background: "none", border: "none", borderBottom: `1px solid ${t.line}`, cursor: "pointer", fontFamily: "inherit" }}>
                        <span style={{ fontSize: "15px", fontWeight: !catSlug ? 700 : 400, color: t.text }}>Tous</span>
                        {!catSlug && <Check size={16} color={t.text} strokeWidth={2.5} />}
                    </button>
                    <MobileCatTree nodes={catTree} activeSlug={catSlug} onSelect={onCatSelect} />
                </div>
            )}
            {section === "price" && <div style={{ marginTop: "18px" }}><PriceSlider min={0} max={8000} value={priceRange} onChange={onPriceChange} /></div>}
            <div style={{ marginTop: "28px", display: "flex", gap: "10px" }}>
                {hasFilters && <button onClick={() => { onReset(); onClose(); }} style={{ flex: 1, height: "52px", borderRadius: "14px", border: `1.5px solid ${t.line}`, background: t.surface, color: t.text, fontSize: "15px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Effacer</button>}
                <button onClick={onClose} style={{ flex: 2, height: "52px", borderRadius: "14px", border: "none", background: t.text, color: t.surface, fontSize: "15px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Voir les résultats</button>
            </div>
        </BottomSheet>
    );
}

// ─── Breadcrumb ───────────────────────────────────────────────────────────────
function Breadcrumb({ catSlug, catMap }: { catSlug: string | null; catMap: Map<string, { name: string; ancestors: RawCategory[] }>; }) {
    const { t } = useTheme();
    const crumbs: { label: string; slug: string | null }[] = [{ label: "Accueil", slug: null }];
    if (catSlug) { const entry = catMap.get(catSlug); if (entry) { entry.ancestors.forEach(a => crumbs.push({ label: a.name, slug: a.slug })); crumbs.push({ label: entry.name, slug: catSlug }); } }
    return (
        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
            {crumbs.map((crumb, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    {i > 0 && <ChevronRight size={12} color={t.muted} />}
                    {i === crumbs.length - 1
                        ? <span style={{ fontSize: "12px", fontWeight: 600, color: t.text }}>{crumb.label === "Accueil" ? <Home size={13} style={{ marginBottom: "-2px" }} /> : crumb.label}</span>
                        : <Link to={crumb.slug ? `/products?cat=${crumb.slug}` : "/products"} style={{ fontSize: "12px", color: t.muted, textDecoration: "none" }} onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = t.text} onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = t.muted}>
                            {crumb.label === "Accueil" ? <Home size={13} style={{ marginBottom: "-2px" }} /> : crumb.label}
                        </Link>}
                </div>
            ))}
        </div>
    );
}

// ─── Pagination ───────────────────────────────────────────────────────────────
function PageBtn({ children, disabled, active = false, onClick }: { children: React.ReactNode; disabled: boolean; active?: boolean; onClick: () => void; }) {
    const { t } = useTheme();
    return (
        <button disabled={disabled} onClick={onClick} style={{ height: "32px", minWidth: "32px", padding: "0 8px", fontSize: "12px", fontWeight: active ? 700 : 400, border: `1px solid ${active ? t.text : t.line}`, borderRadius: "8px", background: active ? t.text : "transparent", color: active ? t.surface : disabled ? t.muted : t.text, cursor: disabled ? "default" : "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {children}
        </button>
    );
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

// ═════════════════════════════════════════════════════════════════════════════
// MAIN PAGE
// ═════════════════════════════════════════════════════════════════════════════
export default function CataloguePage() {
    const { t } = useTheme();
    const { toast: cartToast, showCartToast, clearToast } = useCartToast();
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();
    const isMobile = useIsMobile();
    const { zoom, isMobile: zoomIsMobile, windowH } = useZoom();
    const { wishedIds, toggle: wishToggle } = useWishlist();
    const { addItem } = useCart();

    const catSlug = searchParams.get("cat") ?? null;
    const search = searchParams.get("q") ?? "";
    const minPrice = parseInt(searchParams.get("min") ?? "0", 10);
    const maxPrice = parseInt(searchParams.get("max") ?? "8000", 10);
    const sort = searchParams.get("sort") ?? "newest";
    const page = parseInt(searchParams.get("page") ?? "1", 10);

    const [products, setProducts] = useState<Product[]>([]);
    const [pagination, setPagination] = useState<Pagination | null>(null);
    const [loading, setLoading] = useState(true);
    const [catTree, setCatTree] = useState<RawCategory[]>([]);
    const [catMap, setCatMap] = useState<Map<string, { name: string; ancestors: RawCategory[] }>>(new Map());
    const [priceRange, setPriceRange] = useState<[number, number]>([minPrice, maxPrice === 0 ? 8000 : maxPrice]);
    const [searchInput, setSearchInput] = useState(search);
    const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
    const [sortOpen, setSortOpen] = useState(false);
    const [filterOpen, setFilterOpen] = useState(false);

    const priceDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
    const sortRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        api.get<{ success: boolean; data: RawCategory[] }>("/api/categories/tree")
            .then(res => { const tree = res.data ?? []; setCatTree(tree); setCatMap(buildCatMap(tree)); })
            .catch(() => { });
    }, []);

    useEffect(() => {
        function h(e: MouseEvent) { if (sortRef.current && !sortRef.current.contains(e.target as Node)) setSortOpen(false); }
        document.addEventListener("mousedown", h);
        return () => document.removeEventListener("mousedown", h);
    }, []);

    useEffect(() => {
        const lo = parseInt(searchParams.get("min") ?? "0", 10);
        const hi = parseInt(searchParams.get("max") ?? "8000", 10);
        setPriceRange([lo || 0, hi || 8000]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams.get("min"), searchParams.get("max")]);

    function updateParams(updates: Record<string, string | null>) {
        const next = new URLSearchParams(searchParams);
        for (const [k, v] of Object.entries(updates)) { if (v === null || v === "") next.delete(k); else next.set(k, v); }
        next.delete("page");
        setSearchParams(next);
        scrollToTop();
    }

    const handleAddToCart = (product: Product) => {
        const img = withBase(product.images[0]) || "";
        addItem({ productId: product.id, title: product.title, price: product.price || 0, quantity: 1, image: img, slug: product.slug } as CartItem);
        showCartToast(product.title);
    };

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            params.set("pagination[page]", String(page));
            params.set("pagination[pageSize]", String(PAGE_SIZE));
            if (catSlug) params.set("filters[category][slug][$eq]", catSlug);
            if (search.trim()) params.set("search", search.trim());
            if (minPrice > 0) params.set("minPrice", String(minPrice));
            if (maxPrice < 8000) params.set("maxPrice", String(maxPrice));
            if (sort !== "newest") params.set("sort", sort);
            const res = await api.get<{ success: boolean; data: RawProduct[]; pagination: Pagination }>(`/api/products?${params}`);
            let prods = (res.data ?? []).map(normalise);
            if (minPrice > 0 || maxPrice < 8000) prods = prods.filter(p => { const price = p.price ?? 0; return price >= minPrice && price <= maxPrice; });
            if (sort === "price_asc") prods = [...prods].sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
            if (sort === "price_desc") prods = [...prods].sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
            if (sort === "name_asc") prods = [...prods].sort((a, b) => a.title.localeCompare(b.title, "fr"));
            setProducts(prods); setPagination(res.pagination ?? null);
        } catch { setProducts([]); }
        finally { setLoading(false); }
    }, [catSlug, search, minPrice, maxPrice, sort, page]);

    useEffect(() => { load(); }, [load]);

    function handleCatSelect(slug: string) { updateParams({ cat: slug === "" ? null : catSlug === slug ? null : slug }); }
    function handleSearchInput(val: string) {
        setSearchInput(val);
        if (searchDebounce.current) clearTimeout(searchDebounce.current);
        searchDebounce.current = setTimeout(() => updateParams({ q: val || null }), 350);
    }
    function handlePriceChange(v: [number, number]) {
        setPriceRange(v);
        if (priceDebounce.current) clearTimeout(priceDebounce.current);
        priceDebounce.current = setTimeout(() => updateParams({ min: v[0] > 0 ? String(v[0]) : null, max: v[1] < 8000 ? String(v[1]) : null }), 400);
    }
    function handleReset() { navigate("/products"); setSearchInput(""); setPriceRange([0, 8000]); scrollToTop(); }
    function goToPage(p: number) { const next = new URLSearchParams(searchParams); next.set("page", String(p)); setSearchParams(next); scrollToTop(); }

    const totalPages = pagination?.totalPages ?? 1;
    const total = pagination?.total ?? 0;
    const hasFilters = !!(catSlug || search || minPrice > 0 || maxPrice < 8000);
    const sortLabel = SORT_OPTIONS.find(o => o.value === sort)?.label ?? "Trier";
    const activeCount = [catSlug, search, (minPrice > 0 || maxPrice < 8000) ? "price" : null].filter(Boolean).length;
    const catName = catSlug && catMap.get(catSlug) ? catMap.get(catSlug)!.name : null;

    // ── MOBILE ────────────────────────────────────────────────────────────────
    if (isMobile) return (
        <>
            <style>{`@keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}`}</style>
            <SortSheet open={sortOpen} onClose={() => setSortOpen(false)} sort={sort} onSort={v => updateParams({ sort: v === "newest" ? null : v })} />
            <FilterSheet open={filterOpen} onClose={() => setFilterOpen(false)} catTree={catTree} catSlug={catSlug} onCatSelect={handleCatSelect} priceRange={priceRange} onPriceChange={handlePriceChange} onReset={handleReset} hasFilters={hasFilters} />
            <div style={{ fontFamily: "inherit", background: t.bg, minHeight: "400px" }}>
                <div style={{ padding: "20px 16px 14px", background: t.surface, borderBottom: `1px solid ${t.line}` }}>
                    <h1 style={{ margin: "0 0 3px", fontSize: "20px", fontWeight: 700, color: t.text, letterSpacing: "-0.02em" }}>{catName ?? "Catalogue"}</h1>
                    <p style={{ margin: 0, fontSize: "12px", color: t.muted }}>{loading ? "Chargement…" : `${total} produit${total !== 1 ? "s" : ""}`}</p>
                </div>
                <div style={{ background: t.surface, borderBottom: `1px solid ${t.line}`, padding: "10px 16px", display: "flex", gap: "8px", alignItems: "center" }}>
                    <button onClick={() => setFilterOpen(true)} style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: "6px", height: "36px", padding: "0 14px", borderRadius: "10px", border: `1.5px solid ${activeCount > 0 ? t.text : t.line}`, background: activeCount > 0 ? t.text : t.surface, color: activeCount > 0 ? t.surface : t.text, fontSize: "13px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                        <Filter size={13} /> Filtres
                        {activeCount > 0 && <span style={{ width: "18px", height: "18px", borderRadius: "50%", background: t.surface, color: t.text, fontSize: "10px", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>{activeCount}</span>}
                    </button>
                    <button onClick={() => setSortOpen(true)} style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: "6px", height: "36px", padding: "0 14px", borderRadius: "10px", border: `1.5px solid ${sort !== "newest" ? t.text : t.line}`, background: sort !== "newest" ? t.text : t.surface, color: sort !== "newest" ? t.surface : t.text, fontSize: "13px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                        <ArrowUpDown size={13} /> {sort !== "newest" ? sortLabel : "Trier"}
                    </button>
                    <div style={{ flex: 1 }} />
                    <div style={{ flexShrink: 0, display: "flex", padding: "2px", background: t.bg, border: `1px solid ${t.line}`, borderRadius: "8px" }}>
                        {(["grid", "list"] as const).map(v => (
                            <button key={v} onClick={() => setViewMode(v)} style={{ width: "30px", height: "30px", borderRadius: "6px", border: "none", cursor: "pointer", background: viewMode === v ? t.surface : "transparent", color: viewMode === v ? t.text : t.muted, display: "flex", alignItems: "center", justifyContent: "center", transition: "all .15s" }}>
                                {v === "grid" ? <LayoutGrid size={13} /> : <List size={13} />}
                            </button>
                        ))}
                    </div>
                </div>
                {(catSlug || search || minPrice > 0 || maxPrice < 8000) && (
                    <div style={{ display: "flex", gap: "6px", padding: "8px 16px", overflowX: "auto", scrollbarWidth: "none", background: t.surface, borderBottom: `1px solid ${t.line}` }}>
                        {catSlug && catMap.get(catSlug) && <div style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", gap: "4px", height: "26px", padding: "0 10px", borderRadius: "13px", background: t.bg2, color: t.text, fontSize: "11px", fontWeight: 600 }}>{catMap.get(catSlug)!.name}<button onClick={() => updateParams({ cat: null })} style={{ background: "none", border: "none", cursor: "pointer", color: t.muted, display: "flex", padding: "0 0 0 2px" }}><X size={10} /></button></div>}
                        {search && <div style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", gap: "4px", height: "26px", padding: "0 10px", borderRadius: "13px", background: t.bg2, color: t.text, fontSize: "11px", fontWeight: 600 }}>"{search}"<button onClick={() => { setSearchInput(""); updateParams({ q: null }); }} style={{ background: "none", border: "none", cursor: "pointer", color: t.muted, display: "flex", padding: "0 0 0 2px" }}><X size={10} /></button></div>}
                        {(minPrice > 0 || maxPrice < 8000) && <div style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", gap: "4px", height: "26px", padding: "0 10px", borderRadius: "13px", background: t.bg2, color: t.text, fontSize: "11px", fontWeight: 600 }}>{minPrice}€ – {maxPrice}€<button onClick={() => { setPriceRange([0, 8000]); updateParams({ min: null, max: null }); }} style={{ background: "none", border: "none", cursor: "pointer", color: t.muted, display: "flex", padding: "0 0 0 2px" }}><X size={10} /></button></div>}
                        <button onClick={handleReset} style={{ flexShrink: 0, height: "26px", padding: "0 10px", borderRadius: "13px", background: "none", border: `1px solid ${t.line}`, color: t.muted, fontSize: "11px", cursor: "pointer", fontFamily: "inherit" }}>Tout effacer</button>
                    </div>
                )}
                <div style={{ padding: "12px 12px 0" }}>
                    {loading ? (
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                            {Array.from({ length: 6 }).map((_, i) => (
                                <div key={i} style={{ borderRadius: "12px", overflow: "hidden", background: t.surface, border: `1px solid ${t.line}` }}>
                                    <div style={{ paddingBottom: "120%", background: `linear-gradient(90deg,${t.bg} 0%,${t.bg2} 50%,${t.bg} 100%)`, backgroundSize: "200% 100%", animation: "shimmer 1.4s infinite" }} />
                                    <div style={{ padding: "10px" }}><div style={{ height: "12px", borderRadius: "4px", background: t.bg2, marginBottom: "6px" }} /><div style={{ height: "12px", borderRadius: "4px", background: t.bg2, width: "60%" }} /></div>
                                </div>
                            ))}
                        </div>
                    ) : products.length === 0 ? (
                        <div style={{ padding: "80px 24px", textAlign: "center" }}>
                            <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: t.bg2, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}><Package size={28} color={t.muted} /></div>
                            <p style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: 700, color: t.text }}>Aucun produit trouvé</p>
                            <p style={{ margin: "0 0 20px", fontSize: "13px", color: t.muted }}>Essayez d'ajuster vos filtres</p>
                            {hasFilters && <button onClick={handleReset} style={{ padding: "12px 28px", borderRadius: "12px", border: "none", background: t.text, color: t.surface, fontSize: "14px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Effacer les filtres</button>}
                        </div>
                    ) : viewMode === "grid" ? (
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                            {products.map(p => <MobileProductCard key={p.id} product={p} wishedIds={wishedIds} onWishToggle={wishToggle} onAddToCart={handleAddToCart} />)}
                        </div>
                    ) : (
                        <div style={{ background: t.surface, borderRadius: "12px", overflow: "hidden", border: `1px solid ${t.line}` }}>
                            {products.map(p => <MobileProductRow key={p.id} product={p} wishedIds={wishedIds} onWishToggle={wishToggle} onAddToCart={handleAddToCart} />)}
                        </div>
                    )}
                </div>
                {!loading && totalPages > 1 && (
                    <div style={{ padding: "20px 16px 24px" }}>
                        {page < totalPages && <button onClick={() => goToPage(page + 1)} style={{ width: "100%", height: "50px", borderRadius: "14px", border: `1.5px solid ${t.line}`, background: t.surface, color: t.text, fontSize: "14px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>Voir plus<span style={{ fontSize: "12px", color: t.muted }}>({page * PAGE_SIZE} / {total})</span></button>}
                        <div style={{ textAlign: "center", marginTop: "10px", fontSize: "11px", color: t.muted }}>Page {page} / {totalPages}</div>
                    </div>
                )}
            </div>
        </>
    );

    // ── DESKTOP — new 2-row / 2-col layout ───────────────────────────────────
    //
    // Row 1 (fixed height): title + breadcrumb + "Effacer les filtres"
    // Row 2 (fills remaining viewport): sidebar LEFT fixed | products RIGHT scrollable
    //
    // The outer wrapper fills exactly the viewport height below the navbar.
    // The inner div is zoomed to BASE_WIDTH, so we must account for zoom in heights.

    const viewportH = windowH - NAVBAR_H;

    return (
        <>
            <style>{`.cat-no-scroll::-webkit-scrollbar { display: none; }`}</style>
            <div style={{
                width: "100%",
                height: `${viewportH}px`,
                overflow: "hidden",
                background: t.bg,
                fontFamily: "inherit",
            }}>
                {/* Zoom wrapper — same pattern as before but fills viewport height */}
                <div style={{
                    width: zoomIsMobile ? "100%" : `${BASE_WIDTH}px`,
                    height: zoomIsMobile ? "100%" : `${viewportH / zoom}px`,
                    zoom: zoomIsMobile ? 1 : zoom,
                    transformOrigin: "top left",
                    display: "flex",
                    flexDirection: "column",
                }}>
                    {/* ── ROW 1 — header bar ── */}
                    <div style={{
                        width: "72.91%",
                        margin: "0 auto",
                        flexShrink: 0,
                        padding: "24px 0 16px",
                        borderBottom: `1px solid ${t.line}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "12px",
                        flexWrap: "wrap",
                    }}>
                        {/* Left: title + breadcrumb stacked */}
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
                            <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 800, color: t.text, letterSpacing: "-0.03em", lineHeight: 1 }}>
                                {catName ?? "Catalogue"}
                            </h1>
                            <Breadcrumb catSlug={catSlug} catMap={catMap} />
                        </div>

                        {/* Right: count + reset */}
                        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexShrink: 0 }}>
                            <span style={{ fontSize: "12px", color: t.muted }}>
                                {loading ? "Chargement…" : `${total} produit${total !== 1 ? "s" : ""}`}
                            </span>
                            {hasFilters && (
                                <button onClick={handleReset}
                                    style={{ display: "flex", alignItems: "center", gap: "5px", height: "28px", padding: "0 10px", borderRadius: "7px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "11px", cursor: "pointer", fontFamily: "inherit", transition: "color 0.15s" }}
                                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = t.text}
                                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = t.muted}>
                                    <X size={11} /> Effacer les filtres
                                </button>
                            )}
                        </div>
                    </div>

                    {/* ── ROW 2 — sidebar + products ── */}
                    <div style={{
                        width: "72.91%",
                        margin: "0 auto",
                        flex: 1,
                        overflow: "hidden",
                        display: "flex",
                        gap: "32px",
                        paddingTop: "24px",
                        minHeight: 0,
                    }}>
                        {/* ── LEFT: Sidebar — fixed, no scroll ── */}
                        <div className="cat-no-scroll" style={{
                            width: "220px",
                            flexShrink: 0,
                            display: "flex",
                            flexDirection: "column",
                            gap: "0",
                            paddingBottom: "24px",
                            overflowY: "auto",
                            scrollbarWidth: "none" as const,
                            // Does NOT flex-grow — stays at 220px height capped by parent
                        }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingBottom: "14px", flexShrink: 0 }}>
                                <span style={{ fontSize: "11px", fontWeight: 700, color: t.muted, letterSpacing: "0.1em", textTransform: "uppercase", display: "flex", alignItems: "center", gap: "6px" }}>
                                    <SlidersHorizontal size={12} /> Filtres
                                </span>
                                {hasFilters && (
                                    <button onClick={handleReset} style={{ fontSize: "10px", color: t.muted, background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: "3px", padding: 0 }}>
                                        <X size={10} /> Tout effacer
                                    </button>
                                )}
                            </div>

                            {/* Search */}
                            <div style={{ position: "relative", marginBottom: "18px", flexShrink: 0 }}>
                                <Search size={12} style={{ position: "absolute", left: "9px", top: "50%", transform: "translateY(-50%)", color: t.muted, pointerEvents: "none" }} />
                                <input value={searchInput} onChange={e => handleSearchInput(e.target.value)} placeholder="Rechercher…"
                                    style={{ width: "100%", height: "34px", paddingLeft: "28px", paddingRight: "10px", fontSize: "12px", color: t.text, background: t.bg, border: `1px solid ${t.line}`, borderRadius: "8px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" as const }}
                                    onFocus={e => (e.target.style.borderColor = t.muted)}
                                    onBlur={e => (e.target.style.borderColor = t.line)} />
                            </div>

                            {/* Categories */}
                            <div style={{ marginBottom: "20px" }}>
                                <div style={{ fontSize: "11px", fontWeight: 700, color: t.muted, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "8px" }}>Catégories</div>
                                {catTree.length === 0 ? <p style={{ fontSize: "12px", color: t.muted, margin: 0 }}>Chargement…</p> : <CatTree nodes={catTree} activeSlugs={catSlug ? [catSlug] : []} onSelect={handleCatSelect} />}
                            </div>

                            <div style={{ height: "1px", background: t.line, margin: "0 0 18px", flexShrink: 0 }} />

                            {/* Price */}
                            <div>
                                <div style={{ fontSize: "11px", fontWeight: 700, color: t.muted, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "4px" }}>Prix</div>
                                <PriceSlider min={0} max={8000} value={priceRange} onChange={handlePriceChange} />
                            </div>
                        </div>

                        {/* ── RIGHT: Products — scrollable ── */}
                        <div className="cat-no-scroll" style={{
                            flex: 1,
                            minWidth: 0,
                            overflowY: "auto",
                            paddingBottom: "40px",
                            scrollbarWidth: "none" as const,
                        }}>
                            {/* Toolbar */}
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px", gap: "12px", flexWrap: "wrap", position: "sticky", top: 0, background: t.bg, zIndex: 10, paddingBottom: "12px", paddingTop: "2px" }}>
                                {/* Active filter chips */}
                                <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", flex: 1, minWidth: 0 }}>
                                    {catSlug && catMap.get(catSlug) && (
                                        <div style={{ display: "inline-flex", alignItems: "center", gap: "4px", height: "24px", padding: "0 8px", borderRadius: "12px", background: t.bg2, border: `1px solid ${t.line}`, color: t.text, fontSize: "11px", fontWeight: 600 }}>
                                            {catMap.get(catSlug)!.name}
                                            <button onClick={() => updateParams({ cat: null })} style={{ background: "none", border: "none", cursor: "pointer", color: t.muted, display: "flex", padding: "0 0 0 2px" }}><X size={9} /></button>
                                        </div>
                                    )}
                                    {search && (
                                        <div style={{ display: "inline-flex", alignItems: "center", gap: "4px", height: "24px", padding: "0 8px", borderRadius: "12px", background: t.bg2, border: `1px solid ${t.line}`, color: t.text, fontSize: "11px", fontWeight: 600 }}>
                                            "{search}"
                                            <button onClick={() => { setSearchInput(""); updateParams({ q: null }); }} style={{ background: "none", border: "none", cursor: "pointer", color: t.muted, display: "flex", padding: "0 0 0 2px" }}><X size={9} /></button>
                                        </div>
                                    )}
                                    {(minPrice > 0 || maxPrice < 8000) && (
                                        <div style={{ display: "inline-flex", alignItems: "center", gap: "4px", height: "24px", padding: "0 8px", borderRadius: "12px", background: t.bg2, border: `1px solid ${t.line}`, color: t.text, fontSize: "11px", fontWeight: 600 }}>
                                            {minPrice}€ – {maxPrice}€
                                            <button onClick={() => { setPriceRange([0, 8000]); updateParams({ min: null, max: null }); }} style={{ background: "none", border: "none", cursor: "pointer", color: t.muted, display: "flex", padding: "0 0 0 2px" }}><X size={9} /></button>
                                        </div>
                                    )}
                                </div>

                                {/* Sort + view mode */}
                                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                                    <div ref={sortRef} style={{ position: "relative" }}>
                                        <button onClick={() => setSortOpen(v => !v)} style={{ display: "flex", alignItems: "center", gap: "6px", height: "32px", padding: "0 12px", borderRadius: "8px", border: `1px solid ${t.line}`, background: t.surface, color: t.text, fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}>
                                            {sortLabel} <ChevronDown size={12} style={{ transition: "transform .15s", transform: sortOpen ? "rotate(180deg)" : "rotate(0)" }} />
                                        </button>
                                        {sortOpen && (
                                            <div style={{ position: "absolute", top: "calc(100% + 4px)", right: 0, width: "160px", background: t.surface, border: `1px solid ${t.line}`, borderRadius: "10px", boxShadow: "0 8px 24px rgba(0,0,0,.12)", zIndex: 50, padding: "4px" }}>
                                                {SORT_OPTIONS.map(o => (
                                                    <button key={o.value} onClick={() => { updateParams({ sort: o.value === "newest" ? null : o.value }); setSortOpen(false); }}
                                                        style={{ width: "100%", height: "32px", padding: "0 10px", display: "flex", alignItems: "center", background: sort === o.value ? t.bg2 : "transparent", border: "none", borderRadius: "6px", fontSize: "12px", color: sort === o.value ? t.text : t.muted, cursor: "pointer", fontFamily: "inherit", fontWeight: sort === o.value ? 600 : 400 }}
                                                        onMouseEnter={e => { if (sort !== o.value) (e.currentTarget as HTMLElement).style.background = t.bg; }}
                                                        onMouseLeave={e => { if (sort !== o.value) (e.currentTarget as HTMLElement).style.background = "transparent"; }}>
                                                        {o.label}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <div style={{ display: "flex", gap: "2px", padding: "3px", background: t.bg, border: `1px solid ${t.line}`, borderRadius: "9px" }}>
                                        {(["grid", "list"] as const).map(v => (
                                            <button key={v} onClick={() => setViewMode(v)} style={{ width: "26px", height: "26px", borderRadius: "6px", display: "flex", alignItems: "center", justifyContent: "center", border: "none", cursor: "pointer", background: viewMode === v ? t.surface : "transparent", color: viewMode === v ? t.text : t.muted, boxShadow: viewMode === v ? `0 0 0 1px ${t.line}` : "none", transition: "background .1s" }}>
                                                {v === "grid" ? <LayoutGrid size={13} /> : <List size={13} />}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Products */}
                            {loading ? (
                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: "16px" }}>
                                    {Array.from({ length: 12 }).map((_, i) => (
                                        <div key={i} style={{ borderRadius: "12px", overflow: "hidden", background: t.surface, border: `1px solid ${t.line}` }}>
                                            <div style={{ height: "200px", background: `linear-gradient(90deg,${t.bg} 0%,${t.bg2} 50%,${t.bg} 100%)`, backgroundSize: "200% 100%", animation: "shimmer 1.4s infinite" }} />
                                            <div style={{ padding: "12px" }}><div style={{ height: "13px", borderRadius: "4px", background: t.bg2, marginBottom: "8px" }} /><div style={{ height: "13px", borderRadius: "4px", background: t.bg2, width: "55%" }} /></div>
                                        </div>
                                    ))}
                                </div>
                            ) : products.length === 0 ? (
                                <div style={{ padding: "80px 0", textAlign: "center" }}>
                                    <Package size={36} color={t.muted} style={{ margin: "0 auto 12px" }} />
                                    <p style={{ margin: 0, fontSize: "14px", fontWeight: 500, color: t.text }}>Aucun produit trouvé</p>
                                    <p style={{ margin: "4px 0 0", fontSize: "12px", color: t.muted }}>Essayez d'ajuster vos filtres</p>
                                </div>
                            ) : viewMode === "grid" ? (
                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: "16px" }}>
                                    {products.map(p => <ProductCard key={p.id} product={p} wishedIds={wishedIds} onWishToggle={wishToggle} onAddToCart={handleAddToCart} />)}
                                </div>
                            ) : (
                                <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: "12px", overflow: "hidden" }}>
                                    {products.map(p => <ProductRow key={p.id} product={p} wishedIds={wishedIds} onWishToggle={wishToggle} onAddToCart={handleAddToCart} />)}
                                </div>
                            )}

                            {/* Pagination */}
                            {!loading && totalPages > 1 && (
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", marginTop: "32px" }}>
                                    <PageBtn disabled={page === 1} onClick={() => goToPage(page - 1)}>
                                        <ChevronRight size={13} style={{ transform: "rotate(180deg)" }} />
                                    </PageBtn>
                                    {buildPages(page, totalPages).map((p, i) =>
                                        p === "…"
                                            ? <span key={`e${i}`} style={{ padding: "0 4px", fontSize: "12px", color: t.muted }}>…</span>
                                            : <PageBtn key={p} active={p === page} disabled={p === page} onClick={() => goToPage(p as number)}>{p}</PageBtn>
                                    )}
                                    <PageBtn disabled={page === totalPages} onClick={() => goToPage(page + 1)}>
                                        <ChevronRight size={13} />
                                    </PageBtn>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {cartToast && <CartToast message={cartToast} onDone={clearToast} />}
            </div>
        </>
    );
}