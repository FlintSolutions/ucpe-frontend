import { useRef, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { api } from "../services/api";

const CARD_WIDTH  = 320;
const CARD_GAP    = 20;
const SIDE_OFFSET = "195px";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const API_URL = (import.meta as any).env?.VITE_API_URL ?? "";

function withBase(src?: string | null): string {
  if (!src) return "";
  if (src.startsWith("http") || src.startsWith("blob:") || src.startsWith("data:")) return src;
  return `${API_URL}${src}`;
}

interface CategoryNode {
  id:          number;
  name:        string;
  slug:        string;
  parentId:    number | null;
  depth:       number;
  image:       string | null;
  description: string | null;
  children:    CategoryNode[];
}

const explorerButtonStyle: React.CSSProperties = {
  padding: "3px 8px",
  background: "transparent",
  border: "1px solid rgba(255,255,255,0.4)",
  borderRadius: "5px",
  color: "white",
  fontSize: "15px",
  fontFamily: "Inter, sans-serif",
  fontWeight: 500,
  cursor: "pointer",
  textDecoration: "none",
  display: "inline-block",
};

function CardBg({ image, name, style }: {
  image: string | null; name: string; style: React.CSSProperties;
}) {
  if (image) {
    return <div style={{ ...style, backgroundImage: `url(${withBase(image)})`, backgroundSize: "cover", backgroundPosition: "center" }} />;
  }
  return (
    <div style={{ ...style, background: "linear-gradient(135deg, #1a1a1a 0%, #2a2a2a 50%, #1a1a1a 100%)" }}>
      <span style={{
        position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: "80px", fontWeight: 800,
        color: "rgba(255,255,255,0.04)", userSelect: "none", pointerEvents: "none", letterSpacing: "-0.05em",
      }}>
        {name.charAt(0).toUpperCase()}
      </span>
    </div>
  );
}

const Section2 = () => {
  const { t } = useTheme();
  const desktopScrollRef = useRef<HTMLDivElement>(null);
  const mobileScrollRef  = useRef<HTMLDivElement>(null);
  const [activeIdx,   setActiveIdx]   = useState(0);
  const [categories,  setCategories]  = useState<CategoryNode[]>([]);
  const [loading,     setLoading]     = useState(true);

  useEffect(() => {
    api.get<{ data: CategoryNode[] }>("/api/categories/tree")
      .then(res => setCategories((res.data ?? []).filter(c => c.depth === 0)))
      .catch(() => setCategories([]))
      .finally(() => setLoading(false));
  }, []);

  const scrollDesktop = (dir: "left" | "right") => {
    const el = desktopScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === "right" ? CARD_WIDTH + CARD_GAP : -(CARD_WIDTH + CARD_GAP), behavior: "smooth" });
  };

  const handleMobileScroll = () => {
    const el = mobileScrollRef.current;
    if (!el) return;
    const cardW = el.offsetWidth * 0.8 + 12;
    const idx   = Math.round((el.scrollLeft - el.offsetWidth * 0.06) / cardW);
    setActiveIdx(Math.max(0, Math.min(idx, categories.length - 1)));
  };

  const heroCard   = categories[0]    ?? null;
  const smallCards = categories.slice(1);

  if (loading) {
    return (
      <section style={{ width: "100%", backgroundColor: t.bg, padding: "0 0 100px", transition: "background-color 0.3s ease" }}>
        <style>{`@keyframes pulse { 0%,100%{opacity:.3} 50%{opacity:.6} }`}</style>
        <div className="hidden sm:block pt-[80px]">
          <div style={{ width: "72.91%", margin: "0 auto" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "10px", marginBottom: "24px" }}>
              <div style={{ width: "40%", height: "42px", borderRadius: "8px", background: t.bg2, animation: "pulse 1.4s ease-in-out infinite" }} />
              <div style={{ width: "28%", height: "16px", borderRadius: "6px", background: t.bg2, animation: "pulse 1.4s ease-in-out infinite", animationDelay: "0.1s" }} />
            </div>
            <div style={{ borderRadius: "20px", height: "220px", background: t.bg2, marginBottom: "16px", animation: "pulse 1.4s ease-in-out infinite", animationDelay: "0.15s" }} />
          </div>
          <div style={{ display: "flex", gap: `${CARD_GAP}px`, paddingLeft: SIDE_OFFSET, paddingRight: SIDE_OFFSET, overflow: "hidden" }}>
            {[0, 1, 2, 3].map(i => (
              <div key={i} style={{ width: `${CARD_WIDTH}px`, flexShrink: 0, borderRadius: "20px", aspectRatio: "1 / 0.58", background: t.bg2, animation: "pulse 1.4s ease-in-out infinite", animationDelay: `${i * 0.08}s` }} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!categories.length) return null;

  return (
    <section style={{ width: "100%", backgroundColor: t.bg, padding: "0px 0 100px", transition: "background-color 0.3s ease" }}>

      {/* ══ MOBILE ══ */}
      <div className="sm:hidden">
        <div style={{ padding: "0 6% 32px" }}>
          <div style={{ marginBottom: "12px" }}>
            <svg width="28" height="28" fill="none">
              <rect x="8" y="8" width="20" height="20" rx="6" fill="#E3177B" />
              <rect width="8" height="8" rx="3" fill="#E3177B" />
            </svg>
          </div>
          <h2 style={{ margin: "0 0 12px", lineHeight: 1.05 }}>
            <span style={{ color: t.text, fontSize: "36px", fontWeight: 600, textTransform: "uppercase", display: "block", transition: "color 0.3s" }}>Équipements</span>
            <span style={{ color: t.text, fontSize: "36px", fontWeight: 300, textTransform: "uppercase", display: "block", transition: "color 0.3s" }}>pour tous les événements</span>
          </h2>
          <p style={{ color: t.muted, fontSize: "14px", fontFamily: "Inter, sans-serif", fontWeight: 300, lineHeight: "21px", margin: 0, maxWidth: "300px", transition: "color 0.3s" }}>
            Parcourez notre inventaire complet et trouvez ce dont vous avez besoin.
          </p>
        </div>

        <div ref={mobileScrollRef} onScroll={handleMobileScroll}
          style={{ display: "flex", overflowX: "auto", scrollSnapType: "x mandatory", scrollPaddingLeft: "6%", paddingLeft: "6%", paddingRight: "6%", boxSizing: "border-box", gap: "12px", scrollbarWidth: "none", msOverflowStyle: "none", WebkitOverflowScrolling: "touch" }}
          className="[&::-webkit-scrollbar]:hidden"
        >
          {categories.map(cat => (
            <div key={cat.id} style={{
              position: "relative", borderRadius: "20px", overflow: "hidden",
              width: "80vw", flexShrink: 0, height: "52vw", minHeight: "220px",
              display: "flex", flexDirection: "column", justifyContent: "space-between",
              scrollSnapAlign: "start",
            }}>
              <CardBg image={cat.image} name={cat.name} style={{ position: "absolute", inset: 0, borderRadius: "20px" }} />
              <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.7) 100%)", pointerEvents: "none", zIndex: 1 }} />
              <div style={{ position: "relative", zIndex: 2, padding: "14px 14px 0" }}>
                <h3 style={{ color: "white", fontSize: "25px", fontWeight: 700, margin: "0 0 3px" }}>{cat.name}</h3>
                {cat.description && (
                  <p style={{ color: "rgba(255,255,255,0.7)", fontSize: "12px", fontFamily: "Inter, sans-serif", lineHeight: "16px", margin: 0, maxWidth: "220px" }}>
                    {cat.description}
                  </p>
                )}
              </div>
              <div style={{ position: "relative", zIndex: 2, padding: "0 14px 14px" }}>
                <Link to={`/products?cat=${cat.slug}`} style={explorerButtonStyle}>Explorer</Link>
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", justifyContent: "center", gap: "6px", marginTop: "16px" }}>
          {categories.map((_, i) => (
            <div key={i} style={{ width: i === activeIdx ? "20px" : "6px", height: "6px", borderRadius: "3px", backgroundColor: i === activeIdx ? t.text : t.line, transition: "width 0.3s ease, background-color 0.3s ease" }} />
          ))}
        </div>
      </div>

      {/* ══ DESKTOP ══ */}
      <div className="hidden sm:block pt-[80px]">

        <div style={{ width: "72.91%", margin: "0 auto" }}>
          <div className="w-[100%]" style={{ textAlign: "center", marginBottom: "16px", position: "relative" }}>
            <svg width="40" height="40" style={{ position: "absolute", top: "0px" }} fill="none">
              <rect x="12" y="12" width="28" height="28" rx="9" fill="#E3177B" />
              <rect width="12" height="12" rx="5" fill="#E3177B" />
            </svg>
            <h2 className="max-w-[60%] mx-auto" style={{ lineHeight: 1.03 }}>
              <span style={{ color: t.text, fontSize: "42px", fontWeight: 600, textTransform: "uppercase", transition: "color 0.3s" }}>Équipements</span>
              <span style={{ color: t.text, fontSize: "42px", fontWeight: 300, textTransform: "uppercase", transition: "color 0.3s" }}>{" "}pour tous les événements</span>
            </h2>
          </div>
          <p style={{ textAlign: "center", color: t.muted, fontSize: "15px", fontFamily: "Inter, sans-serif", fontWeight: 300, maxWidth: "38%", margin: "0 auto 16px", transition: "color 0.3s" }}>
            Parcourez notre inventaire complet et trouvez exactement ce dont vous avez besoin.
          </p>

          {/* Hero card */}
          {heroCard && (
            <div style={{ position: "relative", borderRadius: "20px", overflow: "hidden", marginBottom: "16px", display: "flex", alignItems: "center", height: "220px" }}>
              <CardBg image={heroCard.image} name={heroCard.name} style={{ position: "absolute", inset: 0 }} />
              <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.1) 100%)", border: "1px solid #ffffff21", borderRadius: "20px", pointerEvents: "none" }} />
              <div style={{ position: "relative", zIndex: 2, padding: "48px 60px", maxWidth: "380px" }}>
                <h3 style={{ color: "white", fontSize: "30px", fontWeight: 700, lineHeight: "41.6px", margin: "0 0 8px" }}>{heroCard.name}</h3>
                {heroCard.description && (
                  <p style={{ color: "rgba(255,255,255,0.75)", fontSize: "13px", fontFamily: "Inter, sans-serif", fontWeight: 400, lineHeight: "19px", margin: "0 0 24px", maxWidth: "260px" }}>
                    {heroCard.description}
                  </p>
                )}
                <Link to={`/products?cat=${heroCard.slug}`} style={{ ...explorerButtonStyle, fontSize: "16px", padding: "3px 12px", borderRadius: "6px", lineHeight: "27px" }}>
                  Explorer
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Small cards carousel */}
        {smallCards.length > 0 && (
          <div ref={desktopScrollRef}
            style={{ width: "100%", display: "flex", gap: `${CARD_GAP}px`, overflowX: "auto", scrollSnapType: "x mandatory", scrollPaddingLeft: SIDE_OFFSET, paddingLeft: SIDE_OFFSET, paddingRight: SIDE_OFFSET, boxSizing: "border-box", WebkitOverflowScrolling: "touch", scrollbarWidth: "none", msOverflowStyle: "none" }}
            className="[&::-webkit-scrollbar]:hidden"
          >
            {smallCards.map(cat => (
              <div key={cat.id} style={{
                position: "relative", borderRadius: "20px", overflow: "hidden",
                width: `${CARD_WIDTH}px`, flexShrink: 0, aspectRatio: "1 / 0.58",
                display: "flex", flexDirection: "column", justifyContent: "space-between",
                scrollSnapAlign: "start",
              }}>
                <CardBg image={cat.image} name={cat.name} style={{ position: "absolute", inset: 0 }} />
                <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0) 40%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.6) 100%)", pointerEvents: "none" }} />
                <div style={{ position: "relative", zIndex: 2, padding: "14px 14px 0" }}>
                  <h3  style={{ color: "white", fontSize: "14px", fontWeight: 700, lineHeight: "17px", margin: "0 0 15px" }}>{cat.name}</h3>
                  {cat.description && (
                    <p style={{ color: "rgba(255,255,255,0.65)", fontSize: "11px", fontFamily: "Inter, sans-serif", fontWeight: 400, lineHeight: "14px", margin: 0, maxWidth: "200px",
                      // clamp to 2 lines
                      display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as const, overflow: "hidden",
                    }}>
                      {cat.description}
                    </p>
                  )}
                </div>
                <div style={{ position: "relative", zIndex: 2, padding: "0 14px 14px" }}>
                  <Link to={`/products?cat=${cat.slug}`} style={{ ...explorerButtonStyle, fontSize: "13px", padding: "4px 8px" }}>
                    Explorer
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Nav arrows */}
        {smallCards.length > 0 && (
          <div style={{ width: "72.91%", margin: "0 auto", display: "flex", justifyContent: "center", gap: "8px", marginTop: "32px" }}>
            <button onClick={() => scrollDesktop("left")} style={{ width: "30px", height: "30px", background: "transparent", border: `1px solid ${t.line}`, borderRadius: "5px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="7" height="12" viewBox="0 0 12 20" fill="none"><path d="M10 2L2 10L10 18" stroke={t.text} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <button onClick={() => scrollDesktop("right")} style={{ width: "30px", height: "30px", background: "transparent", border: `1px solid ${t.line}`, borderRadius: "5px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="7" height="12" viewBox="0 0 12 20" fill="none"><path d="M2 2L10 10L2 18" stroke={t.text} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default Section2;