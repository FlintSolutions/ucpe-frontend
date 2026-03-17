import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { api } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useCart, type CartItem } from "../../context/CartContext";
import {
    Search, LayoutGrid, List, ChevronRight, ChevronDown,
    Package, SlidersHorizontal, X, Home, ChevronLeft,
    Check, Heart, ShoppingCart, ArrowUpDown,
} from "lucide-react";

// ─── Palette ──────────────────────────────────────────────────────────────────
const c = {
    text:    "#0f0f0f",
    muted:   "#929292",
    surface: "#ffffff",
    bg:      "#f7f7f7",
    bg2:     "#eeeeee",
    line:    "#e8e8e8",
    red:     "#e53535",
};

const BASE_WIDTH = 1440;
const MOBILE_BREAKPOINT = 768;

// ─── Zoom hook ────────────────────────────────────────────────────────────────
function useZoom() {
    const [zoom, setZoom] = useState(1);
    const [isMobile, setIsMobile] = useState(() => window.innerWidth < MOBILE_BREAKPOINT);
    const innerRef = useRef<HTMLDivElement>(null);
    const [scaledHeight, setScaledHeight] = useState<number | undefined>(undefined);

    useEffect(() => {
        const update = () => {
            const mobile = window.innerWidth < MOBILE_BREAKPOINT;
            setIsMobile(mobile);
            setZoom(mobile ? 1 : window.innerWidth / BASE_WIDTH);
        };
        update();
        window.addEventListener("resize", update);
        return () => window.removeEventListener("resize", update);
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (isMobile) { setScaledHeight(undefined); return; }
        const el = innerRef.current;
        if (!el) return;
        const ro = new ResizeObserver(() => setScaledHeight(el.scrollHeight * zoom));
        ro.observe(el);
        return () => ro.disconnect();
    }, [zoom, isMobile]);

    return { zoom, isMobile, innerRef, scaledHeight };
}

// ─── Responsive hook ──────────────────────────────────────────────────────────
function useIsMobile() {
    const [v, setV] = useState(() => window.innerWidth < MOBILE_BREAKPOINT);
    useEffect(() => {
        const fn = () => setV(window.innerWidth < MOBILE_BREAKPOINT);
        window.addEventListener("resize", fn);
        return () => window.removeEventListener("resize", fn);
    }, []);
    return v;
}

// ─── Wishlist hook ────────────────────────────────────────────────────────────
function useWishlist() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [wishedIds, setWishedIds] = useState<Set<number>>(new Set());

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (!user) { setWishedIds(new Set()); return; }
        api.get<{ success: boolean; data: { products: { id: number }[] } }>("/api/wishlists/me")
            .then(res => {
                const ids = (res.data?.products ?? []).map((p: { id: number }) => p.id);
                setWishedIds(new Set(ids));
            })
            .catch(err => console.error("[wishlist] load failed:", err));
    }, [user]);

    function toggle(productId: number) {
        if (!user) {
            navigate(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
            return;
        }
        const isWished = wishedIds.has(productId);
        setWishedIds(prev => {
            const next = new Set(prev);
            if (isWished) next.delete(productId);
            else next.add(productId);
            return next;
        });
        if (isWished) {
            api.delete(`/api/wishlists/me/remove/${productId}`)
                .catch(err => {
                    console.error("[wishlist] remove failed:", err);
                    setWishedIds(prev => { const next = new Set(prev); next.add(productId); return next; });
                });
        } else {
            api.post("/api/wishlists/me/add", { productId })
                .catch(err => {
                    console.error("[wishlist] add failed:", err);
                    setWishedIds(prev => { const next = new Set(prev); next.delete(productId); return next; });
                });
        }
    }

    return { wishedIds, toggle };
}

// ─── Types ────────────────────────────────────────────────────────────────────
interface CategoryNode { id: number; name: string; slug: string; sub: CategoryNode | null; }
interface RawProduct {
    id: number; title: string; slug: string; reference: string | null;
    price: string | number | null; originalPrice: string | number | null;
    discountPercent: string | number;
    images: string[] | string; variantImages: string[];
    inStock: number | boolean;
    category: CategoryNode | null; description: string | null;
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
        images: Array.isArray(raw.images) ? raw.images
            : typeof raw.images === "string"
                ? (() => { try { return JSON.parse(raw.images as string); } catch { return []; } })()
                : [],
        inStock: Boolean(Number(raw.inStock)),
        category: raw.category ?? null,
        variantImages: Array.isArray(raw.variantImages) ? raw.variantImages : [],
    };
}
function fmtPrice(p: number | null) { return p == null || isNaN(p) ? "—" : `${p.toFixed(2)} €`; }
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
    { value: "newest",     label: "Plus récents",    icon: "✦" },
    { value: "price_asc",  label: "Prix croissant",  icon: "↑" },
    { value: "price_desc", label: "Prix décroissant", icon: "↓" },
    { value: "name_asc",   label: "Nom A→Z",          icon: "A" },
];

// ─── Desktop: CatTree sidebar ─────────────────────────────────────────────────
function CatTree({ nodes, activeSlugs, onSelect }: { nodes: RawCategory[]; activeSlugs: string[]; onSelect: (s: string) => void; }) {
    const [col, setCol] = useState<Record<number, boolean>>({});
    const isColl = (id: number) => col[id] !== false;
    const toggle = (id: number) => setCol(p => ({ ...p, [id]: !isColl(id) }));
    function renderNode(node: RawCategory, depth: number) {
        const kids = node.children?.length ? node.children : node.sub ? [node.sub] : [];
        const active = activeSlugs.includes(node.slug);
        const indent = depth * 14;
        return (
            <div key={node.id}>
                <div style={{ display: "flex", alignItems: "center", paddingLeft: `${indent}px` }}>
                    {kids.length > 0 ? (
                        <button type="button" onClick={() => toggle(node.id)} style={{ width: "20px", height: "28px", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", color: c.muted, cursor: "pointer" }}>
                            <ChevronRight size={11} style={{ transition: "transform .15s", transform: isColl(node.id) ? "rotate(0)" : "rotate(90deg)" }} />
                        </button>
                    ) : <span style={{ width: "20px", flexShrink: 0 }} />}
                    <button type="button" onClick={() => onSelect(node.slug)} style={{ flex: 1, height: "28px", padding: "0 6px", display: "flex", alignItems: "center", gap: "6px", background: active ? c.bg2 : "none", border: "none", borderRadius: "6px", fontSize: depth === 0 ? "12px" : "11px", fontWeight: active ? 600 : depth === 0 ? 500 : 400, color: active ? c.text : depth === 0 ? c.text : c.muted, cursor: "pointer", fontFamily: "inherit", transition: "background .1s" }}
                        onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.background = c.bg; }}
                        onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.background = "none"; }}>
                        {depth > 0 && <span style={{ width: "4px", height: "4px", borderRadius: "50%", flexShrink: 0, background: active ? c.text : c.muted, opacity: 0.5 }} />}
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{node.name}</span>
                    </button>
                </div>
                {!isColl(node.id) && kids.length > 0 && kids.map(kid => renderNode(kid, depth + 1))}
            </div>
        );
    }
    return <div>{nodes.map(n => renderNode(n, 0))}</div>;
}

// ─── Price Slider ─────────────────────────────────────────────────────────────
function PriceSlider({ min, max, value, onChange }: { min: number; max: number; value: [number, number]; onChange: (v: [number, number]) => void; }) {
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
        function up() { ["mousemove","touchmove","mouseup","touchend"].forEach(ev => window.removeEventListener(ev, move as EventListener)); window.removeEventListener("mouseup", up); window.removeEventListener("touchend", up); }
        ["mousemove","touchmove"].forEach(ev => window.addEventListener(ev, move as EventListener));
        window.addEventListener("mouseup", up); window.addEventListener("touchend", up);
    }
    const commitLo = (s: string) => { const n = parseInt(s, 10); if (!isNaN(n)) onChange([clamp(n, min, value[1] - 1), value[1]]); };
    const commitHi = (s: string) => { const n = parseInt(s, 10); if (!isNaN(n)) onChange([value[0], clamp(n, value[0] + 1, max)]); };
    const loP = pct(value[0]); const hiP = pct(value[1]);
    const inp: React.CSSProperties = { width: "100%", height: "38px", padding: "0 28px 0 10px", fontSize: "13px", color: c.text, background: c.bg, border: `1.5px solid ${c.line}`, borderRadius: "10px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" };
    return (
        <div>
            <div ref={trackRef} style={{ position: "relative", height: "3px", background: c.line, borderRadius: "2px", margin: "22px 10px 30px" }}>
                <div style={{ position: "absolute", left: `${loP}%`, right: `${100 - hiP}%`, height: "100%", background: c.text, borderRadius: "2px" }} />
                {(["lo", "hi"] as const).map(thumb => (
                    <div key={thumb} onMouseDown={e => handleDrag(thumb, e)} onTouchStart={e => handleDrag(thumb, e)}
                        style={{ position: "absolute", left: `${thumb === "lo" ? loP : hiP}%`, top: "50%", transform: "translate(-50%,-50%)", width: "22px", height: "22px", borderRadius: "50%", background: c.surface, border: `2px solid ${c.text}`, cursor: "ew-resize", zIndex: 2, touchAction: "none", boxShadow: "0 1px 4px rgba(0,0,0,.15)" }} />
                ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 20px 1fr", alignItems: "center", gap: "6px" }}>
                <div style={{ position: "relative" }}>
                    <input type="number" min={min} max={value[1]-1} value={loInput} onChange={e => setLoInput(e.target.value)} onBlur={e => commitLo(e.target.value)} onKeyDown={e => e.key === "Enter" && commitLo(loInput)} style={inp} />
                    <span style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", fontSize: "11px", color: c.muted, pointerEvents: "none" }}>€</span>
                </div>
                <span style={{ textAlign: "center", fontSize: "12px", color: c.muted }}>—</span>
                <div style={{ position: "relative" }}>
                    <input type="number" min={value[0]+1} max={max} value={hiInput} onChange={e => setHiInput(e.target.value)} onBlur={e => commitHi(e.target.value)} onKeyDown={e => e.key === "Enter" && commitHi(hiInput)} style={inp} />
                    <span style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", fontSize: "11px", color: c.muted, pointerEvents: "none" }}>€</span>
                </div>
            </div>
        </div>
    );
}

// ─── Desktop Product Card ─────────────────────────────────────────────────────
function ProductCard({ product, wishedIds, onWishToggle, onAddToCart }: { product: Product; wishedIds: Set<number>; onWishToggle: (id: number) => void; onAddToCart: (product: Product) => void; }) {
    const img     = withBase(product.images[0]);
    const hearted = wishedIds.has(product.id);
    const [inCart, setInCart] = useState(false);
    return (
        <div style={{ background: c.surface, border: `1px solid ${c.line}`, borderRadius: "12px", overflow: "hidden", display: "flex", flexDirection: "column", position: "relative", transition: "box-shadow .15s, transform .15s" }}
            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = "0 4px 20px rgba(0,0,0,.09)"; el.style.transform = "translateY(-2px)"; }}
            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = "none"; el.style.transform = "none"; }}>
            <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none", display: "block" }}>
                <div style={{ height: "200px", background: c.bg, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden" }}>
                    {img ? <img src={img} style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform .3s" }} onMouseEnter={e => (e.currentTarget as HTMLElement).style.transform = "scale(1.04)"} onMouseLeave={e => (e.currentTarget as HTMLElement).style.transform = "scale(1)"} />
                        : <Package size={40} color={c.muted} />}
                    {product.discountPercent > 0 && <span style={{ position: "absolute", top: "8px", left: "8px", fontSize: "10px", fontWeight: 700, padding: "2px 7px", borderRadius: "5px", background: c.red, color: "#fff" }}>-{product.discountPercent}%</span>}
                    {!product.inStock && <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.3)", display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ fontSize: "11px", fontWeight: 600, color: "#fff", padding: "3px 10px", borderRadius: "5px", background: "rgba(0,0,0,.5)" }}>Épuisé</span></div>}
                </div>
            </Link>
            <button onClick={e => { e.preventDefault(); onWishToggle(product.id); }}
                style={{ position: "absolute", top: "8px", right: "8px", width: "30px", height: "30px", borderRadius: "50%", background: c.surface + "cc", backdropFilter: "blur(4px)", border: `1px solid ${c.line}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: hearted ? "#ef4444" : c.muted, transition: "color .15s" }}>
                <Heart size={13} fill={hearted ? "currentColor" : "none"} />
            </button>
            <div style={{ padding: "12px 12px 10px", flex: 1, display: "flex", flexDirection: "column", gap: "3px" }}>
                <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none" }}>
                    <div style={{ fontSize: "13px", fontWeight: 600, color: c.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{product.title}</div>
                </Link>
                {product.reference && <div style={{ fontSize: "10px", color: c.muted }}>Réf. {product.reference}</div>}
                {product.variantImages.length > 0 && (
                    <div style={{ display: "flex", gap: "4px", marginTop: "4px", flexWrap: "wrap" }}>
                        <div style={{ width: "20px", height: "20px", borderRadius: "4px", overflow: "hidden", border: `2px solid ${c.text}`, flexShrink: 0 }}>
                            {product.images[0] ? <img src={withBase(product.images[0])} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <div style={{ width: "100%", height: "100%", background: c.bg2 }} />}
                        </div>
                        {product.variantImages.slice(0, 4).map((url, i) => <div key={i} style={{ width: "20px", height: "20px", borderRadius: "4px", overflow: "hidden", border: `1px solid ${c.line}`, flexShrink: 0, opacity: .85 }}><img src={withBase(url)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div>)}
                        {product.variantImages.length > 4 && <div style={{ height: "20px", padding: "0 5px", borderRadius: "4px", background: c.bg2, border: `1px solid ${c.line}`, display: "flex", alignItems: "center", fontSize: "9px", color: c.muted, fontWeight: 700 }}>+{product.variantImages.length - 4}</div>}
                    </div>
                )}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "auto", paddingTop: "8px" }}>
                    <div>
                        {product.discountPercent > 0 && product.originalPrice != null
                            ? <div style={{ display: "flex", alignItems: "baseline", gap: "5px" }}><span style={{ fontSize: "14px", fontWeight: 700, color: c.text }}>{fmtPrice(product.price)}</span><span style={{ fontSize: "11px", color: c.muted, textDecoration: "line-through" }}>{fmtPrice(product.originalPrice)}</span></div>
                            : <span style={{ fontSize: "14px", fontWeight: 700, color: c.text }}>{fmtPrice(product.price)}</span>}
                    </div>
                    <button onClick={e => { e.preventDefault(); onAddToCart(product); setInCart(v => !v); }}
                        style={{ width: "32px", height: "32px", borderRadius: "8px", border: `1px solid ${inCart ? c.text : c.line}`, background: inCart ? c.text : "transparent", color: inCart ? c.surface : c.muted, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all .15s", flexShrink: 0 }}
                        onMouseEnter={e => { const el = e.currentTarget as HTMLElement; if (!inCart) { el.style.borderColor = c.text; el.style.color = c.text; } }}
                        onMouseLeave={e => { const el = e.currentTarget as HTMLElement; if (!inCart) { el.style.borderColor = c.line; el.style.color = c.muted; } }}>
                        <ShoppingCart size={14} />
                    </button>
                </div>
            </div>
        </div>
    );
}

// ─── Desktop Product Row ──────────────────────────────────────────────────────
function ProductRow({ product, wishedIds, onWishToggle, onAddToCart }: { product: Product; wishedIds: Set<number>; onWishToggle: (id: number) => void; onAddToCart: (product: Product) => void; }) {
    const img     = withBase(product.images[0]);
    // const hearted = wishedIds.has(product.id);
    return (
        <div style={{ display: "grid", gridTemplateColumns: "80px 1fr auto auto auto", gap: "16px", padding: "14px 16px", alignItems: "center", borderBottom: `1px solid ${c.line}`, transition: "background .1s" }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = c.bg}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}>
            <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none" }}>
                <div style={{ width: "80px", height: "64px", borderRadius: "8px", overflow: "hidden", background: c.bg2, border: `1px solid ${c.line}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {img ? <img src={img} style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} /> : <Package size={24} color={c.muted} />}
                </div>
            </Link>
            <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none", minWidth: 0 }}>
                <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: "13px", fontWeight: 600, color: c.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{product.title}</div>
                    {product.reference && <div style={{ fontSize: "11px", color: c.muted, marginTop: "1px" }}>Réf. {product.reference}</div>}
                    {product.variantImages.length > 0 && (
                        <div style={{ display: "flex", gap: "4px", marginTop: "6px" }}>
                            <div style={{ width: "18px", height: "18px", borderRadius: "3px", overflow: "hidden", border: `2px solid ${c.text}`, flexShrink: 0 }}>{product.images[0] ? <img src={withBase(product.images[0])} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <div style={{ width: "100%", height: "100%", background: c.bg2 }} />}</div>
                            {product.variantImages.slice(0,4).map((url,i) => <div key={i} style={{ width:"18px", height:"18px", borderRadius:"3px", overflow:"hidden", border:`1px solid ${c.line}`, flexShrink:0, opacity:.85 }}><img src={withBase(url)} style={{ width:"100%", height:"100%", objectFit:"cover" }} /></div>)}
                            {product.variantImages.length > 4 && <span style={{ fontSize:"9px", color:c.muted, fontWeight:700 }}>+{product.variantImages.length-4}</span>}
                        </div>
                    )}
                </div>
            </Link>
            <div style={{ textAlign: "right", flexShrink: 0 }}>
                {product.discountPercent > 0 && product.originalPrice != null
                    ? <><div style={{ fontSize:"14px", fontWeight:700, color:c.text }}>{fmtPrice(product.price)}</div><div style={{ fontSize:"11px", color:c.muted, textDecoration:"line-through" }}>{fmtPrice(product.originalPrice)}</div></>
                    : <div style={{ fontSize:"14px", fontWeight:700, color:c.text }}>{fmtPrice(product.price)}</div>}
                {!product.inStock && <div style={{ fontSize:"10px", color:c.red, fontWeight:600, marginTop:"2px" }}>Épuisé</div>}
            </div>
            <button onClick={() => onAddToCart(product)}
                style={{ width: "36px", height: "36px", borderRadius: "8px", border: `1px solid ${c.line}`, background: "transparent", color: c.muted, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0, transition: "all .15s" }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = c.text; (e.currentTarget as HTMLElement).style.color = c.text; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = c.line; (e.currentTarget as HTMLElement).style.color = c.muted; }}
                title="Ajouter au devis">
                <ShoppingCart size={14} />
            </button>
            <button onClick={() => onWishToggle(product.id)}
                style={{ width: "30px", height: "30px", borderRadius: "50%", border: `1px solid ${c.line}`, background: "transparent", color: wishedIds.has(product.id) ? "#ef4444" : c.muted, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0, transition: "color .15s" }}>
                <Heart size={13} fill={wishedIds.has(product.id) ? "currentColor" : "none"} />
            </button>
        </div>
    );
}

// ─── Mobile Product Card ──────────────────────────────────────────────────────
function MobileProductCard({ product, wishedIds, onWishToggle, onAddToCart }: { product: Product; wishedIds: Set<number>; onWishToggle: (id: number) => void; onAddToCart: (product: Product) => void; }) {
    const img     = withBase(product.images[0]);
    const hearted = wishedIds.has(product.id);
    return (
        <div style={{ position: "relative", background: c.surface, borderRadius: "0px", overflow: "hidden" }}>
            <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none", display: "block" }}>
                <div style={{ paddingBottom: "133%", position: "relative", background: c.bg2, overflow: "hidden" }}>
                    {img
                        ? <img src={img} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                        : <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><Package size={32} color={c.muted} /></div>}
                    {!product.inStock && (
                        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "6px 8px", background: "rgba(0,0,0,0.55)", textAlign: "center" }}>
                            <span style={{ fontSize: "10px", fontWeight: 700, color: "#fff", letterSpacing: "0.06em", textTransform: "uppercase" }}>Épuisé</span>
                        </div>
                    )}
                    {product.discountPercent > 0 && (
                        <div style={{ position: "absolute", top: "8px", left: "8px", background: c.red, color: "#fff", fontSize: "10px", fontWeight: 800, padding: "3px 7px", borderRadius: "4px" }}>
                            -{product.discountPercent}%
                        </div>
                    )}
                </div>
            </Link>
            <button onClick={e => { e.preventDefault(); onWishToggle(product.id); }}
                style={{ position: "absolute", top: "8px", right: "8px", width: "34px", height: "34px", borderRadius: "50%", background: "rgba(255,255,255,0.92)", border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: hearted ? "#ef4444" : "#999", transition: "color .15s" }}>
                <Heart size={15} fill={hearted ? "currentColor" : "none"} strokeWidth={1.8} />
            </button>
            <div style={{ padding: "8px 4px 14px" }}>
                <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none" }}>
                    <div style={{ fontSize: "12px", fontWeight: 500, color: c.text, lineHeight: 1.3, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as React.CSSProperties["WebkitBoxOrient"] }}>{product.title}</div>
                </Link>
                <div style={{ marginTop: "5px", display: "flex", alignItems: "center", gap: "5px" }}>
                    {product.discountPercent > 0 && product.originalPrice != null ? (
                        <><span style={{ fontSize: "13px", fontWeight: 700, color: c.text }}>{fmtPrice(product.price)}</span><span style={{ fontSize: "11px", color: c.muted, textDecoration: "line-through" }}>{fmtPrice(product.originalPrice)}</span></>
                    ) : (
                        <span style={{ fontSize: "13px", fontWeight: 700, color: c.text }}>{fmtPrice(product.price)}</span>
                    )}
                </div>
                {product.variantImages.length > 0 && (
                    <div style={{ display: "flex", gap: "3px", marginTop: "6px", flexWrap: "wrap" }}>
                        <div style={{ width: "16px", height: "16px", borderRadius: "50%", overflow: "hidden", border: `1.5px solid ${c.text}`, flexShrink: 0 }}>
                            {product.images[0] ? <img src={withBase(product.images[0])} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <div style={{ width: "100%", height: "100%", background: c.bg2 }} />}
                        </div>
                        {product.variantImages.slice(0, 3).map((url, i) => (
                            <div key={i} style={{ width: "16px", height: "16px", borderRadius: "50%", overflow: "hidden", border: `1px solid ${c.line}`, flexShrink: 0 }}>
                                <img src={withBase(url)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                            </div>
                        ))}
                        {product.variantImages.length > 3 && <span style={{ fontSize: "9px", color: c.muted, fontWeight: 700, alignSelf: "center" }}>+{product.variantImages.length - 3}</span>}
                    </div>
                )}
                <button
                    onClick={() => onAddToCart(product)}
                    disabled={!product.inStock}
                    style={{
                        width: "100%", height: "36px", borderRadius: "8px",
                        border: "none", background: !product.inStock ? c.bg2 : c.text,
                        color: !product.inStock ? c.muted : c.surface,
                        fontSize: "12px", fontWeight: 700, cursor: product.inStock ? "pointer" : "not-allowed",
                        fontFamily: "inherit", marginTop: "8px"
                    }}>
                    {product.inStock ? "Ajouter au devis" : "Épuisé"}
                </button>
            </div>
        </div>
    );
}

// ─── Mobile Product List Row ──────────────────────────────────────────────────
function MobileProductRow({ product, wishedIds, onWishToggle, onAddToCart }: { product: Product; wishedIds: Set<number>; onWishToggle: (id: number) => void; onAddToCart: (product: Product) => void; }) {
    const img     = withBase(product.images[0]);
    const hearted = wishedIds.has(product.id);
    return (
        <div style={{ display: "flex", gap: "12px", padding: "14px 16px", background: c.surface, borderBottom: `1px solid ${c.line}`, alignItems: "flex-start" }}>
            <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none", flexShrink: 0 }}>
                <div style={{ width: "90px", height: "110px", borderRadius: "8px", overflow: "hidden", background: c.bg2, position: "relative" }}>
                    {img
                        ? <img src={img} style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
                        : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}><Package size={24} color={c.muted} /></div>}
                    {product.discountPercent > 0 && (
                        <div style={{ position: "absolute", top: "5px", left: "5px", background: c.red, color: "#fff", fontSize: "9px", fontWeight: 800, padding: "2px 5px", borderRadius: "3px" }}>-{product.discountPercent}%</div>
                    )}
                </div>
            </Link>
            <div style={{ flex: 1, minWidth: 0 }}>
                <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none" }}>
                    <div style={{ fontSize: "13px", fontWeight: 500, color: c.text, lineHeight: 1.35, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as React.CSSProperties["WebkitBoxOrient"] }}>{product.title}</div>
                </Link>
                {product.reference && <div style={{ fontSize: "10px", color: c.muted, marginTop: "2px" }}>Réf. {product.reference}</div>}
                <div style={{ marginTop: "8px", display: "flex", alignItems: "center", gap: "5px" }}>
                    {product.discountPercent > 0 && product.originalPrice != null ? (
                        <><span style={{ fontSize: "15px", fontWeight: 700, color: c.text }}>{fmtPrice(product.price)}</span><span style={{ fontSize: "12px", color: c.muted, textDecoration: "line-through" }}>{fmtPrice(product.originalPrice)}</span></>
                    ) : (
                        <span style={{ fontSize: "15px", fontWeight: 700, color: c.text }}>{fmtPrice(product.price)}</span>
                    )}
                </div>
                {!product.inStock && <div style={{ fontSize: "10px", color: c.red, fontWeight: 600, marginTop: "3px" }}>Épuisé</div>}
                {product.variantImages.length > 0 && (
                    <div style={{ display: "flex", gap: "4px", marginTop: "8px" }}>
                        <div style={{ width: "20px", height: "20px", borderRadius: "50%", overflow: "hidden", border: `2px solid ${c.text}`, flexShrink: 0 }}>
                            {product.images[0] ? <img src={withBase(product.images[0])} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <div style={{ width: "100%", height: "100%", background: c.bg2 }} />}
                        </div>
                        {product.variantImages.slice(0, 4).map((url, i) => (
                            <div key={i} style={{ width: "20px", height: "20px", borderRadius: "50%", overflow: "hidden", border: `1px solid ${c.line}`, flexShrink: 0 }}>
                                <img src={withBase(url)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                            </div>
                        ))}
                        {product.variantImages.length > 4 && <span style={{ fontSize: "9px", color: c.muted, fontWeight: 700, alignSelf: "center" }}>+{product.variantImages.length - 4}</span>}
                    </div>
                )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", flexShrink: 0 }}>
                <button onClick={() => onWishToggle(product.id)}
                    style={{ flexShrink: 0, width: "34px", height: "34px", borderRadius: "50%", border: `1px solid ${c.line}`, background: c.surface, color: hearted ? "#ef4444" : c.muted, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "color .15s" }}>
                    <Heart size={15} fill={hearted ? "currentColor" : "none"} strokeWidth={1.8} />
                </button>
                <button onClick={() => onAddToCart(product)}
                    style={{ flexShrink: 0, width: "34px", height: "34px", borderRadius: "6px", border: `1px solid ${c.line}`, background: "transparent", color: c.muted, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all .15s" }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = c.text; (e.currentTarget as HTMLElement).style.color = c.text; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = c.line; (e.currentTarget as HTMLElement).style.color = c.muted; }}>
                    <ShoppingCart size={14} />
                </button>
            </div>
        </div>
    );
}

// ─── Bottom Sheet ─────────────────────────────────────────────────────────────
function BottomSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; }) {
    useEffect(() => {
        document.body.style.overflow = open ? "hidden" : "";
        return () => { document.body.style.overflow = ""; };
    }, [open]);
    return (
        <>
            <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 400, opacity: open ? 1 : 0, pointerEvents: open ? "auto" : "none", transition: "opacity .25s" }} />
            <div style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 401, background: c.surface, borderRadius: "18px 18px 0 0", maxHeight: "88dvh", display: "flex", flexDirection: "column", transform: open ? "translateY(0)" : "translateY(100%)", transition: "transform .32s cubic-bezier(0.32,0.72,0,1)", boxShadow: "0 -8px 40px rgba(0,0,0,.18)" }}>
                <div style={{ flexShrink: 0, padding: "10px 0 0", display: "flex", justifyContent: "center" }}>
                    <div style={{ width: "40px", height: "4px", borderRadius: "2px", background: c.line }} />
                </div>
                <div style={{ flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 20px 14px", borderBottom: `1px solid ${c.line}` }}>
                    <span style={{ fontSize: "17px", fontWeight: 700, color: c.text, letterSpacing: "-0.01em" }}>{title}</span>
                    <button onClick={onClose} style={{ width: "30px", height: "30px", borderRadius: "50%", border: "none", background: c.bg2, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                        <X size={14} color={c.text} />
                    </button>
                </div>
                <div style={{ overflowY: "auto", flex: 1, padding: "0 20px 40px" }}>
                    {children}
                </div>
            </div>
        </>
    );
}

// ─── Sort Sheet ───────────────────────────────────────────────────────────────
function SortSheet({ open, onClose, sort, onSort }: { open: boolean; onClose: () => void; sort: string; onSort: (v: string) => void; }) {
    return (
        <BottomSheet open={open} onClose={onClose} title="Trier par">
            <div style={{ paddingTop: "8px", display: "flex", flexDirection: "column", gap: "2px" }}>
                {SORT_OPTIONS.map(o => (
                    <button key={o.value} onClick={() => { onSort(o.value); onClose(); }}
                        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 4px", background: "none", border: "none", borderBottom: `1px solid ${c.line}`, cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                            <span style={{ width: "28px", height: "28px", borderRadius: "8px", background: sort === o.value ? c.text : c.bg2, color: sort === o.value ? c.surface : c.muted, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", fontWeight: 700 }}>{o.icon}</span>
                            <span style={{ fontSize: "15px", fontWeight: sort === o.value ? 600 : 400, color: c.text }}>{o.label}</span>
                        </div>
                        {sort === o.value && <Check size={18} color={c.text} strokeWidth={2.5} />}
                    </button>
                ))}
            </div>
        </BottomSheet>
    );
}

// ─── Mobile collapsible cat tree ──────────────────────────────────────────────
function MobileCatTree({ nodes, activeSlug, onSelect, depth = 0 }: { nodes: RawCategory[]; activeSlug: string | null; onSelect: (s: string) => void; depth?: number; }) {
    const [collapsed, setCollapsed] = useState<Record<number, boolean>>({});
    const isColl = (id: number) => collapsed[id] !== false;
    const toggle = (id: number) => setCollapsed(p => ({ ...p, [id]: !isColl(id) }));
    return (
        <div>
            {nodes.map(node => {
                const kids = node.children?.length ? node.children : node.sub ? [node.sub] : [];
                const active = activeSlug === node.slug;
                const indent = depth * 16;
                return (
                    <div key={node.id}>
                        <div style={{ display: "flex", alignItems: "center", borderBottom: `1px solid ${c.line}`, paddingLeft: `${indent}px` }}>
                            {kids.length > 0 ? (
                                <button onClick={() => toggle(node.id)} style={{ width: "44px", height: "44px", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", cursor: "pointer", color: c.muted }}>
                                    <ChevronRight size={14} style={{ transition: "transform .18s", transform: isColl(node.id) ? "rotate(0deg)" : "rotate(90deg)" }} />
                                </button>
                            ) : (
                                <span style={{ width: "44px", flexShrink: 0 }} />
                            )}
                            <button onClick={() => onSelect(node.slug)}
                                style={{ flex: 1, height: "44px", display: "flex", alignItems: "center", justifyContent: "space-between", paddingRight: "8px", background: "none", border: "none", cursor: "pointer", fontFamily: "inherit" }}>
                                <span style={{ fontSize: depth === 0 ? "15px" : "14px", fontWeight: active ? 700 : depth === 0 ? 500 : 400, color: active ? c.text : depth === 0 ? c.text : c.muted }}>
                                    {node.name}
                                </span>
                                {active && <Check size={16} color={c.text} strokeWidth={2.5} />}
                            </button>
                        </div>
                        {!isColl(node.id) && kids.length > 0 && (
                            <MobileCatTree nodes={kids} activeSlug={activeSlug} onSelect={onSelect} depth={depth + 1} />
                        )}
                    </div>
                );
            })}
        </div>
    );
}

// ─── Filter Sheet ─────────────────────────────────────────────────────────────
function FilterSheet({ open, onClose, catTree, catSlug, onCatSelect, priceRange, onPriceChange, onReset, hasFilters }: {
    open: boolean; onClose: () => void; catTree: RawCategory[]; catSlug: string | null;
    onCatSelect: (s: string) => void; priceRange: [number, number]; onPriceChange: (v: [number, number]) => void;
    onReset: () => void; hasFilters: boolean;
}) {
    const [section, setSection] = useState<"cat" | "price">("cat");
    return (
        <BottomSheet open={open} onClose={onClose} title="Filtres">
            <div style={{ display: "flex", gap: "0", marginTop: "16px", background: c.bg, borderRadius: "12px", padding: "3px" }}>
                {(["cat", "price"] as const).map(s => (
                    <button key={s} onClick={() => setSection(s)}
                        style={{ flex: 1, height: "38px", borderRadius: "9px", border: "none", background: section === s ? c.surface : "transparent", color: section === s ? c.text : c.muted, fontSize: "13px", fontWeight: section === s ? 700 : 500, cursor: "pointer", fontFamily: "inherit", boxShadow: section === s ? "0 1px 4px rgba(0,0,0,.08)" : "none", transition: "all .15s" }}>
                        {s === "cat" ? "Catégories" : "Prix"}
                    </button>
                ))}
            </div>
            {section === "cat" && (
                <div style={{ marginTop: "12px" }}>
                    <button onClick={() => onCatSelect("")}
                        style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", height: "44px", padding: "0 8px 0 4px", background: "none", border: "none", borderBottom: `1px solid ${c.line}`, cursor: "pointer", fontFamily: "inherit" }}>
                        <span style={{ fontSize: "15px", fontWeight: !catSlug ? 700 : 400, color: c.text }}>Tous</span>
                        {!catSlug && <Check size={16} color={c.text} strokeWidth={2.5} />}
                    </button>
                    <div style={{ fontSize: "15px" }}>
                        <MobileCatTree nodes={catTree} activeSlug={catSlug} onSelect={onCatSelect} />
                    </div>
                </div>
            )}
            {section === "price" && (
                <div style={{ marginTop: "18px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                        <span style={{ fontSize: "12px", color: c.muted }}>Min</span>
                        <span style={{ fontSize: "12px", color: c.muted }}>Max</span>
                    </div>
                    <PriceSlider min={0} max={8000} value={priceRange} onChange={onPriceChange} />
                </div>
            )}
            <div style={{ marginTop: "28px", display: "flex", gap: "10px" }}>
                {hasFilters && (
                    <button onClick={() => { onReset(); onClose(); }}
                        style={{ flex: 1, height: "52px", borderRadius: "14px", border: `1.5px solid ${c.line}`, background: c.surface, color: c.text, fontSize: "15px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                        Effacer
                    </button>
                )}
                <button onClick={onClose}
                    style={{ flex: 2, height: "52px", borderRadius: "14px", border: "none", background: c.text, color: c.surface, fontSize: "15px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                    Voir les résultats
                </button>
            </div>
        </BottomSheet>
    );
}

// ─── Breadcrumb ───────────────────────────────────────────────────────────────
function Breadcrumb({ catSlug, catMap }: { catSlug: string | null; catMap: Map<string, { name: string; ancestors: RawCategory[] }>; }) {
    const crumbs: { label: string; slug: string | null }[] = [{ label: "Accueil", slug: null }];
    if (catSlug) {
        const entry = catMap.get(catSlug);
        if (entry) { entry.ancestors.forEach(a => crumbs.push({ label: a.name, slug: a.slug })); crumbs.push({ label: entry.name, slug: catSlug }); }
    }
    return (
        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
            {crumbs.map((crumb, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    {i > 0 && <ChevronRight size={12} color={c.muted} />}
                    {i === crumbs.length - 1
                        ? <span style={{ fontSize: "12px", fontWeight: 600, color: c.text }}>{crumb.label === "Accueil" ? <Home size={13} style={{ marginBottom: "-2px" }} /> : crumb.label}</span>
                        : <Link to={crumb.slug ? `/products?cat=${crumb.slug}` : "/products"} style={{ fontSize: "12px", color: c.muted, textDecoration: "none" }} onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = c.text} onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = c.muted}>{crumb.label === "Accueil" ? <Home size={13} style={{ marginBottom: "-2px" }} /> : crumb.label}</Link>}
                </div>
            ))}
        </div>
    );
}

// ─── PageBtn ──────────────────────────────────────────────────────────────────
function PageBtn({ children, disabled, active = false, onClick }: { children: React.ReactNode; disabled: boolean; active?: boolean; onClick: () => void; }) {
    return (
        <button disabled={disabled} onClick={onClick} style={{ height: "32px", minWidth: "32px", padding: "0 8px", fontSize: "12px", fontWeight: active ? 700 : 400, border: `1px solid ${active ? c.text : c.line}`, borderRadius: "8px", background: active ? c.text : "transparent", color: active ? c.surface : disabled ? c.muted : c.text, cursor: disabled ? "default" : "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center" }}>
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
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate   = useNavigate();
    const isMobile   = useIsMobile();
    const pageTopRef = useRef<HTMLDivElement>(null);

    // ── Zoom (desktop only) ──────────────────────────────────────────────────
    const { zoom, isMobile: zoomIsMobile, innerRef, scaledHeight } = useZoom();

    const { wishedIds, toggle: wishToggle } = useWishlist();
    const { addItem } = useCart();

    const catSlug  = searchParams.get("cat")  ?? null;
    const search   = searchParams.get("q")    ?? "";
    const minPrice = parseInt(searchParams.get("min") ?? "0",    10);
    const maxPrice = parseInt(searchParams.get("max") ?? "8000", 10);
    const sort     = searchParams.get("sort") ?? "newest";
    const page     = parseInt(searchParams.get("page") ?? "1",   10);

    const [products,     setProducts]    = useState<Product[]>([]);
    const [pagination,   setPagination]  = useState<Pagination | null>(null);
    const [loading,      setLoading]     = useState(true);
    const [catTree,      setCatTree]     = useState<RawCategory[]>([]);
    const [catMap,       setCatMap]      = useState<Map<string, { name: string; ancestors: RawCategory[] }>>(new Map());
    const [priceRange,   setPriceRange]  = useState<[number, number]>([minPrice, maxPrice === 0 ? 8000 : maxPrice]);
    const [searchInput,  setSearchInput] = useState(search);
    const [viewMode,     setViewMode]    = useState<"grid" | "list">("grid");
    const [sortOpen,     setSortOpen]    = useState(false);
    const [filterOpen,   setFilterOpen]  = useState(false);
    const [mobileSearch, setMobileSearch] = useState(false);

    const priceDebounce  = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
    const sortRef        = useRef<HTMLDivElement>(null);

    useEffect(() => {
        api.get<{ success: boolean; data: RawCategory[] }>("/api/categories/tree")
            .then(res => { const tree = res.data ?? []; setCatTree(tree); setCatMap(buildCatMap(tree)); })
            .catch(() => {});
    }, []);

    useEffect(() => {
        function h(e: MouseEvent) { if (sortRef.current && !sortRef.current.contains(e.target as Node)) setSortOpen(false); }
        document.addEventListener("mousedown", h);
        return () => document.removeEventListener("mousedown", h);
    }, []);

    useEffect(() => {
        const lo = parseInt(searchParams.get("min") ?? "0",    10);
        const hi = parseInt(searchParams.get("max") ?? "8000", 10);
        setPriceRange([lo || 0, hi || 8000]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams.get("min"), searchParams.get("max")]);

    function updateParams(updates: Record<string, string | null>) {
        const next = new URLSearchParams(searchParams);
        for (const [k, v] of Object.entries(updates)) {
            if (v === null || v === "") next.delete(k); else next.set(k, v);
        }
        next.delete("page");
        setSearchParams(next);
    }

    const handleAddToCart = (product: Product) => {
        const img = withBase(product.images[0]) || "";
        addItem({
            productId: product.id,
            title: product.title,
            price: product.price || 0,
            quantity: 1,
            image: img,
            slug: product.slug,
        } as CartItem);
    };

    const load = useCallback(async () => {
        setLoading(true);
        pageTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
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
            if (sort === "price_asc")  prods = [...prods].sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
            if (sort === "price_desc") prods = [...prods].sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
            if (sort === "name_asc")   prods = [...prods].sort((a, b) => a.title.localeCompare(b.title, "fr"));
            setProducts(prods);
            setPagination(res.pagination ?? null);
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
    function handleReset() { navigate("/products"); setSearchInput(""); setPriceRange([0, 8000]); }

    const totalPages  = pagination?.totalPages ?? 1;
    const total       = pagination?.total ?? 0;
    const hasFilters  = !!(catSlug || search || minPrice > 0 || maxPrice < 8000);
    const sortLabel   = SORT_OPTIONS.find(o => o.value === sort)?.label ?? "Trier";
    const activeCount = [catSlug, search, (minPrice > 0 || maxPrice < 8000) ? "price" : null].filter(Boolean).length;

    // ══════════════════════════════════════════════════════════════════════════
    //  MOBILE  (untouched — native layout, no zoom)
    // ══════════════════════════════════════════════════════════════════════════
    if (isMobile) return (
        <>
            <SortSheet open={sortOpen} onClose={() => setSortOpen(false)} sort={sort} onSort={v => updateParams({ sort: v === "newest" ? null : v })} />
            <FilterSheet open={filterOpen} onClose={() => setFilterOpen(false)} catTree={catTree} catSlug={catSlug} onCatSelect={handleCatSelect} priceRange={priceRange} onPriceChange={handlePriceChange} onReset={handleReset} hasFilters={hasFilters} />

            <div ref={pageTopRef} style={{ fontFamily: "inherit", background: c.bg, minHeight: "100dvh", paddingBottom: "80px" }}>
                {/* Sticky header */}
                <div style={{ position: "sticky", top: 0, zIndex: 200, background: c.surface }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "14px 16px 10px", borderBottom: `1px solid ${c.line}` }}>
                        <button onClick={() => navigate(-1)} style={{ width: "40px", height: "40px", borderRadius: "50%", border: "none", background: c.bg, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}>
                            <ChevronLeft size={20} color={c.text} />
                        </button>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            {mobileSearch ? (
                                <div style={{ position: "relative" }}>
                                    <Search size={15} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: c.muted, pointerEvents: "none" }} />
                                    <input autoFocus value={searchInput} onChange={e => handleSearchInput(e.target.value)} placeholder="Rechercher…"
                                        style={{ width: "100%", height: "40px", paddingLeft: "36px", paddingRight: searchInput ? "36px" : "12px", fontSize: "14px", color: c.text, background: c.bg, border: `1.5px solid ${c.text}`, borderRadius: "12px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} />
                                    {searchInput && (
                                        <button onClick={() => { setSearchInput(""); updateParams({ q: null }); }} style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", display: "flex", color: c.muted }}>
                                            <X size={15} />
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <h1 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: c.text, letterSpacing: "-0.02em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                    {catSlug && catMap.get(catSlug) ? catMap.get(catSlug)!.name : "Catalogue"}
                                </h1>
                            )}
                        </div>
                        <button onClick={() => setMobileSearch(v => !v)} style={{ width: "40px", height: "40px", borderRadius: "50%", border: "none", background: mobileSearch ? c.text : c.bg, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}>
                            {mobileSearch ? <X size={18} color={c.surface} /> : <Search size={18} color={c.text} />}
                        </button>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 16px", overflowX: "auto", scrollbarWidth: "none", borderBottom: `1px solid ${c.line}` }}>
                        <button onClick={() => setFilterOpen(true)}
                            style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: "6px", height: "36px", padding: "0 14px", borderRadius: "10px", border: `1.5px solid ${activeCount > 0 ? c.text : c.line}`, background: activeCount > 0 ? c.text : c.surface, color: activeCount > 0 ? c.surface : c.text, fontSize: "13px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                            <SlidersHorizontal size={13} />
                            Filtres
                            {activeCount > 0 && <span style={{ width: "20px", height: "20px", borderRadius: "50%", background: c.surface, color: c.text, fontSize: "11px", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>{activeCount}</span>}
                        </button>
                        <button onClick={() => setSortOpen(true)}
                            style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: "6px", height: "36px", padding: "0 14px", borderRadius: "10px", border: `1.5px solid ${sort !== "newest" ? c.text : c.line}`, background: sort !== "newest" ? c.text : c.surface, color: sort !== "newest" ? c.surface : c.text, fontSize: "13px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                            <ArrowUpDown size={13} />
                            {sortLabel}
                        </button>
                        {catSlug && catMap.get(catSlug) && (
                            <div style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", gap: "4px", height: "30px", padding: "0 10px", borderRadius: "15px", background: c.bg2, color: c.text, fontSize: "12px", fontWeight: 600 }}>
                                {catMap.get(catSlug)!.name}
                                <button onClick={() => updateParams({ cat: null })} style={{ background: "none", border: "none", cursor: "pointer", color: c.muted, display: "flex", alignItems: "center", padding: "0 0 0 3px" }}><X size={11} /></button>
                            </div>
                        )}
                        {search && (
                            <div style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", gap: "4px", height: "30px", padding: "0 10px", borderRadius: "15px", background: c.bg2, color: c.text, fontSize: "12px", fontWeight: 600 }}>
                                "{search}"
                                <button onClick={() => { setSearchInput(""); updateParams({ q: null }); }} style={{ background: "none", border: "none", cursor: "pointer", color: c.muted, display: "flex", alignItems: "center", padding: "0 0 0 3px" }}><X size={11} /></button>
                            </div>
                        )}
                        {(minPrice > 0 || maxPrice < 8000) && (
                            <div style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", gap: "4px", height: "30px", padding: "0 10px", borderRadius: "15px", background: c.bg2, color: c.text, fontSize: "12px", fontWeight: 600 }}>
                                {minPrice}€ – {maxPrice}€
                                <button onClick={() => { setPriceRange([0, 8000]); updateParams({ min: null, max: null }); }} style={{ background: "none", border: "none", cursor: "pointer", color: c.muted, display: "flex", alignItems: "center", padding: "0 0 0 3px" }}><X size={11} /></button>
                            </div>
                        )}
                    </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 16px" }}>
                    <span style={{ fontSize: "12px", color: c.muted }}>{loading ? "Chargement…" : `${total} produit${total !== 1 ? "s" : ""}`}</span>
                    <div style={{ display: "flex", padding: "2px", background: c.surface, border: `1px solid ${c.line}`, borderRadius: "8px" }}>
                        {(["grid", "list"] as const).map(v => (
                            <button key={v} onClick={() => setViewMode(v)} style={{ width: "30px", height: "30px", borderRadius: "6px", border: "none", cursor: "pointer", background: viewMode === v ? c.text : "transparent", color: viewMode === v ? c.surface : c.muted, display: "flex", alignItems: "center", justifyContent: "center", transition: "all .15s" }}>
                                {v === "grid" ? <LayoutGrid size={14} /> : <List size={14} />}
                            </button>
                        ))}
                    </div>
                </div>

                {loading ? (
                    <div style={{ padding: "0 16px" }}>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                            {Array.from({ length: 6 }).map((_, i) => (
                                <div key={i} style={{ borderRadius: "8px", overflow: "hidden", background: c.surface }}>
                                    <div style={{ paddingBottom: "133%", background: `linear-gradient(90deg, ${c.bg} 0%, ${c.bg2} 50%, ${c.bg} 100%)`, backgroundSize: "200% 100%", animation: "shimmer 1.4s infinite" }} />
                                    <div style={{ padding: "8px" }}>
                                        <div style={{ height: "12px", borderRadius: "4px", background: c.bg2, marginBottom: "6px" }} />
                                        <div style={{ height: "12px", borderRadius: "4px", background: c.bg2, width: "60%" }} />
                                    </div>
                                </div>
                            ))}
                        </div>
                        <style>{`@keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }`}</style>
                    </div>
                ) : products.length === 0 ? (
                    <div style={{ padding: "80px 24px", textAlign: "center" }}>
                        <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: c.bg2, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                            <Package size={28} color={c.muted} />
                        </div>
                        <p style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: 700, color: c.text }}>Aucun produit trouvé</p>
                        <p style={{ margin: "0 0 20px", fontSize: "13px", color: c.muted }}>Essayez d'ajuster vos filtres</p>
                        {hasFilters && (
                            <button onClick={handleReset} style={{ padding: "12px 28px", borderRadius: "12px", border: "none", background: c.text, color: c.surface, fontSize: "14px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                                Effacer les filtres
                            </button>
                        )}
                    </div>
                ) : viewMode === "grid" ? (
                    <div style={{ padding: "0 16px" }}>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                            {products.map(p => <MobileProductCard key={p.id} product={p} wishedIds={wishedIds} onWishToggle={wishToggle} onAddToCart={handleAddToCart} />)}
                        </div>
                    </div>
                ) : (
                    <div style={{ background: c.surface }}>
                        {products.map(p => <MobileProductRow key={p.id} product={p} wishedIds={wishedIds} onWishToggle={wishToggle} onAddToCart={handleAddToCart} />)}
                    </div>
                )}

                {!loading && totalPages > 1 && (
                    <div style={{ padding: "24px 16px 0" }}>
                        {page < totalPages && (
                            <button onClick={() => { const n = new URLSearchParams(searchParams); n.set("page", String(page + 1)); setSearchParams(n); }}
                                style={{ width: "100%", height: "52px", borderRadius: "14px", border: `1.5px solid ${c.line}`, background: c.surface, color: c.text, fontSize: "15px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                                Voir plus
                                <span style={{ fontSize: "12px", color: c.muted, fontWeight: 400 }}>({page * PAGE_SIZE} / {total})</span>
                            </button>
                        )}
                        <div style={{ textAlign: "center", marginTop: "12px", fontSize: "12px", color: c.muted }}>
                            Page {page} / {totalPages}
                        </div>
                    </div>
                )}
            </div>
        </>
    );

    // ══════════════════════════════════════════════════════════════════════════
    //  DESKTOP  —  zoom wrapper + 72.91 % centered content
    // ══════════════════════════════════════════════════════════════════════════
    return (
        <div
            ref={pageTopRef}
            style={{
                height: scaledHeight,
                overflowY: "hidden",
                overflowX: "hidden",
                maxWidth: "100vw",
                fontFamily: "inherit",
            }}
        >
            <div
                ref={innerRef}
                style={{
                    width: zoomIsMobile ? "100%" : `${BASE_WIDTH}px`,
                    zoom: zoomIsMobile ? 1 : zoom,
                    transformOrigin: "top left",
                }}
            >
                <div style={{ width: "72.91%", margin: "0 auto", padding: "28px 0" }}>

                    {/* ── Breadcrumb row ── */}
                    <div style={{ padding: "10px 0 20px", borderBottom: `1px solid ${c.line}`, marginBottom: "24px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
                        <Breadcrumb catSlug={catSlug} catMap={catMap} />
                        {hasFilters && (
                            <button onClick={handleReset} style={{ display: "flex", alignItems: "center", gap: "5px", height: "28px", padding: "0 10px", borderRadius: "7px", border: `1px solid ${c.line}`, background: "transparent", color: c.muted, fontSize: "11px", cursor: "pointer", fontFamily: "inherit", transition: "color .1s" }}
                                onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = c.text}
                                onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = c.muted}>
                                <X size={11} /> Effacer les filtres
                            </button>
                        )}
                    </div>

                    {/* ── Sidebar + Products ── */}
                    <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: "32px", alignItems: "start" }}>

                        {/* Sidebar */}
                        <div style={{ position: "sticky", top: "80px" }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 0 14px" }}>
                                <span style={{ fontSize: "11px", fontWeight: 700, color: c.muted, letterSpacing: "0.1em", textTransform: "uppercase", display: "flex", alignItems: "center", gap: "6px" }}><SlidersHorizontal size={12} /> Filtres</span>
                                {hasFilters && <button onClick={handleReset} style={{ fontSize: "10px", color: c.muted, background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: "3px", padding: 0 }}><X size={10} /> Tout effacer</button>}
                            </div>
                            <div style={{ position: "relative", marginBottom: "18px" }}>
                                <Search size={12} style={{ position: "absolute", left: "9px", top: "50%", transform: "translateY(-50%)", color: c.muted, pointerEvents: "none" }} />
                                <input value={searchInput} onChange={e => handleSearchInput(e.target.value)} placeholder="Rechercher…"
                                    style={{ width: "100%", height: "34px", paddingLeft: "28px", paddingRight: "10px", fontSize: "12px", color: c.text, background: c.bg, border: `1px solid ${c.line}`, borderRadius: "8px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }}
                                    onFocus={e => (e.target.style.borderColor = c.muted)} onBlur={e => (e.target.style.borderColor = c.line)} />
                            </div>
                            <div style={{ marginBottom: "20px" }}>
                                <div style={{ fontSize: "11px", fontWeight: 700, color: c.muted, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "8px" }}>Catégories</div>
                                {catTree.length === 0 ? <p style={{ fontSize: "12px", color: c.muted, margin: 0 }}>Chargement…</p> : <CatTree nodes={catTree} activeSlugs={catSlug ? [catSlug] : []} onSelect={handleCatSelect} />}
                            </div>
                            <div style={{ height: "1px", background: c.line, margin: "0 0 18px" }} />
                            <div>
                                <div style={{ fontSize: "11px", fontWeight: 700, color: c.muted, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "4px" }}>Prix</div>
                                <PriceSlider min={0} max={8000} value={priceRange} onChange={handlePriceChange} />
                            </div>
                        </div>

                        {/* Products */}
                        <div style={{ minWidth: 0 }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px", gap: "12px", flexWrap: "wrap" }}>
                                <span style={{ fontSize: "13px", color: c.muted }}>
                                    {loading ? "Chargement…" : `${total} produit${total !== 1 ? "s" : ""}`}
                                    {catSlug && catMap.get(catSlug) && (
                                        <span style={{ marginLeft: "6px", fontSize: "11px", fontWeight: 600, padding: "2px 8px", borderRadius: "5px", background: c.bg2, color: c.text, border: `1px solid ${c.line}` }}>
                                            {catMap.get(catSlug)!.name}
                                            <button onClick={() => updateParams({ cat: null })} style={{ background: "none", border: "none", cursor: "pointer", color: c.muted, marginLeft: "4px", padding: 0, display: "inline-flex" }}><X size={9} /></button>
                                        </span>
                                    )}
                                </span>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                    <div ref={sortRef} style={{ position: "relative" }}>
                                        <button onClick={() => setSortOpen(v => !v)} style={{ display: "flex", alignItems: "center", gap: "6px", height: "32px", padding: "0 12px", borderRadius: "8px", border: `1px solid ${c.line}`, background: c.surface, color: c.text, fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}>
                                            {sortLabel} <ChevronDown size={12} style={{ transition: "transform .15s", transform: sortOpen ? "rotate(180deg)" : "rotate(0)" }} />
                                        </button>
                                        {sortOpen && (
                                            <div style={{ position: "absolute", top: "calc(100% + 4px)", right: 0, width: "160px", background: c.surface, border: `1px solid ${c.line}`, borderRadius: "10px", boxShadow: "0 8px 24px rgba(0,0,0,.1)", zIndex: 50, padding: "4px" }}>
                                                {SORT_OPTIONS.map(o => (
                                                    <button key={o.value} onClick={() => { updateParams({ sort: o.value === "newest" ? null : o.value }); setSortOpen(false); }}
                                                        style={{ width: "100%", height: "32px", padding: "0 10px", display: "flex", alignItems: "center", background: sort === o.value ? c.bg2 : "transparent", border: "none", borderRadius: "6px", fontSize: "12px", color: sort === o.value ? c.text : c.muted, cursor: "pointer", fontFamily: "inherit", fontWeight: sort === o.value ? 600 : 400 }}
                                                        onMouseEnter={e => { if (sort !== o.value) (e.currentTarget as HTMLElement).style.background = c.bg; }}
                                                        onMouseLeave={e => { if (sort !== o.value) (e.currentTarget as HTMLElement).style.background = "transparent"; }}>
                                                        {o.label}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <div style={{ display: "flex", gap: "2px", padding: "3px", background: c.bg, border: `1px solid ${c.line}`, borderRadius: "9px" }}>
                                        {(["grid", "list"] as const).map(v => (
                                            <button key={v} onClick={() => setViewMode(v)} style={{ width: "26px", height: "26px", borderRadius: "6px", display: "flex", alignItems: "center", justifyContent: "center", border: "none", cursor: "pointer", background: viewMode === v ? c.surface : "transparent", color: viewMode === v ? c.text : c.muted, boxShadow: viewMode === v ? `0 0 0 1px ${c.line}` : "none", transition: "background .1s" }}>
                                                {v === "grid" ? <LayoutGrid size={13} /> : <List size={13} />}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {loading ? (
                                <div style={{ padding: "80px 0", textAlign: "center", fontSize: "13px", color: c.muted }}>Chargement…</div>
                            ) : products.length === 0 ? (
                                <div style={{ padding: "80px 0", textAlign: "center" }}>
                                    <Package size={36} color={c.muted} style={{ margin: "0 auto 12px" }} />
                                    <p style={{ margin: 0, fontSize: "14px", fontWeight: 500, color: c.text }}>Aucun produit trouvé</p>
                                    <p style={{ margin: "4px 0 0", fontSize: "12px", color: c.muted }}>Essayez d'ajuster vos filtres</p>
                                </div>
                            ) : viewMode === "grid" ? (
                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: "16px" }}>
                                    {products.map(p => <ProductCard key={p.id} product={p} wishedIds={wishedIds} onWishToggle={wishToggle} onAddToCart={handleAddToCart} />)}
                                </div>
                            ) : (
                                <div style={{ background: c.surface, border: `1px solid ${c.line}`, borderRadius: "12px", overflow: "hidden" }}>
                                    {products.map(p => <ProductRow key={p.id} product={p} wishedIds={wishedIds} onWishToggle={wishToggle} onAddToCart={handleAddToCart} />)}
                                </div>
                            )}

                            {!loading && totalPages > 1 && (
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", marginTop: "32px" }}>
                                    <PageBtn disabled={page === 1} onClick={() => { const n = new URLSearchParams(searchParams); n.set("page", String(page - 1)); setSearchParams(n); }}>
                                        <ChevronRight size={13} style={{ transform: "rotate(180deg)" }} />
                                    </PageBtn>
                                    {buildPages(page, totalPages).map((p, i) =>
                                        p === "…" ? <span key={`e${i}`} style={{ padding: "0 4px", fontSize: "12px", color: c.muted }}>…</span>
                                            : <PageBtn key={p} active={p === page} disabled={p === page} onClick={() => { const n = new URLSearchParams(searchParams); n.set("page", String(p)); setSearchParams(n); }}>{p}</PageBtn>
                                    )}
                                    <PageBtn disabled={page === totalPages} onClick={() => { const n = new URLSearchParams(searchParams); n.set("page", String(page + 1)); setSearchParams(n); }}>
                                        <ChevronRight size={13} />
                                    </PageBtn>
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            </div> 
        </div>
    );
}