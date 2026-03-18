import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { api } from "../../services/api";
import { Heart, Package, Trash2, ExternalLink } from "lucide-react";
import DashboardLayout from "./DashboardLayout";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const API_URL = (import.meta as any).env?.VITE_API_URL ?? "";
function withBase(src?: string): string | undefined {
    if (!src) return undefined;
    if (src.startsWith("http") || src.startsWith("blob:") || src.startsWith("data:")) return src;
    return `${API_URL}${src}`;
}

interface WishlistItem {
    id: number;
    title: string;
    slug: string;
    images: string[];
    price: number | null;
    originalPrice: number | null;
    discountPercent: number;
    inStock: boolean;
    addedAt: string;
}

function fmtPrice(p: number | null) {
    return p == null || isNaN(p) ? "—" : `${parseFloat(String(p)).toFixed(2)} €`;
}

function SkeletonCard({ t }: { t: ReturnType<typeof useTheme>["t"] }) {
    return (
        <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: "14px", overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <div style={{ height: "200px", background: `linear-gradient(90deg, ${t.bg} 0%, ${t.bg2} 50%, ${t.bg} 100%)`, backgroundSize: "200% 100%", animation: "shimmer 1.4s infinite" }} />
            <div style={{ padding: "14px 16px" }}>
                <div style={{ height: "13px", borderRadius: "4px", background: t.bg2, marginBottom: "8px" }} />
                <div style={{ height: "11px", borderRadius: "4px", background: t.bg2, width: "55%" }} />
            </div>
            <style>{`@keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }`}</style>
        </div>
    );
}

function FavCard({ item, t, onRemove }: {
    item: WishlistItem;
    t: ReturnType<typeof useTheme>["t"];
    onRemove: (id: number) => void;
}) {
    const img = withBase(item.images?.[0]);
    const [removing, setRemoving] = useState(false);
    const [hovered, setHovered] = useState(false);

    async function handleRemove() {
        setRemoving(true);
        try {
            await api.delete(`/api/wishlists/me/remove/${item.id}`);
            onRemove(item.id);
        } catch {
            setRemoving(false);
        }
    }

    return (
        <div
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                background: t.surface, border: `1px solid ${t.line}`, borderRadius: "14px",
                overflow: "hidden", display: "flex", flexDirection: "column",
                position: "relative", transition: "box-shadow .18s, transform .18s",
                boxShadow: hovered ? "0 6px 24px rgba(0,0,0,.09)" : "none",
                transform: hovered ? "translateY(-2px)" : "none",
            }}
        >
            <Link to={`/produit/${item.slug}`} style={{ textDecoration: "none", display: "block", position: "relative" }}>
                <div style={{ height: "200px", background: t.bg2, overflow: "hidden", position: "relative" }}>
                    {img
                        ? <img src={img} style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform .3s", transform: hovered ? "scale(1.04)" : "scale(1)" }} />
                        : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}><Package size={36} color={t.muted} /></div>
                    }
                    {item.discountPercent > 0 && (
                        <span style={{ position: "absolute", top: "10px", left: "10px", fontSize: "10px", fontWeight: 700, padding: "2px 8px", borderRadius: "5px", background: "#e53535", color: "#fff" }}>
                            -{item.discountPercent}%
                        </span>
                    )}
                    {!item.inStock && (
                        <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.32)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <span style={{ fontSize: "11px", fontWeight: 600, color: "#fff", padding: "3px 10px", borderRadius: "5px", background: "rgba(0,0,0,.45)" }}>Épuisé</span>
                        </div>
                    )}
                </div>
            </Link>

            <button
                onClick={handleRemove} disabled={removing} title="Retirer des favoris"
                style={{
                    position: "absolute", top: "10px", right: "10px",
                    width: "30px", height: "30px", borderRadius: "50%",
                    background: t.surface + "e0", backdropFilter: "blur(4px)",
                    border: `1px solid ${t.line}`, display: "flex", alignItems: "center",
                    justifyContent: "center", cursor: removing ? "not-allowed" : "pointer",
                    color: removing ? t.muted : "#ef4444", opacity: removing ? 0.5 : 1, transition: "opacity .15s",
                }}
            >
                <Trash2 size={13} />
            </button>

            <div style={{ padding: "14px 16px 16px", flex: 1, display: "flex", flexDirection: "column", gap: "4px" }}>
                <Link to={`/produit/${item.slug}`} style={{ textDecoration: "none" }}>
                    <div style={{ fontSize: "13px", fontWeight: 600, color: t.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", lineHeight: 1.4 }}>
                        {item.title}
                    </div>
                </Link>
                <div style={{ display: "flex", alignItems: "baseline", gap: "6px", marginTop: "2px" }}>
                    {item.discountPercent > 0 && item.originalPrice != null ? (
                        <>
                            <span style={{ fontSize: "14px", fontWeight: 700, color: t.text }}>{fmtPrice(item.price)}</span>
                            <span style={{ fontSize: "11px", color: t.muted, textDecoration: "line-through" }}>{fmtPrice(item.originalPrice)}</span>
                        </>
                    ) : (
                        <span style={{ fontSize: "14px", fontWeight: 700, color: t.text }}>{fmtPrice(item.price)}</span>
                    )}
                </div>
                <div style={{ marginTop: "auto", paddingTop: "10px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <Link to={`/produit/${item.slug}`} style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", fontWeight: 500, color: t.text, textDecoration: "none", opacity: 0.7 }}>
                        Voir <ExternalLink size={10} />
                    </Link>
                </div>
            </div>
        </div>
    );
}

function EmptyState({ t }: { t: ReturnType<typeof useTheme>["t"] }) {
    return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "80px 24px", textAlign: "center" }}>
            <div style={{ width: "72px", height: "72px", borderRadius: "50%", background: t.bg2, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "20px" }}>
                <Heart size={30} color={t.muted} />
            </div>
            <p style={{ margin: "0 0 6px", fontSize: "17px", fontWeight: 700, color: t.text, letterSpacing: "-0.02em" }}>
                Aucun favori pour l'instant
            </p>
            <p style={{ margin: "0 0 28px", fontSize: "13px", color: t.muted, lineHeight: 1.5, maxWidth: "280px" }}>
                Cliquez sur le cœur d'un produit pour l'ajouter à vos favoris.
            </p>
            <Link to="/products"
                style={{ display: "inline-flex", alignItems: "center", gap: "6px", height: "42px", padding: "0 24px", borderRadius: "12px", background: t.text, color: t.surface, fontSize: "13px", fontWeight: 600, textDecoration: "none", letterSpacing: "-0.01em" }}>
                Parcourir le catalogue
            </Link>
        </div>
    );
}

export default function FavorisPage() {
    const { t } = useTheme();
    const { user } = useAuth();
    const [items, setItems] = useState<WishlistItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!user) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLoading(true);
        api.get<{ success: boolean; data: { products: WishlistItem[] } }>("/api/wishlists/me")
            .then(res => setItems(res.data?.products ?? []))
            .catch(() => setError("Impossible de charger vos favoris."))
            .finally(() => setLoading(false));
    }, [user]);

    function handleRemove(productId: number) {
        setItems(prev => prev.filter(i => i.id !== productId));
    }

    return (
        <DashboardLayout>
            <style>{`
                .favoris-scroll {
                    overflow-y: auto;
                    height: 100%;
                }
                .favoris-scroll::-webkit-scrollbar {
                    width: 4px;
                }
                .favoris-scroll::-webkit-scrollbar-track {
                    background: transparent;
                }
                .favoris-scroll::-webkit-scrollbar-thumb {
                    background: ${t.line};
                    border-radius: 99px;
                }
                .favoris-scroll::-webkit-scrollbar-thumb:hover {
                    background: ${t.muted};
                }
                .favoris-scroll {
                    scrollbar-width: thin;
                    scrollbar-color: ${t.line} transparent;
                }
            `}</style>

            <div className="favoris-scroll">
                <div style={{ padding: "32px 24px 80px", maxWidth: "900px" }}>

                    {/* Header */}
                    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: "28px", flexWrap: "wrap", gap: "8px" }}>
                        <div>
                            <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 700, color: t.text, letterSpacing: "-0.03em" }}>
                                Mes favoris
                            </h1>
                            {!loading && items.length > 0 && (
                                <p style={{ margin: "4px 0 0", fontSize: "13px", color: t.muted }}>
                                    {items.length} produit{items.length > 1 ? "s" : ""}
                                </p>
                            )}
                        </div>
                        {!loading && items.length > 0 && (
                            <Link to="/products" style={{ fontSize: "12px", color: t.muted, textDecoration: "none", fontWeight: 500 }}
                                onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = t.text}
                                onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = t.muted}>
                                Continuer mes achats →
                            </Link>
                        )}
                    </div>

                    {/* Error */}
                    {error && (
                        <div style={{ padding: "12px 16px", borderRadius: "10px", background: "#fcebeb", border: "1px solid #f09595", fontSize: "13px", color: "#a32d2d", marginBottom: "24px" }}>
                            {error}
                        </div>
                    )}

                    {/* Loading skeletons */}
                    {loading && (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "16px" }}>
                            {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} t={t} />)}
                        </div>
                    )}

                    {/* Empty */}
                    {!loading && !error && items.length === 0 && <EmptyState t={t} />}

                    {/* Grid */}
                    {!loading && items.length > 0 && (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "16px" }}>
                            {items.map(item => (
                                <FavCard key={item.id} item={item} t={t} onRemove={handleRemove} />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
}