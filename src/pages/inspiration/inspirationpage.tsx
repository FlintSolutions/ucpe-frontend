import { useEffect, useRef, useState } from "react";
import { useTheme } from "../../context/ThemeContext";
import { api } from "../../services/api";

interface InspirationItem {
    id: number;
    url: string;
    alt: string | null;
    createdAt: string;
}

// ── Responsive hooks ───────────────────────────────────────────────────────────
function useColCount() {
    const [cols, setCols] = useState(3);
    useEffect(() => {
        const update = () => {
            const w = window.innerWidth;
            setCols(w < 600 ? 2 : w < 900 ? 3 : 4);
        };
        update();
        window.addEventListener("resize", update);
        return () => window.removeEventListener("resize", update);
    }, []);
    return cols;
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

// ── Masonry layout hook ────────────────────────────────────────────────────────
function useMasonry(items: InspirationItem[], cols: number) {
    const [columns, setColumns] = useState<InspirationItem[][]>([]);

    useEffect(() => {
        if (!items.length || !cols) return;
        const buckets: InspirationItem[][] = Array.from({ length: cols }, () => []);
        items.forEach((item, i) => buckets[i % cols].push(item));
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setColumns(buckets);
    }, [items, cols]);

    return columns;
}

// ── Single card ────────────────────────────────────────────────────────────────
function InspirationCard({
    item,
    t,
    onOpen,
    isMobile,
}: {
    item: InspirationItem;
    t: ReturnType<typeof useTheme>["t"];
    onOpen: (item: InspirationItem) => void;
    isMobile: boolean;
}) {
    const [loaded, setLoaded] = useState(false);
    const [hovered, setHovered] = useState(false);

    return (
        <div
            onClick={() => onOpen(item)}
            onMouseEnter={() => !isMobile && setHovered(true)}
            onMouseLeave={() => !isMobile && setHovered(false)}
            style={{
                borderRadius: isMobile ? "8px" : "12px",
                overflow: "hidden",
                cursor: "zoom-in",
                marginBottom: isMobile ? "8px" : "12px",
                position: "relative",
                background: t.bg2,
                transition: "transform 0.2s ease, box-shadow 0.2s ease",
                transform: hovered ? "translateY(-3px)" : "translateY(0)",
                boxShadow: hovered
                    ? `0 12px 32px ${t.text}18`
                    : `0 2px 8px ${t.text}08`,
            }}
        >
            {/* Skeleton */}
            {!loaded && (
                <div
                    style={{
                        width: "100%",
                        paddingBottom: "120%",
                        background: t.bg2,
                        borderRadius: isMobile ? "8px" : "12px",
                    }}
                />
            )}
            <img
                src={item.url.startsWith("http") ? item.url : `${import.meta.env.VITE_API_URL ?? ""}${item.url}`}
                alt={item.alt ?? "inspiration"}
                onLoad={() => setLoaded(true)}
                style={{
                    display: loaded ? "block" : "none",
                    width: "100%",
                    height: "auto",
                    borderRadius: isMobile ? "8px" : "12px",
                    verticalAlign: "bottom",
                }}
            />
            {/* Hover overlay — desktop only */}
            {!isMobile && (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        borderRadius: "12px",
                        background: `linear-gradient(to top, ${t.text}28 0%, transparent 60%)`,
                        opacity: hovered ? 1 : 0,
                        transition: "opacity 0.2s ease",
                        pointerEvents: "none",
                    }}
                />
            )}
        </div>
    );
}

// ── Lightbox ───────────────────────────────────────────────────────────────────
function Lightbox({
    item,
    onClose,
    onPrev,
    onNext,
    hasPrev,
    hasNext,
    isMobile,
}: {
    item: InspirationItem;
    onClose: () => void;
    onPrev: () => void;
    onNext: () => void;
    hasPrev: boolean;
    hasNext: boolean;
    t: ReturnType<typeof useTheme>["t"];
    isMobile: boolean;
}) {
    // Touch swipe state
    const touchStartX = useRef<number | null>(null);

    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
            if (e.key === "ArrowLeft" && hasPrev) onPrev();
            if (e.key === "ArrowRight" && hasNext) onNext();
        };
        window.addEventListener("keydown", handler);
        return () => window.removeEventListener("keydown", handler);
    }, [onClose, onPrev, onNext, hasPrev, hasNext]);

    const src = item.url.startsWith("http")
        ? item.url
        : `${import.meta.env.VITE_API_URL ?? ""}${item.url}`;

    const navBtn = (onClick: (e: React.MouseEvent) => void, label: string, side: "left" | "right") => (
        <button
            onClick={onClick}
            style={{
                position: "absolute",
                [side]: isMobile ? "12px" : "20px",
                top: "50%",
                transform: "translateY(-50%)",
                background: "rgba(255,255,255,0.12)",
                border: "none",
                borderRadius: "50%",
                width: isMobile ? "40px" : "44px",
                height: isMobile ? "40px" : "44px",
                color: "#fff",
                fontSize: isMobile ? "18px" : "20px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backdropFilter: "blur(8px)",
                WebkitBackdropFilter: "blur(8px)",
                zIndex: 10,
            }}
        >
            {label}
        </button>
    );

    return (
        <div
            onClick={onClose}
            onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; }}
            onTouchEnd={(e) => {
                if (touchStartX.current === null) return;
                const dx = e.changedTouches[0].clientX - touchStartX.current;
                if (dx > 50 && hasPrev) onPrev();
                if (dx < -50 && hasNext) onNext();
                touchStartX.current = null;
            }}
            style={{
                position: "fixed",
                inset: 0,
                zIndex: 1000,
                background: "rgba(0,0,0,0.92)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: isMobile ? "16px" : "24px",
                animation: "fadeIn 0.15s ease",
            }}
        >
            <style>{`@keyframes fadeIn { from { opacity:0 } to { opacity:1 } }`}</style>

            {hasPrev && navBtn((e) => { e.stopPropagation(); onPrev(); }, "‹", "left")}

            {/* Image */}
            <img
                src={src}
                alt={item.alt ?? "inspiration"}
                onClick={(e) => e.stopPropagation()}
                style={{
                    maxWidth: isMobile ? "100vw" : "min(90vw, 860px)",
                    maxHeight: isMobile ? "80vh" : "88vh",
                    borderRadius: isMobile ? "10px" : "14px",
                    objectFit: "contain",
                    boxShadow: "0 24px 80px rgba(0,0,0,0.6)",
                }}
            />

            {hasNext && navBtn((e) => { e.stopPropagation(); onNext(); }, "›", "right")}

            {/* Close */}
            <button
                onClick={onClose}
                style={{
                    position: "absolute",
                    top: isMobile ? "14px" : "20px",
                    right: isMobile ? "14px" : "20px",
                    background: "rgba(255,255,255,0.12)",
                    border: "none",
                    borderRadius: "50%",
                    width: isMobile ? "36px" : "40px",
                    height: isMobile ? "36px" : "40px",
                    color: "#fff",
                    fontSize: isMobile ? "16px" : "18px",
                    cursor: "pointer",
                    backdropFilter: "blur(8px)",
                    WebkitBackdropFilter: "blur(8px)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                }}
            >
                ✕
            </button>

            {/* Mobile swipe hint — only show when there are neighbours */}
            {isMobile && (hasPrev || hasNext) && (
                <div style={{
                    position: "absolute",
                    bottom: "20px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    fontSize: "11px",
                    color: "rgba(255,255,255,0.35)",
                    letterSpacing: "0.08em",
                    pointerEvents: "none",
                    whiteSpace: "nowrap",
                }}>
                    Glisser pour naviguer
                </div>
            )}
        </div>
    );
}

// ── Page ───────────────────────────────────────────────────────────────────────
export default function InspirationPage() {
    const { t } = useTheme();
    const cols = useColCount();
    const isMobile = useIsMobile();
    const [items, setItems] = useState<InspirationItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
    const topRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        api
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .get<any>("/api/inspiration")
            .then((res) => setItems(res.data ?? []))
            .finally(() => setLoading(false));
    }, []);

    const columns = useMasonry(items, cols);

    const openLightbox = (item: InspirationItem) => {
        const idx = items.findIndex((i) => i.id === item.id);
        setLightboxIndex(idx);
    };

    return (
        <div style={{ minHeight: "100vh", background: t.bg, paddingBottom: "80px" }}>

            {/* ── Header ─────────────────────────────────────────────────────── */}
            <div
                ref={topRef}
                style={{
                    maxWidth: "680px",
                    margin: "0 auto",
                    padding: isMobile ? "48px 20px 32px" : "72px 24px 48px",
                    textAlign: "center",
                }}
            >
                {/* <h1
                    style={{
                        margin: "0 0 14px",
                        fontSize: isMobile ? "30px" : "42px",
                        fontWeight: 900,
                        color: t.text,
                        letterSpacing: "-0.03em",
                        lineHeight: 1.05,
                    }}
                >
                     
                </h1> */}
                <h2 className=" mx-auto"  style={{ lineHeight: 1.03 }}>
                    <span style={{ color: t.text, fontSize: "42px", fontWeight: 300, textTransform: "uppercase", transition: "color 0.3s" }}>Nos{" "}</span>
                    <span style={{ color: t.text, fontSize: "42px", fontWeight: 600, textTransform: "uppercase", transition: "color 0.3s" }}>{" "}RÉALISATIONS</span>
                </h2>
                <p
                    style={{
                        margin: 0,
                        fontSize: isMobile ? "13px" : "15px",
                        color: t.muted,
                        lineHeight: 1.6,
                        maxWidth: "420px",
                        marginInline: "auto",
                    }}
                >
                    Découvrez nos réalisations et laissez-vous inspirer pour votre prochain événement.
                </p>
                <div
                    style={{
                        width: "40px",
                        height: "2px",
                        background: t.text,
                        margin: "24px auto 0",
                        opacity: 0.15,
                        borderRadius: "2px",
                    }}
                />
            </div>

            {/* ── Grid ───────────────────────────────────────────────────────── */}
            <div
                style={{
                    // Full-bleed padding on mobile, centered % width on desktop
                    width: isMobile ? "100%" : "72.91%",
                    margin: "0 auto",
                    padding: isMobile ? "0 12px" : "0",
                    boxSizing: "border-box",
                }}
            >
                {loading ? (
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: `repeat(${cols}, 1fr)`,
                            gap: isMobile ? "8px" : "12px",
                        }}
                    >
                        {Array.from({ length: cols * 3 }).map((_, i) => (
                            <div
                                key={i}
                                style={{
                                    borderRadius: isMobile ? "8px" : "12px",
                                    background: t.bg2,
                                    // eslint-disable-next-line react-hooks/purity
                                    paddingBottom: `${60 + Math.random() * 80}%`,
                                    animation: "pulse 1.4s ease-in-out infinite",
                                }}
                            />
                        ))}
                        <style>{`
                            @keyframes pulse {
                                0%, 100% { opacity: 0.4 }
                                50%       { opacity: 0.8 }
                            }
                        `}</style>
                    </div>
                ) : items.length === 0 ? (
                    <div
                        style={{
                            textAlign: "center",
                            padding: "80px 24px",
                            color: t.muted,
                            fontSize: "14px",
                        }}
                    >
                        Aucune image pour l'instant.
                    </div>
                ) : (
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: `repeat(${cols}, 1fr)`,
                            gap: isMobile ? "8px" : "12px",
                            alignItems: "start",
                        }}
                    >
                        {columns.map((col, ci) => (
                            <div key={ci}>
                                {col.map((item) => (
                                    <InspirationCard
                                        key={item.id}
                                        item={item}
                                        t={t}
                                        onOpen={openLightbox}
                                        isMobile={isMobile}
                                    />
                                ))}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* ── Lightbox ───────────────────────────────────────────────────── */}
            {lightboxIndex !== null && (
                <Lightbox
                    item={items[lightboxIndex]}
                    t={t}
                    isMobile={isMobile}
                    hasPrev={lightboxIndex > 0}
                    hasNext={lightboxIndex < items.length - 1}
                    onClose={() => setLightboxIndex(null)}
                    onPrev={() => setLightboxIndex((i) => (i !== null ? i - 1 : i))}
                    onNext={() => setLightboxIndex((i) => (i !== null ? i + 1 : i))}
                />
            )}
        </div>
    );
}