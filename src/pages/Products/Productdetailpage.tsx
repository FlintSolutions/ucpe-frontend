/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { api } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useCart, type CartItem } from "../../context/CartContext";
import { useTheme } from "../../context/ThemeContext";
import {
    ChevronLeft, ChevronRight, Heart, ShoppingCart,
    Package, Check, Share2, Tag, Layers,
    X, ChevronDown, FileText,
} from "lucide-react";
import { CartToast, useCartToast } from "../../services/useCartToast";

const BASE_WIDTH = 1440;
const MOBILE_BREAKPOINT = 768;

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
        if (isMobile) { setScaledHeight(undefined); return; }
        const el = innerRef.current; if (!el) return;
        const ro = new ResizeObserver(() => setScaledHeight(el.scrollHeight * zoom));
        ro.observe(el);
        return () => ro.disconnect();
    }, [zoom, isMobile]);
    return { zoom, isMobile, innerRef, scaledHeight };
}

function useIsMobile() {
    const [v, setV] = useState(() => window.innerWidth < MOBILE_BREAKPOINT);
    useEffect(() => {
        const fn = () => setV(window.innerWidth < MOBILE_BREAKPOINT);
        window.addEventListener("resize", fn);
        return () => window.removeEventListener("resize", fn);
    }, []);
    return v;
}

function useWishlist(productId: number | null) {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [wished, setWished] = useState(false);
    useEffect(() => {
        if (!user || !productId) { setWished(false); return; }
        api.get<{ success: boolean; data: { products: { id: number }[] } }>("/api/wishlists/me")
            .then(res => setWished((res.data?.products ?? []).map((p: { id: number }) => p.id).includes(productId)))
            .catch(() => {});
    }, [user, productId]);
    function toggle() {
        if (!productId) return;
        if (!user) { navigate(`/login?next=${encodeURIComponent(window.location.pathname)}`); return; }
        const next = !wished; setWished(next);
        if (next) api.post("/api/wishlists/me/add", { productId }).catch(() => setWished(false));
        else api.delete(`/api/wishlists/me/remove/${productId}`).catch(() => setWished(true));
    }
    return { wished, toggle };
}

function useWishlistMulti() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [wishedIds, setWishedIds] = useState<Set<number>>(new Set());
    useEffect(() => {
        if (!user) { setWishedIds(new Set()); return; }
        api.get<{ success: boolean; data: { products: { id: number }[] } }>("/api/wishlists/me")
            .then(res => setWishedIds(new Set((res.data?.products ?? []).map((p: { id: number }) => p.id))))
            .catch(() => {});
    }, [user]);
    function toggle(productId: number) {
        if (!user) { navigate(`/login?next=${encodeURIComponent(window.location.pathname)}`); return; }
        const isWished = wishedIds.has(productId);
        // eslint-disable-next-line @typescript-eslint/no-unused-expressions
        setWishedIds(prev => { const n = new Set(prev); isWished ? n.delete(productId) : n.add(productId); return n; });
        if (isWished) api.delete(`/api/wishlists/me/remove/${productId}`).catch(() => setWishedIds(prev => { const n = new Set(prev); n.add(productId); return n; }));
        else api.post("/api/wishlists/me/add", { productId }).catch(() => setWishedIds(prev => { const n = new Set(prev); n.delete(productId); return n; }));
    }
    return { wishedIds, toggle };
}

interface CategoryNode { id: number; name: string; slug: string; sub: CategoryNode | null; }
interface Product {
    id: number; title: string; slug: string; reference: string | null;
    price: number | null; originalPrice: number | null; discountPercent: number;
    images: string[]; variantImages: string[]; inStock: boolean;
    isForSell: boolean; ficheTechnique: string | null;
    category: CategoryNode | null; description: string | null;
    dimensions: Record<string, unknown> | null;
    isInVariant: boolean; variantId: string | null;
}
interface Variant { id: number; title: string; slug: string; images: string[]; price: number | null; inStock: boolean; }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const API_URL = (import.meta as any).env?.VITE_API_URL ?? "";
function withBase(src?: string): string | undefined {
    if (!src) return undefined;
    if (src.startsWith("http") || src.startsWith("blob:") || src.startsWith("data:")) return src;
    return `${API_URL}${src}`;
}
function fmtPrice(p: number | null) { return p == null || isNaN(p) ? "—" : `${p.toFixed(2)} € HT`; }
function PriceFull({ p }: { p: number | null }) {
    const { t } = useTheme();
    if (p == null || isNaN(p)) return <span>—</span>;
    const ttc = p * 1.2;
    return (
        <span>
            {p.toFixed(2)} € HT
            <span style={{ fontSize: "20px", color: t.muted, marginLeft: "6px", fontWeight: 400 }}>
                soit {ttc.toFixed(2)} € TTC
            </span>
        </span>
    );
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalise(raw: any): Product {
    return {
        ...raw,
        price:           raw.price != null ? parseFloat(String(raw.price)) : null,
        originalPrice:   raw.originalPrice != null ? parseFloat(String(raw.originalPrice)) : null,
        discountPercent: parseInt(String(raw.discountPercent ?? 0), 10),
        images:          Array.isArray(raw.images) ? raw.images : typeof raw.images === "string" ? (() => { try { return JSON.parse(raw.images); } catch { return []; } })() : [],
        variantImages:   Array.isArray(raw.variantImages) ? raw.variantImages : [],
        inStock:         Boolean(Number(raw.inStock)),
        isForSell:       raw.isForSell !== undefined ? Boolean(Number(raw.isForSell)) : false,
        ficheTechnique:  raw.ficheTechnique ?? null,
    };
}

// ─── Breadcrumb ───────────────────────────────────────────────────────────────
function Breadcrumb({ product }: { product: Product }) {
    const { t } = useTheme();
    const crumbs: { label: string; href?: string }[] = [{ label: "Catalogue", href: "/products" }];
    let cat = product.category;
    const catPath: { label: string; href: string }[] = [];
    while (cat) { catPath.push({ label: cat.name, href: `/products?cat=${cat.slug}` }); cat = cat.sub; }
    crumbs.push(...catPath);
    crumbs.push({ label: product.title });
    return (
        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", marginBottom: "20px" }}>
            {crumbs.map((crumb, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    {i > 0 && <ChevronRight size={11} color={t.muted} />}
                    {crumb.href
                        ? <Link to={crumb.href} style={{ fontSize: "12px", color: t.muted, textDecoration: "none" }} onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = t.text} onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = t.muted}>{crumb.label}</Link>
                        : <span style={{ fontSize: "12px", fontWeight: 600, color: t.text, maxWidth: "200px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{crumb.label}</span>}
                </div>
            ))}
        </div>
    );
}

// ─── Lightbox ─────────────────────────────────────────────────────────────────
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
        <div style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,.92)", display: "flex", alignItems: "center", justifyContent: "center" }} onClick={onClose}>
            <button onClick={e => { e.stopPropagation(); onClose(); }} style={{ position: "absolute", top: "20px", right: "20px", width: "40px", height: "40px", borderRadius: "50%", border: "none", background: "rgba(255,255,255,.15)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><X size={18} /></button>
            {index > 0 && <button onClick={e => { e.stopPropagation(); onChange(index - 1); }} style={{ position: "absolute", left: "20px", width: "44px", height: "44px", borderRadius: "50%", border: "none", background: "rgba(255,255,255,.15)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><ChevronLeft size={20} /></button>}
            <img src={withBase(images[index])} onClick={e => e.stopPropagation()} style={{ maxWidth: "90vw", maxHeight: "88vh", objectFit: "contain", borderRadius: "8px" }} />
            {index < images.length - 1 && <button onClick={e => { e.stopPropagation(); onChange(index + 1); }} style={{ position: "absolute", right: "20px", width: "44px", height: "44px", borderRadius: "50%", border: "none", background: "rgba(255,255,255,.15)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><ChevronRight size={20} /></button>}
            <div style={{ position: "absolute", bottom: "20px", left: "50%", transform: "translateX(-50%)", display: "flex", gap: "6px" }}>
                {images.map((_, i) => <button key={i} onClick={e => { e.stopPropagation(); onChange(i); }} style={{ width: i === index ? "20px" : "6px", height: "6px", borderRadius: "3px", border: "none", background: i === index ? "#fff" : "rgba(255,255,255,.4)", cursor: "pointer", transition: "all .2s", padding: 0 }} />)}
            </div>
        </div>
    );
}

// ─── Desktop Gallery ──────────────────────────────────────────────────────────
function DesktopGallery({ images }: { images: string[] }) {
    const { t } = useTheme();
    const [active, setActive]     = useState(0);
    const [lightbox, setLightbox] = useState<number | null>(null);
    return (
        <>
            {lightbox !== null && <Lightbox images={images} index={lightbox} onClose={() => setLightbox(null)} onChange={setLightbox} />}
            <div style={{ display: "flex", gap: "12px" }}>
                {images.length > 1 && (
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px", width: "72px", flexShrink: 0 }}>
                        {images.map((img, i) => (
                            <div key={i} onClick={() => setActive(i)} style={{ width: "72px", height: "72px", borderRadius: "8px", overflow: "hidden", cursor: "pointer", border: `2px solid ${i === active ? t.text : t.line}`, flexShrink: 0, transition: "border-color .15s" }}>
                                <img src={withBase(img)} style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
                            </div>
                        ))}
                    </div>
                )}
                <div style={{ flex: 1, position: "relative" }}>
                    <div style={{ paddingBottom: "100%", position: "relative", background: t.bg, borderRadius: "16px", overflow: "hidden"}} >
                        {images[active]
                            ? <img src={withBase(images[active])} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                            : <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><Package size={60} color={t.muted} /></div>}
                    </div>
                    {images.length > 1 && (
                        <>
                            {active > 0 && <button onClick={() => setActive(a => a - 1)} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", width: "36px", height: "36px", borderRadius: "50%", border: "none", background: `${t.surface}e6`, boxShadow: "0 2px 8px rgba(0,0,0,.12)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><ChevronLeft size={16} color={t.text} /></button>}
                            {active < images.length - 1 && <button onClick={() => setActive(a => a + 1)} style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", width: "36px", height: "36px", borderRadius: "50%", border: "none", background: `${t.surface}e6`, boxShadow: "0 2px 8px rgba(0,0,0,.12)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><ChevronRight size={16} color={t.text} /></button>}
                        </>
                    )}
                </div>
            </div>
        </>
    );
}

// ─── Mobile Gallery ───────────────────────────────────────────────────────────
function MobileGallery({ images }: { images: string[] }) {
    const { t } = useTheme();
    const [active, setActive]     = useState(0);
    const [lightbox, setLightbox] = useState<number | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const handleScroll = useCallback(() => {
        const el = scrollRef.current; if (!el) return;
        setActive(Math.round(el.scrollLeft / el.offsetWidth));
    }, []);
    return (
        <>
            {lightbox !== null && <Lightbox images={images} index={lightbox} onClose={() => setLightbox(null)} onChange={setLightbox} />}
            <div style={{ position: "relative" }}>
                <div ref={scrollRef} onScroll={handleScroll} style={{ display: "flex", overflowX: "auto", scrollSnapType: "x mandatory", scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}>
                    {images.length > 0 ? images.map((img, i) => (
                        <div key={i} style={{ flexShrink: 0, width: "100%", paddingBottom: "100%", position: "relative", scrollSnapAlign: "start" }} onClick={() => setLightbox(i)}>
                            <img src={withBase(img)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                        </div>
                    )) : (
                        <div style={{ width: "100%", paddingBottom: "100%", position: "relative", background: t.bg2 }}>
                            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><Package size={60} color={t.muted} /></div>
                        </div>
                    )}
                </div>
                {images.length > 1 && (
                    <div style={{ position: "absolute", bottom: "12px", left: "50%", transform: "translateX(-50%)", display: "flex", gap: "5px" }}>
                        {images.map((_, i) => <div key={i} style={{ width: i === active ? "16px" : "6px", height: "6px", borderRadius: "3px", background: i === active ? t.surface : "rgba(255,255,255,.55)", transition: "all .2s" }} />)}
                    </div>
                )}
                <div style={{ position: "absolute", bottom: "12px", right: "12px", background: "rgba(0,0,0,.35)", borderRadius: "6px", padding: "3px 8px", fontSize: "11px", color: "#fff", fontWeight: 600 }}>
                    {active + 1} / {Math.max(images.length, 1)}
                </div>
            </div>
        </>
    );
}

// ─── Variant Picker ───────────────────────────────────────────────────────────
function VariantPicker({ variants, currentSlug }: { variants: Variant[]; currentSlug: string }) {
    const { t } = useTheme();
    const navigate = useNavigate();
    if (variants.length === 0) return null;
    return (
        <div style={{ marginBottom: "20px" }}>
            <div style={{ fontSize: "11px", fontWeight: 700, color: t.muted, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "10px", display: "flex", alignItems: "center", gap: "6px" }}>
                <Layers size={12} /> Variantes <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>({variants.length})</span>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {variants.map(v => {
                    const isCurrent = v.slug === currentSlug;
                    const img = withBase(v.images?.[0]);
                    return (
                        <button key={v.id} onClick={() => navigate(`/produit/${v.slug}`)}
                            style={{ display: "flex", alignItems: "center", gap: "8px", padding: "6px 10px 6px 6px", borderRadius: "10px", border: `2px solid ${isCurrent ? t.text : t.line}`, background: isCurrent ? t.bg2 : t.surface, cursor: "pointer", fontFamily: "inherit", transition: "all .15s" }}
                            onMouseEnter={e => { if (!isCurrent) (e.currentTarget as HTMLElement).style.borderColor = t.muted; }}
                            onMouseLeave={e => { if (!isCurrent) (e.currentTarget as HTMLElement).style.borderColor = t.line; }}>
                            <div style={{ width: "32px", height: "32px", borderRadius: "6px", overflow: "hidden", background: t.bg2, flexShrink: 0 }}>
                                {img ? <img src={img} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <div style={{ width: "100%", height: "100%", background: t.bg2 }} />}
                            </div>
                            {isCurrent && <Check size={13} color={t.text} strokeWidth={2.5} style={{ flexShrink: 0 }} />}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

// ─── Description accordion ────────────────────────────────────────────────────
function DescriptionSection({ description }: { description: string | null }) {
    const { t } = useTheme();
    const [open, setOpen] = useState(false);
    if (!description) return null;
    return (
        <div style={{ border: `1px solid ${t.line}`, borderRadius: "12px", overflow: "hidden", marginBottom: "12px" }}>
            <button onClick={() => setOpen(v => !v)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", background: "none", border: "none", cursor: "pointer", fontFamily: "inherit" }}>
                <span style={{ fontSize: "13px", fontWeight: 700, color: t.text }}>Description</span>
                <ChevronDown size={16} color={t.muted} style={{ transition: "transform .2s", transform: open ? "rotate(180deg)" : "rotate(0)" }} />
            </button>
            {open && (
                <div style={{ padding: "14px 16px 16px", fontSize: "13px", color: t.muted, lineHeight: 1.7, borderTop: `1px solid ${t.line}` }}>
                    {description.split("\n").map((line, i) => <p key={i} style={{ margin: "0 0 8px 0" }}>{line}</p>)}
                </div>
            )}
        </div>
    );
}

// ─── Dimensions accordion ─────────────────────────────────────────────────────
function DimensionsSection({ dimensions }: { dimensions: Record<string, unknown> | null }) {
    const { t } = useTheme();
    const [open, setOpen] = useState(false);
    if (!dimensions || Object.keys(dimensions).length === 0) return null;
    const entries = Object.entries(dimensions);
    return (
        <div style={{ border: `1px solid ${t.line}`, borderRadius: "12px", overflow: "hidden", marginBottom: "12px" }}>
            <button onClick={() => setOpen(v => !v)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", background: "none", border: "none", cursor: "pointer", fontFamily: "inherit" }}>
                <span style={{ fontSize: "13px", fontWeight: 700, color: t.text }}>Dimensions & Caractéristiques</span>
                <ChevronDown size={16} color={t.muted} style={{ transition: "transform .2s", transform: open ? "rotate(180deg)" : "rotate(0)" }} />
            </button>
            {open && (
                <div style={{ borderTop: `1px solid ${t.line}` }}>
                    {entries.map(([key, val], i) => (
                        <div key={key} style={{ display: "flex", justifyContent: "space-between", padding: "10px 16px", background: i % 2 === 0 ? t.bg : t.surface, fontSize: "12px" }}>
                            <span style={{ color: t.muted, textTransform: "capitalize" }}>{key.replace(/_/g, " ")}</span>
                            <span style={{ fontWeight: 600, color: t.text }}>{String(val)}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ─── Fiche Technique link ─────────────────────────────────────────────────────
function FicheTechniqueLink({ url }: { url: string | null }) {
    const { t } = useTheme();
    if (!url) return null;
    return (
        <a href={url} target="_blank" rel="noopener noreferrer"
            style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "12px 16px",  color: t.text, fontSize: "13px", fontWeight: 500, textDecoration: "none", marginBottom: "12px", transition: "border-color 0.15s, background 0.15s" }}>
            <FileText size={16} color="#ef4444" />
            <span>Voir la fiche technique</span>
            <ChevronRight size={13} color={t.muted} style={{ marginLeft: "auto" }} />
        </a>
    );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
function Skeleton({ w = "100%", h = "16px", radius = "6px" }: { w?: string; h?: string; radius?: string }) {
    const { t } = useTheme();
    return <div style={{ width: w, height: h, borderRadius: radius, background: `linear-gradient(90deg, ${t.bg} 0%, ${t.bg2} 50%, ${t.bg} 100%)`, backgroundSize: "200% 100%", animation: "shimmer 1.4s infinite" }} />;
}

// ─── Desktop Related Product Card ─────────────────────────────────────────────
function ProductCard({ product, wishedIds, onWishToggle }: { product: Product; wishedIds: Set<number>; onWishToggle: (id: number) => void; }) {
    const { t } = useTheme();
    const img     = withBase(product.images[0]);
    const hearted = wishedIds.has(product.id);
    const [inCart, setInCart] = useState(false);
    return (
        <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: "12px", overflow: "hidden", display: "flex", flexDirection: "column", position: "relative", transition: "box-shadow .15s, transform .15s" }}
            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = "0 4px 20px rgba(0,0,0,.12)"; el.style.transform = "translateY(-2px)"; }}
            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = "none"; el.style.transform = "none"; }}>
            <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none", display: "block" }}>
                <div style={{ height: "180px", background: t.bg, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden" }}>
                    {img ? <img src={img} style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform .3s" }} onMouseEnter={e => (e.currentTarget as HTMLElement).style.transform = "scale(1.04)"} onMouseLeave={e => (e.currentTarget as HTMLElement).style.transform = "scale(1)"} /> : <Package size={40} color={t.muted} />}
                    {product.discountPercent > 0 && <span style={{ position: "absolute", top: "8px", left: "8px", fontSize: "10px", fontWeight: 700, padding: "2px 7px", borderRadius: "5px", background: "#e53535", color: "#fff" }}>-{product.discountPercent}%</span>}
                    {!product.inStock && <div style={{ position: "absolute", inset: 0, background: `${t.bg2}99`, display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ fontSize: "11px", fontWeight: 600, color: t.muted, padding: "3px 10px", borderRadius: "5px", background: `${t.surface}cc` }}>Épuisé</span></div>}
                </div>
            </Link>
            <button onClick={e => { e.preventDefault(); onWishToggle(product.id); }} style={{ position: "absolute", top: "8px", right: "8px", width: "30px", height: "30px", borderRadius: "50%", background: `${t.surface}cc`, backdropFilter: "blur(4px)", border: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: hearted ? "#ef4444" : t.muted, transition: "color .15s" }}>
                <Heart size={13} fill={hearted ? "currentColor" : "none"} />
            </button>
            <div style={{ padding: "12px 12px 10px", flex: 1, display: "flex", flexDirection: "column", gap: "3px" }}>
                <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none" }}>
                    <div style={{ fontSize: "13px", fontWeight: 600, color: t.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{product.title}</div>
                </Link>
                {product.reference && <div style={{ fontSize: "10px", color: t.muted }}>Réf. {product.reference}</div>}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "auto", paddingTop: "8px" }}>
                    <div>
                        {product.discountPercent > 0 && product.originalPrice != null
                            ? <div style={{ display: "flex", alignItems: "baseline", gap: "5px" }}><span style={{ fontSize: "14px", fontWeight: 700, color: t.text }}>{fmtPrice(product.price)}</span><span style={{ fontSize: "11px", color: t.muted, textDecoration: "line-through" }}>{fmtPrice(product.originalPrice)}</span></div>
                            : <span style={{ fontSize: "14px", fontWeight: 700, color: t.text }}>{fmtPrice(product.price)}</span>}
                    </div>
                    <button onClick={e => { e.preventDefault(); setInCart(v => !v); }} style={{ width: "32px", height: "32px", borderRadius: "8px", border: `1px solid ${inCart ? t.text : t.line}`, background: inCart ? t.text : "transparent", color: inCart ? t.surface : t.muted, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all .15s", flexShrink: 0 }}>
                        <ShoppingCart size={14} />
                    </button>
                </div>
            </div>
        </div>
    );
}

// ─── Mobile Related Product Card ──────────────────────────────────────────────
function MobileProductCard({ product, wishedIds, onWishToggle }: { product: Product; wishedIds: Set<number>; onWishToggle: (id: number) => void; }) {
    const { t } = useTheme();
    const img     = withBase(product.images[0]);
    const hearted = wishedIds.has(product.id);
    return (
        <div style={{ position: "relative", background: t.surface, borderRadius: "12px", overflow: "hidden", border: `1px solid ${t.line}` }}>
            <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none", display: "block" }}>
                <div style={{ paddingBottom: "120%", position: "relative", background: t.bg2, overflow: "hidden" }}>
                    {img ? <img src={img} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /> : <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><Package size={32} color={t.muted} /></div>}
                    {!product.inStock && <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "6px 8px", background: "rgba(0,0,0,0.55)", textAlign: "center" }}><span style={{ fontSize: "10px", fontWeight: 700, color: "#fff", textTransform: "uppercase" }}>Épuisé</span></div>}
                    {product.discountPercent > 0 && <div style={{ position: "absolute", top: "8px", left: "8px", background: "#e53535", color: "#fff", fontSize: "10px", fontWeight: 800, padding: "3px 7px", borderRadius: "4px" }}>-{product.discountPercent}%</div>}
                </div>
            </Link>
            <button onClick={e => { e.preventDefault(); onWishToggle(product.id); }} style={{ position: "absolute", top: "8px", right: "8px", width: "32px", height: "32px", borderRadius: "50%", background: `${t.surface}ee`, border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: hearted ? "#ef4444" : t.muted }}>
                <Heart size={14} fill={hearted ? "currentColor" : "none"} strokeWidth={1.8} />
            </button>
            <div style={{ padding: "10px 10px 12px" }}>
                <Link to={`/produit/${product.slug}`} style={{ textDecoration: "none" }}>
                    <div style={{ fontSize: "12px", fontWeight: 500, color: t.text, lineHeight: 1.35, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as React.CSSProperties["WebkitBoxOrient"] }}>{product.title}</div>
                </Link>
                <div style={{ marginTop: "6px" }}>
                    {product.discountPercent > 0 && product.originalPrice != null
                        ? <><span style={{ fontSize: "13px", fontWeight: 700, color: t.text }}>{fmtPrice(product.price)}</span><span style={{ fontSize: "10px", color: t.muted, textDecoration: "line-through", marginLeft: "4px" }}>{fmtPrice(product.originalPrice)}</span></>
                        : <span style={{ fontSize: "13px", fontWeight: 700, color: t.text }}>{fmtPrice(product.price)}</span>}
                </div>
            </div>
        </div>
    );
}

// ─── Related Products ─────────────────────────────────────────────────────────
function RelatedProducts({ categorySlug, currentProductId, isMobile }: { categorySlug: string | null; currentProductId: number; isMobile: boolean; }) {
    const { t } = useTheme();
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading]   = useState(false);
    const { wishedIds, toggle: wishToggle } = useWishlistMulti();
    useEffect(() => {
        if (!categorySlug) return;
        setLoading(true);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        api.get<{ success: boolean; data: any[] }>(`/api/products?filters[category][slug][$eq]=${categorySlug}&pagination[pageSize]=6`)
            .then(res => setProducts((res.data ?? []).map(normalise).filter((p: Product) => p.id !== currentProductId).slice(0, isMobile ? 4 : 5)))
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [categorySlug, currentProductId, isMobile]);
    if (!categorySlug || (!loading && products.length === 0)) return null;
    return (
        <div style={{ marginTop: "48px", paddingTop: "32px", borderTop: `1px solid ${t.line}` }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px", gap: "12px" }}>
                <span style={{ fontSize: "15px", fontWeight: 700, color: t.text, letterSpacing: "-0.01em" }}>Produits similaires</span>
                <Link to={`/products?cat=${categorySlug}`}
                    style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "12px", fontWeight: 600, color: t.muted, textDecoration: "none", border: `1px solid ${t.line}`, padding: "6px 12px", borderRadius: "8px", background: t.surface, transition: "color .15s, border-color .15s", whiteSpace: "nowrap", flexShrink: 0 }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = t.text; (e.currentTarget as HTMLElement).style.borderColor = t.text; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = t.muted; (e.currentTarget as HTMLElement).style.borderColor = t.line; }}>
                    Voir plus <ChevronRight size={12} />
                </Link>
            </div>
            {loading ? (
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(5, 1fr)", gap: isMobile ? "10px" : "14px" }}>
                    {Array.from({ length: isMobile ? 4 : 5 }).map((_, i) => (
                        <div key={i} style={{ borderRadius: "12px", overflow: "hidden", background: t.surface, border: `1px solid ${t.line}` }}>
                            <div style={{ paddingBottom: "100%", background: `linear-gradient(90deg, ${t.bg} 0%, ${t.bg2} 50%, ${t.bg} 100%)`, backgroundSize: "200% 100%", animation: "shimmer 1.4s infinite" }} />
                            <div style={{ padding: "10px" }}><div style={{ height: "12px", borderRadius: "4px", background: t.bg2, marginBottom: "6px" }} /><div style={{ height: "12px", borderRadius: "4px", background: t.bg2, width: "60%" }} /></div>
                        </div>
                    ))}
                </div>
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(5, 1fr)", gap: isMobile ? "10px" : "14px" }}>
                    {products.map(p => isMobile
                        ? <MobileProductCard key={p.id} product={p} wishedIds={wishedIds} onWishToggle={wishToggle} />
                        : <ProductCard key={p.id} product={p} wishedIds={wishedIds} onWishToggle={wishToggle} />)}
                </div>
            )}
        </div>
    );
}

// ═════════════════════════════════════════════════════════════════════════════
// MAIN PAGE
// ═════════════════════════════════════════════════════════════════════════════
export default function ProductDetailPage() {
    const { t } = useTheme();
    const { toast: cartToast, showCartToast, clearToast } = useCartToast();
    const { slug } = useParams<{ slug: string }>();
    const navigate  = useNavigate();
    const isMobile  = useIsMobile();
    const { addItem } = useCart();
    const { zoom, isMobile: zoomIsMobile, innerRef, scaledHeight } = useZoom();

    const [product,  setProduct]  = useState<Product | null>(null);
    const [variants, setVariants] = useState<Variant[]>([]);
    const [loading,  setLoading]  = useState(true);
    const [inCart,   setInCart]   = useState(false);
    const [copied,   setCopied]   = useState(false);

    const { wished, toggle: wishToggle } = useWishlist(product?.id ?? null);

    function deepestCat(cat: CategoryNode | null): CategoryNode | null { while (cat?.sub) cat = cat.sub; return cat; }

    useEffect(() => {
        if (!slug) return;
        setLoading(true); setProduct(null); setVariants([]); setInCart(false);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        api.get<{ success: boolean; data: any }>(`/api/products/${slug}`)
            .then(res => {
                const p = normalise(res.data); setProduct(p);
                if (p.isInVariant) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    api.get<{ success: boolean; data: any[] }>(`/api/products/${slug}/variants`)
                        .then(vres => setVariants((vres.data ?? []).map(normalise)))
                        .catch(() => {});
                }
            })
            .catch(() => navigate("/products"))
            .finally(() => setLoading(false));
    }, [slug, navigate]);

    function handleShare() { navigator.clipboard.writeText(window.location.href).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }); }
    function handleAddToCart() {
        if (!product) return;
        addItem({ productId: product.id, title: product.title, price: product.price || 0, quantity: 1, image: withBase(product.images[0]) || "", slug: product.slug } as CartItem);
        setInCart(true); showCartToast(product.title);
    }

    // ── MOBILE ────────────────────────────────────────────────────────────────
    if (isMobile) return (
        <div style={{ fontFamily: "inherit", background: t.bg, minHeight: "100%" }}>
            <style>{`@keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }`}</style>
            <div style={{ background: t.surface, borderBottom: `1px solid ${t.line}`, padding: "12px 16px", display: "flex", alignItems: "center", gap: "8px" }}>
                <button onClick={() => navigate(-1)} style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "none", border: "none", cursor: "pointer", fontSize: "13px", color: t.muted, fontFamily: "inherit", padding: 0 }}>
                    <ChevronLeft size={14} /> Retour
                </button>
                <div style={{ flex: 1 }} />
                <button onClick={handleShare} style={{ width: "34px", height: "34px", borderRadius: "50%", border: "none", background: copied ? t.text : t.bg, color: copied ? t.surface : t.muted, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all .2s" }}>
                    {copied ? <Check size={14} /> : <Share2 size={14} />}
                </button>
            </div>

            {loading ? (
                <div>
                    <div style={{ paddingBottom: "100%", background: t.bg2 }} />
                    <div style={{ padding: "16px" }}>
                        <Skeleton h="22px" w="70%" /><div style={{ marginTop: "8px" }}><Skeleton h="14px" w="40%" /></div><div style={{ marginTop: "16px" }}><Skeleton h="32px" w="50%" /></div>
                    </div>
                </div>
            ) : product ? (
                <>
                    <MobileGallery images={product.images} />
                    <div style={{ background: t.surface, padding: "20px 16px 24px" }}>
                        {product.category && <Link to={`/products?cat=${product.category.slug}`} style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "11px", fontWeight: 600, color: t.muted, textDecoration: "none", marginBottom: "8px" }}><Tag size={10} />{product.category.name}</Link>}
                        <h1 style={{ margin: "0 0 4px", fontSize: "20px", fontWeight: 800, color: t.text, letterSpacing: "-0.02em", lineHeight: 1.2 }}>{product.title}</h1>
                        {product.reference && <div style={{ fontSize: "11px", color: t.muted, marginBottom: "14px" }}>Réf. {product.reference}</div>}
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px", flexWrap: "wrap" }}>
                            <span style={{ fontSize: "26px", fontWeight: 800, color: t.text, letterSpacing: "-0.02em" }}><PriceFull p={product.price} /></span>
                            {product.discountPercent > 0 && product.originalPrice != null && (
                                <><span style={{ fontSize: "15px", color: t.muted, textDecoration: "line-through" }}>{fmtPrice(product.originalPrice)}</span><span style={{ fontSize: "11px", fontWeight: 800, padding: "2px 8px", borderRadius: "6px", background: "#e53535", color: "#fff" }}>-{product.discountPercent}%</span></>
                            )}
                        </div>
                        {/* Stock + isForSell */}
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "18px", flexWrap: "wrap" }}>
                            <div style={{ display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "12px", fontWeight: 600, color: product.inStock ? "#16a34a" : "#e53535" }}>
                                <div style={{ width: "7px", height: "7px", borderRadius: "50%", background: product.inStock ? "#16a34a" : "#e53535" }} />
                                {product.inStock ? "En stock" : "Épuisé"}
                            </div>
                            {product.isForSell && (
                                <span style={{ fontSize: "11px", color: t.muted, fontStyle: "italic" }}>
                                    Ce produit est disponible à l’achat - contactez-nous dès maintenant pour l'acquérir
                                </span>
                            )}
                        </div>
                        <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
                            <button onClick={wishToggle} style={{ width: "48px", height: "48px", borderRadius: "12px", border: `1.5px solid ${wished ? "#ef4444" : t.line}`, background: wished ? "#ef444418" : t.surface, color: wished ? "#ef4444" : t.muted, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0, transition: "all .2s" }}>
                                <Heart size={18} fill={wished ? "currentColor" : "none"} strokeWidth={1.8} />
                            </button>
                            <button disabled={!product.inStock} onClick={handleAddToCart} style={{ flex: 1, height: "48px", borderRadius: "12px", border: "none", background: !product.inStock ? t.bg2 : inCart ? "#16a34a" : t.text, color: !product.inStock ? t.muted : t.surface, fontSize: "14px", fontWeight: 700, cursor: product.inStock ? "pointer" : "not-allowed", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", transition: "background .2s" }}>
                                {inCart ? <><Check size={16} /> Ajouté</> : <><ShoppingCart size={16} /> {product.inStock ? "Ajouter au devis" : "Épuisé"}</>}
                            </button>
                        </div>
                        <VariantPicker variants={variants} currentSlug={slug ?? ""} />
                    </div>
                    <div style={{ padding: "12px 16px 0" }}>
                        <DescriptionSection description={product.description} />
                        <DimensionsSection dimensions={product.dimensions} />
                        <FicheTechniqueLink url={product.ficheTechnique} />
                    </div>
                    <div style={{ padding: "0 16px" }}>
                        <RelatedProducts categorySlug={deepestCat(product.category)?.slug ?? null} currentProductId={product.id} isMobile={true} />
                    </div>
                </>
            ) : null}
        </div>
    );

    // ── DESKTOP ───────────────────────────────────────────────────────────────
    return (
        <div style={{ height: scaledHeight, overflowY: "hidden", overflowX: "hidden", maxWidth: "100vw", fontFamily: "inherit" }}>
            <div ref={innerRef} style={{ width: zoomIsMobile ? "100%" : `${BASE_WIDTH}px`, zoom: zoomIsMobile ? 1 : zoom, transformOrigin: "top left" }}>
                <div style={{ width: "72.91%", margin: "0 auto", padding: "28px 0 60px" }}>
                    <style>{`@keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }`}</style>

                    <button onClick={() => navigate(-1)}
                        style={{ display: "inline-flex", alignItems: "center", gap: "6px", marginBottom: "16px", background: "none", border: "none", cursor: "pointer", fontSize: "13px", color: t.muted, fontFamily: "inherit", padding: 0 }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = t.text}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = t.muted}>
                        <ChevronLeft size={14} /> Retour
                    </button>

                    {loading ? (
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "48px" }}>
                            <div style={{ borderRadius: "16px", overflow: "hidden", paddingBottom: "100%", background: t.bg2 }} />
                            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                                <Skeleton h="14px" w="30%" /><Skeleton h="32px" w="80%" /><Skeleton h="20px" w="40%" /><Skeleton h="42px" w="50%" />
                            </div>
                        </div>
                    ) : product ? (
                        <>
                            <Breadcrumb product={product} />
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "48px", alignItems: "start" }}>
                                <div style={{ position: "sticky", top: "72px" }}>
                                    <DesktopGallery images={product.images} />
                                </div>
                                <div>
                                    {product.category && <Link to={`/products?cat=${product.category.slug}`} style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "11px", fontWeight: 600, color: t.muted, textDecoration: "none", marginBottom: "10px", textTransform: "uppercase", letterSpacing: "0.08em" }}><Tag size={10} />{product.category.name}</Link>}
                                    <h1 style={{ margin: "0 0 4px", fontSize: "28px", fontWeight: 800, color: t.text, letterSpacing: "-0.025em", lineHeight: 1.2 }}>{product.title}</h1>
                                    {product.reference && <div style={{ fontSize: "12px", color: t.muted, marginBottom: "20px" }}>Référence: {product.reference}</div>}
                                    <div style={{ display: "flex", alignItems: "baseline", gap: "10px", marginBottom: "8px", flexWrap: "wrap" }}>
                                        <span style={{ fontSize: "32px", fontWeight: 800, color: t.text, letterSpacing: "-0.03em" }}><PriceFull p={product.price} /></span>
                                        {product.discountPercent > 0 && product.originalPrice != null && (
                                            <><span style={{ fontSize: "18px", color: t.muted, textDecoration: "line-through" }}>{fmtPrice(product.originalPrice)}</span><span style={{ fontSize: "12px", fontWeight: 800, padding: "3px 9px", borderRadius: "6px", background: "#e53535", color: "#fff" }}>-{product.discountPercent}%</span></>
                                        )}
                                    </div>
                                    {/* Stock + isForSell */}
                                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "24px", flexWrap: "wrap" }}>
                                        <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", fontWeight: 600, color: product.inStock ? "#16a34a" : "#e53535" }}>
                                            <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: product.inStock ? "#16a34a" : "#e53535" }} />
                                            {product.inStock ? "En stock" : "Épuisé"}
                                        </div>
                                        {product.isForSell && (
                                            <span style={{ fontSize: "12px", color: t.muted, fontStyle: "italic" }}>
                                                Ce produit est disponible à l’achat - contactez-nous dès maintenant pour l'acquérir
                                            </span>
                                        )}
                                    </div>
                                    <VariantPicker variants={variants} currentSlug={slug ?? ""} />
                                    <div style={{ display: "flex", gap: "10px", marginBottom: "24px" }}>
                                        <button disabled={!product.inStock} onClick={handleAddToCart} style={{ flex: 1, height: "50px", borderRadius: "14px", border: "none", background: !product.inStock ? t.bg2 : inCart ? "#16a34a" : t.text, color: !product.inStock ? t.muted : t.surface, fontSize: "15px", fontWeight: 700, cursor: product.inStock ? "pointer" : "not-allowed", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", transition: "background .2s" }}>
                                            {inCart ? <><Check size={16} /> Ajouté au panier</> : <><ShoppingCart size={16} /> {product.inStock ? "Ajouter au devis" : "Épuisé"}</>}
                                        </button>
                                        <button onClick={wishToggle} style={{ width: "50px", height: "50px", borderRadius: "14px", border: `1.5px solid ${wished ? "#ef4444" : t.line}`, background: wished ? "#ef444418" : t.surface, color: wished ? "#ef4444" : t.muted, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all .2s", flexShrink: 0 }}>
                                            <Heart size={18} fill={wished ? "currentColor" : "none"} strokeWidth={1.8} />
                                        </button>
                                        <button onClick={handleShare} style={{ width: "50px", height: "50px", borderRadius: "14px", border: `1.5px solid ${t.line}`, background: copied ? t.text : t.surface, color: copied ? t.surface : t.muted, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all .2s", flexShrink: 0 }}>
                                            {copied ? <Check size={16} /> : <Share2 size={16} />}
                                        </button>
                                    </div>
                                    <DescriptionSection description={product.description} />
                                    <DimensionsSection dimensions={product.dimensions} />
                                    <FicheTechniqueLink url={product.ficheTechnique} />
                                </div>
                            </div>
                            <RelatedProducts categorySlug={deepestCat(product.category)?.slug ?? null} currentProductId={product.id} isMobile={false} />
                        </>
                    ) : null}
                </div>
            </div>
            {cartToast && <CartToast message={cartToast} onDone={clearToast} />}
        </div>
    );
}