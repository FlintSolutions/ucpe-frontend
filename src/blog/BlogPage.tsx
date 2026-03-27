import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { api } from "../services/api";

interface BlogPost {
    id: number;
    slug: string;
    title: string;
    cover_url: string | null;
    tags: string | null;
    createdAt: string;
    seo_description?: string | null;
    content?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const API_URL = (import.meta as any).env?.VITE_API_URL ?? "";

function withBase(src?: string | null): string {
    if (!src) return "";
    if (src.startsWith("http")) return src;
    return `${API_URL}${src}`;
}

function useIsMobile() {
    const [v, setV] = useState(() =>
        typeof window !== "undefined" ? window.innerWidth < 768 : false
    );
    useEffect(() => {
        const h = () => setV(window.innerWidth < 768);
        window.addEventListener("resize", h);
        return () => window.removeEventListener("resize", h);
    }, []);
    return v;
}

function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString("fr-FR", {
        day: "numeric", month: "long", year: "numeric",
    });
}

function getDescription(post: BlogPost) {
    if (post.seo_description?.trim()) return post.seo_description;
    if (post.content?.trim()) {
        return post.content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140) + "…";
    }
    return "";
}

// ── Hero (mobile & desktop) ──────────────────────────────────────────────────
function HeroPost({
    post, t, isMobile, onOpen,
}: {
    post: BlogPost;
    t: ReturnType<typeof useTheme>["t"];
    isMobile: boolean;
    onOpen: (slug: string) => void;
}) {
    const [hovered, setHovered] = useState(false);
    const tags = post.tags ? post.tags.split(",").map(x => x.trim()).filter(Boolean) : [];

    return (
        <div
            onClick={() => onOpen(post.slug)}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                position: "relative",
                width: "100%",
                height: "450px",
                cursor: "pointer",
                overflow: "hidden",
                background: t.bg2,
                borderRadius: isMobile ? "12px" : "18px",
            }}
        >
            {post.cover_url && (
                <img
                    src={withBase(post.cover_url)}
                    alt={post.title}
                    style={{
                        position: "absolute", inset: 0,
                        width: "100%", height: "100%",
                        objectFit: "cover", display: "block",
                        transition: "transform 0.8s ease",
                        transform: hovered ? "scale(1.03)" : "scale(1)",
                    }}
                />
            )}

            <div style={{
                position: "absolute", inset: 0,
                background: "linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.25) 45%, transparent 100%)",
                pointerEvents: "none",
            }} />

            <div style={{
                position: "absolute",
                left: isMobile ? "20px" : "40px",
                right: isMobile ? "20px" : "40px",
                bottom: isMobile ? "28px" : "44px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
            }}>
                {tags.length > 0 && (
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        {tags.slice(0, 3).map(tag => (
                            <span key={tag} style={{
                                padding: "4px 12px",
                                borderRadius: "999px",
                                border: "1px solid rgba(255,255,255,0.3)",
                                backdropFilter: "blur(6px)",
                                color: "#fff",
                                fontSize: "10px",
                                fontWeight: 700,
                                textTransform: "uppercase",
                                letterSpacing: "0.08em",
                            }}>
                                #{tag}
                            </span>
                        ))}
                    </div>
                )}

                <h2 style={{
                    margin: 0,
                    fontFamily: "Urbanist, sans-serif",
                    fontSize: isMobile ? "28px" : "54px",
                    fontWeight: 800,
                    lineHeight: 1.0,
                    letterSpacing: "-0.03em",
                    color: "#fff",
                    maxWidth: "820px",
                }}>
                    {post.title}
                </h2>

                {getDescription(post) && !isMobile && (
                    <p style={{
                        margin: 0,
                        fontSize: "15px",
                        color: "rgba(255,255,255,0.7)",
                        lineHeight: 1.6,
                        maxWidth: "560px",
                    }}>
                        {getDescription(post)}
                    </p>
                )}

                <div style={{ display: "flex", alignItems: "center", gap: "16px", marginTop: "4px" }}>
                    <span style={{ fontSize: "12px", color: "rgba(255,255,255,0.5)" }}>
                        {formatDate(post.createdAt)}
                    </span>
                    <span style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.1em",
                        color: "#fff",
                        opacity: hovered ? 1 : 0.6,
                        transition: "opacity 0.3s",
                    }}>
                        Lire l'article →
                    </span>
                </div>
            </div>
        </div>
    );
}

// ── Mobile card (image right, text left) ─────────────────────────────────────
function MobileStoryCard({
    post, t, onOpen,
}: {
    post: BlogPost;
    t: ReturnType<typeof useTheme>["t"];
    onOpen: (slug: string) => void;
}) {
    const [hovered, setHovered] = useState(false);
    const tags = post.tags ? post.tags.split(",").map(x => x.trim()).filter(Boolean) : [];

    return (
        <div
            onClick={() => onOpen(post.slug)}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                display: "flex",
                gap: "14px",
                cursor: "pointer",
                padding: "12px 0",
                borderBottom: `1px solid ${t.text}12`,
            }}
        >
            {/* Text content - left side */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "6px" }}>
                {tags.length > 0 && (
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        {tags.slice(0, 2).map(tag => (
                            <span key={tag} style={{
                                fontSize: "9px", fontWeight: 700,
                                textTransform: "uppercase", letterSpacing: "0.08em",
                                color: t.muted,
                            }}>
                                #{tag}
                            </span>
                        ))}
                    </div>
                )}

                <h3 style={{
                    margin: 0,
                    fontFamily: "Urbanist, sans-serif",
                    fontSize: "16px", fontWeight: 700,
                    lineHeight: 1.2, letterSpacing: "-0.02em",
                    color: t.text,
                }}>
                    {post.title}
                </h3>

                {getDescription(post) && (
                    <p style={{
                        margin: 0, fontSize: "12px",
                        color: t.muted, lineHeight: 1.5,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                    }}>
                        {getDescription(post)}
                    </p>
                )}

                <span style={{ fontSize: "10px", color: t.muted }}>
                    {formatDate(post.createdAt)}
                </span>
            </div>

            {/* Image - right side */}
            <div style={{
                position: "relative",
                borderRadius: "10px",
                overflow: "hidden",
                background: t.bg2,
                width: "100px",
                height: "100px",
                flexShrink: 0,
            }}>
                {post.cover_url && (
                    <img
                        src={withBase(post.cover_url)}
                        alt={post.title}
                        style={{
                            width: "100%", height: "100%",
                            objectFit: "cover", display: "block",
                            transition: "transform 0.5s ease",
                            transform: hovered ? "scale(1.05)" : "scale(1)",
                        }}
                    />
                )}
            </div>
        </div>
    );
}

// ── Desktop story card (image top, text bottom) ──────────────────────────────
function DesktopStoryCard({
    post, t, onOpen, tall,
}: {
    post: BlogPost;
    t: ReturnType<typeof useTheme>["t"];
    onOpen: (slug: string) => void;
    tall?: boolean;
}) {
    const [hovered, setHovered] = useState(false);
    const tags = post.tags ? post.tags.split(",").map(x => x.trim()).filter(Boolean) : [];

    return (
        <div
            onClick={() => onOpen(post.slug)}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{ cursor: "pointer", display: "flex", flexDirection: "column", gap: "14px" }}
        >
            <div style={{
                position: "relative",
                borderRadius: "12px",
                overflow: "hidden",
                background: t.bg2,
                height: tall ? "460px" : "300px",
            }}>
                {post.cover_url && (
                    <img
                        src={withBase(post.cover_url)}
                        alt={post.title}
                        style={{
                            width: "100%", height: "100%",
                            objectFit: "cover", display: "block",
                            transition: "transform 0.7s ease",
                            transform: hovered ? "scale(1.04)" : "scale(1)",
                        }}
                    />
                )}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px", padding: "0 2px" }}>
                {tags.length > 0 && (
                    <div style={{ display: "flex", gap: "6px" }}>
                        {tags.slice(0, 2).map(tag => (
                            <span key={tag} style={{
                                fontSize: "10px", fontWeight: 700,
                                textTransform: "uppercase", letterSpacing: "0.08em",
                                color: t.muted,
                            }}>
                                #{tag}
                            </span>
                        ))}
                    </div>
                )}

                <h3 style={{
                    margin: 0,
                    fontFamily: "Urbanist, sans-serif",
                    fontSize: "21px", fontWeight: 700,
                    lineHeight: 1.15, letterSpacing: "-0.02em",
                    color: t.text,
                    opacity: hovered ? 0.6 : 1,
                    transition: "opacity 0.2s",
                }}>
                    {post.title}
                </h3>

                {getDescription(post) && (
                    <p style={{
                        margin: 0, fontSize: "14px",
                        color: t.muted, lineHeight: 1.65,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                    }}>
                        {getDescription(post)}
                    </p>
                )}

                <span style={{ fontSize: "11px", color: t.muted, marginTop: "2px" }}>
                    {formatDate(post.createdAt)}
                </span>
            </div>
        </div>
    );
}

// ── List row (desktop only) ──────────────────────────────────────────────────
function ListRow({
    post, t, onOpen, index,
}: {
    post: BlogPost;
    t: ReturnType<typeof useTheme>["t"];
    onOpen: (slug: string) => void;
    index: number;
}) {
    const [hovered, setHovered] = useState(false);

    return (
        <div
            onClick={() => onOpen(post.slug)}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                display: "grid",
                gridTemplateColumns: "48px 1fr auto",
                alignItems: "center",
                gap: "20px",
                padding: "20px 0",
                borderTop: `1px solid ${t.text}12`,
                cursor: "pointer",
            }}
        >
            <span style={{
                fontFamily: "Urbanist, sans-serif",
                fontSize: "13px", fontWeight: 300,
                color: t.muted, letterSpacing: "0.04em",
            }}>
                {String(index).padStart(2, "0")}
            </span>

            <h3 style={{
                margin: 0,
                fontFamily: "Urbanist, sans-serif",
                fontSize: "17px", fontWeight: 600,
                lineHeight: 1.2, letterSpacing: "-0.01em",
                color: t.text,
                opacity: hovered ? 0.6 : 1,
                transition: "opacity 0.2s",
            }}>
                {post.title}
            </h3>

            <span style={{ fontSize: "11px", color: t.muted, whiteSpace: "nowrap" }}>
                {formatDate(post.createdAt)}
            </span>
        </div>
    );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function BlogPage() {
    const { t } = useTheme();
    const navigate = useNavigate();
    const isMobile = useIsMobile();
    const [posts, setPosts] = useState<BlogPost[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        document.title = "Blog | UCPE";
        let metaDesc = document.querySelector('meta[name="description"]');
        if (!metaDesc) {
            metaDesc = document.createElement("meta");
            metaDesc.setAttribute("name", "description");
            document.head.appendChild(metaDesc);
        }
        metaDesc.setAttribute("content", "Actualités, conseils et inspirations autour de l'événementiel sur le blog UCPE.");

        api.get<{ success: boolean; data: BlogPost[] }>("/api/blog")
            .then(res => setPosts(res.data ?? []))
            .finally(() => setLoading(false));
    }, []);

    const [hero, second, third, ...rest] = posts;

    const wrapper: React.CSSProperties = {
        width: isMobile ? "100%" : "72.91%",
        margin: "0 auto",
        padding: isMobile ? "0 20px" : "0",
        boxSizing: "border-box",
    };

    return (
        <div style={{ minHeight: "100vh", background: t.bg }}>

            {/* ── Header ── */}
            <div style={{
                ...wrapper,
                padding: isMobile ? "48px 20px 28px" : "64px 0 36px",
                textAlign: "center"
            }}>
                <h1 style={{ margin: "0 0 8px", lineHeight: 1.0 }}>
                    <span style={{ color: t.text, fontSize: isMobile ? "32px" : "60px", fontWeight: 300, textTransform: "uppercase" }}>UCPE </span>
                    <span style={{ color: t.text, fontSize: isMobile ? "32px" : "60px", fontWeight: 700, textTransform: "uppercase" }}>Blog</span>
                </h1>
                <p style={{ margin: 0, fontSize: isMobile ? "13px" : "18px", color: t.muted, lineHeight: 1.6 }}>
                    Actualités, conseils et inspirations autour de l'événementiel.
                </p>
            </div>

            {loading ? (
                <div style={wrapper}>
                    <div style={{ height: "400px", background: t.bg2, borderRadius: "18px", marginBottom: "40px", animation: "pulse 1.4s ease-in-out infinite" }} />
                    <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3,1fr)", gap: "24px" }}>
                        {[1, 2, 3].map(i => (
                            <div key={i} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                <div style={{ height: "300px", borderRadius: "12px", background: t.bg2, animation: "pulse 1.4s ease-in-out infinite" }} />
                                <div style={{ height: "20px", width: "75%", borderRadius: "4px", background: t.bg2 }} />
                                <div style={{ height: "14px", width: "100%", borderRadius: "4px", background: t.bg2 }} />
                            </div>
                        ))}
                    </div>
                    <style>{`@keyframes pulse { 0%,100%{opacity:.35} 50%{opacity:.7} }`}</style>
                </div>
            ) : posts.length === 0 ? (
                <div style={{ padding: "72px 20px", textAlign: "center", color: t.muted, fontSize: "14px" }}>
                    Aucun article pour l'instant.
                </div>
            ) : (
                <div style={{ paddingBottom: "80px" }}>

                    {/* ── 1. Hero (400px) ── */}
                    {hero && (
                        <div style={wrapper}>
                            <HeroPost
                                post={hero}
                                t={t}
                                isMobile={isMobile}
                                onOpen={slug => navigate(`/blog/${slug}`)}
                            />
                        </div>
                    )}

                    {isMobile ? (
                        // ── MOBILE LAYOUT ──
                        <div style={{ ...wrapper, padding: "24px 20px 0" }}>
                            {/* Second article (if exists) */}
                            {second && (
                                <MobileStoryCard
                                    post={second}
                                    t={t}
                                    onOpen={slug => navigate(`/blog/${slug}`)}
                                />
                            )}

                            {/* Third article (if exists) */}
                            {third && (
                                <MobileStoryCard
                                    post={third}
                                    t={t}
                                    onOpen={slug => navigate(`/blog/${slug}`)}
                                />
                            )}

                            {/* Rest of articles */}
                            {rest.map(post => (
                                <MobileStoryCard
                                    key={post.id}
                                    post={post}
                                    t={t}
                                    onOpen={slug => navigate(`/blog/${slug}`)}
                                />
                            ))}
                        </div>
                    ) : (
                        // ── DESKTOP LAYOUT ──
                        <>
                            {/* 2. Two tall cards */}
                            {(second || third) && (
                                <div style={{
                                    ...wrapper,
                                    padding: "48px 0",
                                    display: "grid",
                                    gridTemplateColumns: second && third ? "1fr 1fr" : "1fr",
                                    gap: "28px",
                                }}>
                                    {second && (
                                        <DesktopStoryCard post={second} t={t} onOpen={slug => navigate(`/blog/${slug}`)} tall />
                                    )}
                                    {third && (
                                        <DesktopStoryCard post={third} t={t} onOpen={slug => navigate(`/blog/${slug}`)} tall />
                                    )}
                                </div>
                            )}

                            {/* 3. Three-column grid (posts 4–9) */}
                            {rest.length > 0 && (
                                <div style={{
                                    ...wrapper,
                                    padding: "0 0 52px",
                                    display: "grid",
                                    gridTemplateColumns: "repeat(3, 1fr)",
                                    gap: "28px 22px",
                                }}>
                                    {rest.slice(0, 6).map(post => (
                                        <DesktopStoryCard
                                            key={post.id}
                                            post={post} t={t}
                                            onOpen={slug => navigate(`/blog/${slug}`)}
                                        />
                                    ))}
                                </div>
                            )}

                            {/* 4. Numbered list (posts 10+) */}
                            {rest.length > 6 && (
                                <>
                                    <div style={{
                                        ...wrapper,
                                        padding: "0 0 12px",
                                        display: "flex", alignItems: "center", gap: "16px",
                                    }}>
                                        <span style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: t.muted, whiteSpace: "nowrap" }}>
                                            Plus d'articles
                                        </span>
                                        <div style={{ flex: 1, height: "1px", background: `${t.text}12` }} />
                                    </div>

                                    <div style={{ ...wrapper, padding: "0 0 20px" }}>
                                        {rest.slice(6).map((post, i) => (
                                            <ListRow
                                                key={post.id}
                                                post={post} t={t}
                                                onOpen={slug => navigate(`/blog/${slug}`)}
                                                index={i + 7}
                                            />
                                        ))}
                                    </div>
                                </>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
}