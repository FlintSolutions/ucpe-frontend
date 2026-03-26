import { useEffect, useRef, useState } from "react";
import { useTheme } from "../../context/ThemeContext";
import { api } from "../../services/api";

interface InspirationItem {
  id: number;
  url: string;
  alt: string | null;
  title: string;
  description: string | null;
  tag: string | null;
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

// ── Single card — desktop (overlay style like ProjectCard) ────────────────────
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

  const src = item.url.startsWith("http")
    ? item.url
    : `${import.meta.env.VITE_API_URL ?? ""}${item.url}`;

  const hasText = item.title || item.description || item.tag;

  /* ── Mobile card ── */
  if (isMobile) {
    return (
      <div
        onClick={() => onOpen(item)}
        style={{ width: "100%", display: "flex", flexDirection: "column", cursor: "zoom-in", marginBottom: "8px" }}
      >
        {/* Image */}
        <div style={{ borderRadius: "8px", overflow: "hidden", width: "100%", position: "relative", background: t.bg2 }}>
          {!loaded && <div style={{ paddingBottom: "120%", background: t.bg2 }} />}
          <img
            src={src}
            alt={item.alt ?? item.title ?? "inspiration"}
            onLoad={() => setLoaded(true)}
            style={{ display: loaded ? "block" : "none", width: "100%", height: "auto", borderRadius: "8px", verticalAlign: "bottom" }}
          />
        </div>
        {/* Text below */}
        {hasText && (
          <div style={{ padding: "6px 2px 4px", display: "flex", flexDirection: "column", gap: "3px" }}>
            {item.tag && (
              <span style={{
                display: "inline-block", padding: "2px 7px", borderRadius: "4px",
                border: `1px solid ${t.line}`,
                fontSize: "10px", fontWeight: 600, color: t.muted,
                alignSelf: "flex-start", marginBottom: "2px",
              }}>
                {item.tag}
              </span>
            )}
            {item.title && (
              <p style={{ margin: 0, fontSize: "13px", fontWeight: 700, color: t.text, lineHeight: 1.25, fontFamily: "Urbanist, sans-serif" }}>
                {item.title}
              </p>
            )}
            {item.description && (
              <p style={{ margin: 0, fontSize: "11px", fontWeight: 400, color: t.muted, lineHeight: 1.45, fontFamily: "Inter, sans-serif" }}>
                {item.description}
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  /* ── Desktop card — overlay ── */
  return (
    <div
      onClick={() => onOpen(item)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "relative",
        borderRadius: "12px",
        overflow: "hidden",
        cursor: "zoom-in",
        marginBottom: "12px",
        background: t.bg2,
        transition: "transform 0.2s ease, box-shadow 0.2s ease",
        transform: hovered ? "translateY(-3px)" : "translateY(0)",
        boxShadow: hovered ? `0 12px 32px ${t.text}18` : `0 2px 8px ${t.text}08`,
      }}
    >
      {/* Skeleton */}
      {!loaded && (
        <div style={{ width: "100%", paddingBottom: "120%", background: t.bg2, borderRadius: "12px" }} />
      )}
      <img
        src={src}
        alt={item.alt ?? item.title ?? "inspiration"}
        onLoad={() => setLoaded(true)}
        style={{ display: loaded ? "block" : "none", width: "100%", height: "auto", verticalAlign: "bottom" }}
      />

      {/* Overlay gradient — always present when text exists */}
      {hasText && (
        <div style={{
          position: "absolute", inset: 0,
          background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.15) 55%, transparent 100%)",
          opacity: hovered ? 1 : 0.7,
          transition: "opacity 0.2s ease",
          pointerEvents: "none",
        }} />
      )}

      {/* Text overlay */}
      {hasText && (
        <div style={{
          position: "absolute",
          left: 16, right: 16, bottom: 16,
          display: "flex", flexDirection: "column", gap: "4px",
          opacity: hovered ? 1 : 0.85,
          transform: hovered ? "translateY(0)" : "translateY(4px)",
          transition: "opacity 0.2s ease, transform 0.2s ease",
        }}>
          {item.title && (
            <p style={{
              margin: 0,
              fontFamily: "Urbanist, sans-serif",
              fontSize: "22px", fontWeight: 700,
              color: "#fff", lineHeight: 1.2,
            }}>
              {item.title}
            </p>
          )}
          {item.description && (
            <p style={{
              margin: 0,
              fontFamily: "Inter, sans-serif",
              fontSize: "12px", fontWeight: 400,
              color: "rgba(255,255,255,0.85)", lineHeight: 1.5,
            }}>
              {item.description}
            </p>
          )}
          {item.tag && (
            <div style={{
              marginTop: "6px",
              display: "inline-flex", alignSelf: "flex-start",
              padding: "3px 10px", borderRadius: "6px",
              border: "1px solid rgba(255,255,255,0.25)",
              backdropFilter: "blur(4px)",
            }}>
              <span style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "11px", fontWeight: 600, color: "#fff",
              }}>
                # {item.tag}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Lightbox ───────────────────────────────────────────────────────────────────
function Lightbox({
  item, onClose, onPrev, onNext, hasPrev, hasNext, isMobile,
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

  const hasText = item.title || item.description || item.tag;

  const navBtn = (onClick: (e: React.MouseEvent) => void, label: string, side: "left" | "right") => (
    <button
      onClick={onClick}
      style={{
        position: "absolute", [side]: isMobile ? "8px" : "-56px",
        top: "50%", transform: "translateY(-50%)",
        background: "rgba(255,255,255,0.12)", border: "none", borderRadius: "50%",
        width: isMobile ? "36px" : "44px", height: isMobile ? "36px" : "44px",
        color: "#fff", fontSize: isMobile ? "18px" : "20px",
        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
        backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)", zIndex: 10,
      }}
    >
      {label}
    </button>
  );

  return (
    <div
      onClick={onClose}
      onTouchStart={e => { touchStartX.current = e.touches[0].clientX; }}
      onTouchEnd={e => {
        if (touchStartX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchStartX.current;
        if (dx > 50 && hasPrev) onPrev();
        if (dx < -50 && hasNext) onNext();
        touchStartX.current = null;
      }}
      style={{
        position: "fixed", inset: 0, zIndex: 1000,
        background: "rgba(0,0,0,0.92)",
        display: "flex",
        alignItems: "center", justifyContent: "center",
        padding: isMobile ? "16px" : "24px",
        animation: "fadeIn 0.15s ease",
      }}
    >
      <style>{`@keyframes fadeIn { from { opacity:0 } to { opacity:1 } }`}</style>

      {/* Card wrapper — constrained size, image + overlay inside */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          position: "relative",
          maxWidth: isMobile ? "100%" : "700px",
          maxHeight: isMobile ? "85vh" : "600px",
          width: "100%",
          borderRadius: isMobile ? "12px" : "16px",
          overflow: "hidden",
          boxShadow: "0 32px 80px rgba(0,0,0,0.7)",
        }}
      >
        {/* Image */}
        <img
          src={src}
          alt={item.alt ?? item.title ?? "inspiration"}
          style={{
            width: "100%",
            height: "100%",
            maxHeight: isMobile ? "85vh" : "600px",
            objectFit: "cover",
            display: "block",
          }}
        />

        {/* Gradient + text overlay */}
        {hasText && (
          <>
            <div style={{
              position: "absolute", inset: 0,
              background: "linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.2) 50%, transparent 100%)",
              pointerEvents: "none",
            }} />

            <div style={{
              position: "absolute",
              left: isMobile ? "16px" : "24px",
              right: isMobile ? "16px" : "24px",
              bottom: isMobile ? "20px" : "28px",
              display: "flex", flexDirection: "column", gap: "6px",
            }}>
              {item.title && (
                <p style={{
                  margin: 0,
                  fontFamily: "Urbanist, sans-serif",
                  fontSize: isMobile ? "22px" : "30px",
                  fontWeight: 800,
                  color: "#fff",
                  lineHeight: 1.1,
                  letterSpacing: "-0.02em",
                }}>
                  {item.title}
                </p>
              )}
              {item.description && (
                <p style={{
                  margin: 0,
                  fontFamily: "Inter, sans-serif",
                  fontSize: "13px",
                  color: "rgba(255,255,255,0.75)",
                  lineHeight: 1.5,
                }}>
                  {item.description}
                </p>
              )}
              {item.tag && (
                <div style={{
                  marginTop: "4px",
                  display: "inline-flex", alignSelf: "flex-start",
                  padding: "3px 10px", borderRadius: "6px",
                  border: "1px solid rgba(255,255,255,0.25)",
                  backdropFilter: "blur(4px)",
                }}>
                  <span style={{
                    fontFamily: "Inter, sans-serif",
                    fontSize: "11px", fontWeight: 600, color: "#fff",
                  }}>
                    # {item.tag}
                  </span>
                </div>
              )}
            </div>
          </>
        )}

        {/* Nav arrows — on mobile they're inside, on desktop outside */}
        {hasPrev && navBtn(e => { e.stopPropagation(); onPrev(); }, "‹", "left")}
        {hasNext && navBtn(e => { e.stopPropagation(); onNext(); }, "›", "right")}
      </div>

      {/* Close — always top-right of screen */}
      <button
        onClick={onClose}
        style={{
          position: "absolute", top: isMobile ? "14px" : "20px", right: isMobile ? "14px" : "20px",
          background: "rgba(255,255,255,0.12)", border: "none", borderRadius: "50%",
          width: isMobile ? "36px" : "40px", height: isMobile ? "36px" : "40px",
          color: "#fff", fontSize: isMobile ? "16px" : "18px",
          cursor: "pointer", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}
      >
        ✕
      </button>

      {isMobile && (hasPrev || hasNext) && (
        <div style={{
          position: "absolute", bottom: "20px", left: "50%", transform: "translateX(-50%)",
          fontSize: "11px", color: "rgba(255,255,255,0.35)",
          letterSpacing: "0.08em", pointerEvents: "none", whiteSpace: "nowrap",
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    api.get<any>("/api/inspiration")
      .then(res => setItems(res.data ?? []))
      .finally(() => setLoading(false));
  }, []);

  const columns = useMasonry(items, cols);

  const openLightbox = (item: InspirationItem) => {
    const idx = items.findIndex(i => i.id === item.id);
    setLightboxIndex(idx);
  };

  return (
    <div style={{ minHeight: "100vh", background: t.bg, paddingBottom: "80px" }}>

      {/* ── Header ── */}
      <div
        ref={topRef}
        style={{
          maxWidth: "680px",
          margin: "0 auto",
          padding: isMobile ? "48px 20px 32px" : "72px 24px 48px",
          textAlign: "center",
        }}
      >
        <h2 className="mx-auto" style={{ lineHeight: 1.03 }}>
          <span style={{ color: t.text, fontSize: "42px", fontWeight: 300, textTransform: "uppercase", transition: "color 0.3s" }}>Nos{" "}</span>
          <span style={{ color: t.text, fontSize: "42px", fontWeight: 600, textTransform: "uppercase", transition: "color 0.3s" }}>{" "}RÉALISATIONS</span>
        </h2>
        <p style={{
          margin: 0, fontSize: isMobile ? "13px" : "15px",
          color: t.muted, lineHeight: 1.6,
          maxWidth: "420px", marginInline: "auto",
        }}>
          Découvrez nos réalisations et laissez-vous inspirer pour votre prochain événement.
        </p>
        <div style={{
          width: "40px", height: "2px",
          background: t.text, margin: "24px auto 0",
          opacity: 0.15, borderRadius: "2px",
        }} />
      </div>

      {/* ── Grid ── */}
      <div style={{
        width: isMobile ? "100%" : "72.91%",
        margin: "0 auto",
        padding: isMobile ? "0 12px" : "0",
        boxSizing: "border-box",
      }}>
        {loading ? (
          <div style={{
            display: "grid",
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gap: isMobile ? "8px" : "12px",
          }}>
            {Array.from({ length: cols * 3 }).map((_, i) => (
              <div key={i} style={{
                borderRadius: isMobile ? "8px" : "12px",
                background: t.bg2,
                paddingBottom: "120%",
                animation: "pulse 1.4s ease-in-out infinite",
              }} />
            ))}
            <style>{`@keyframes pulse { 0%,100%{opacity:.4} 50%{opacity:.8} }`}</style>
          </div>
        ) : items.length === 0 ? (
          <div style={{ textAlign: "center", padding: "80px 24px", color: t.muted, fontSize: "14px" }}>
            Aucune image pour l'instant.
          </div>
        ) : (
          <div style={{
            display: "grid",
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gap: isMobile ? "8px" : "12px",
            alignItems: "start",
          }}>
            {columns.map((col, ci) => (
              <div key={ci}>
                {col.map(item => (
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

      {/* ── Lightbox ── */}
      {lightboxIndex !== null && (
        <Lightbox
          item={items[lightboxIndex]}
          t={t}
          isMobile={isMobile}
          hasPrev={lightboxIndex > 0}
          hasNext={lightboxIndex < items.length - 1}
          onClose={() => setLightboxIndex(null)}
          onPrev={() => setLightboxIndex(i => (i !== null ? i - 1 : i))}
          onNext={() => setLightboxIndex(i => (i !== null ? i + 1 : i))}
        />
      )}
    </div>
  );
}