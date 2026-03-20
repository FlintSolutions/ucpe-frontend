import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import img1 from "../assets/section2/img1.webp";
import img2 from "../assets/section2/img2.webp";
import img3 from "../assets/section2/img3.webp";
import img4 from "../assets/section2/img4.webp";
import img5 from "../assets/section2/img5.webp";

const CARD_WIDTH = 320;
const CARD_GAP = 20;
const SIDE_OFFSET = "195px";

const allCards = [
  { title: "Mobilier & Co", description: "Scène, son, vidéo, informatique, éclairage & effet, structure.", img: img1, to: "/products?cat=mobilier-co" },
  { title: "Technique", description: "Scène, son, vidéo, informatique, éclairage & effet, structure.", img: img2, to: "/products?cat=technique" },
  { title: "Signalétique & stands", description: "Scène, son, vidéo, informatique, éclairage & effet, structure.", img: img3, to: "/products?cat=signaletique-stands" },
  { title: "Tentes & Chauffage", description: "Scène, son, vidéo, informatique, éclairage & effet, structure.", img: img4, to: "/products?cat=tentes-chauffages" },
  { title: "Écologique", description: "Gamme recyclée, gamme bois, gamme récup', gamme recyclable.", img: img5, to: "/products?cat=ecologique" },
];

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

const Section2 = () => {
  const { t } = useTheme();
  const desktopScrollRef = useRef<HTMLDivElement>(null);
  const mobileScrollRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const scrollDesktop = (dir: "left" | "right") => {
    const el = desktopScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === "right" ? CARD_WIDTH + CARD_GAP : -(CARD_WIDTH + CARD_GAP), behavior: "smooth" });
  };

  const handleMobileScroll = () => {
    const el = mobileScrollRef.current;
    if (!el) return;
    const cardW = el.offsetWidth * 0.8 + 12;
    const idx = Math.round((el.scrollLeft - el.offsetWidth * 0.06) / cardW);
    setActiveIdx(Math.max(0, Math.min(idx, allCards.length - 1)));
  };

  const smallCards = allCards.slice(1);

  return (
    <section style={{ width: "100%", backgroundColor: t.bg, padding: "0px 0 100px", transition: "background-color 0.3s ease" }}>

      {/* ══════════════════════════════════════════
          MOBILE LAYOUT  — display:block below sm
      ══════════════════════════════════════════ */}
      <div className="sm:hidden">

        {/* Mobile heading */}
        <div style={{ padding: "0 6% 32px" }}>
          <div style={{ marginBottom: "12px" }}>
            <svg width="28" height="28" fill="none">
              <rect x="8" y="8" width="20" height="20" rx="6" fill="#E3177B" />
              <rect width="8" height="8" rx="3" fill="#E3177B" />
            </svg>
          </div>
          <h2 style={{ margin: "0 0 12px", lineHeight: 1.05 }}>
            <span style={{ color: t.text, fontSize: "36px", fontWeight: 600, textTransform: "uppercase", fontFamily: "Urbanist, sans-serif", display: "block", transition: "color 0.3s" }}>Équipements</span>
            <span style={{ color: t.text, fontSize: "36px", fontWeight: 300, textTransform: "uppercase", fontFamily: "Urbanist, sans-serif", display: "block", transition: "color 0.3s" }}>pour tous les événements</span>
          </h2>
          <p style={{ color: t.muted, fontSize: "14px", fontFamily: "Inter, sans-serif", fontWeight: 300, lineHeight: "21px", margin: 0, maxWidth: "300px", transition: "color 0.3s" }}>
            Parcourez notre inventaire complet et trouvez ce dont vous avez besoin.
          </p>
        </div>

        {/* Mobile carousel */}
        <div
          ref={mobileScrollRef}
          onScroll={handleMobileScroll}
          style={{
            display: "flex",
            overflowX: "auto",
            scrollSnapType: "x mandatory",
            scrollPaddingLeft: "6%",
            paddingLeft: "6%",
            paddingRight: "6%",
            boxSizing: "border-box",
            gap: "12px",
            scrollbarWidth: "none",
            msOverflowStyle: "none",
            WebkitOverflowScrolling: "touch",
          }}
          className="[&::-webkit-scrollbar]:hidden"
        >
          {allCards.map((card, i) => (
            <div key={i} style={{
              position: "relative", borderRadius: "20px", overflow: "hidden",
              width: "80vw", flexShrink: 0, height: "52vw", minHeight: "220px",
              display: "flex", flexDirection: "column", justifyContent: "space-between",
              backgroundImage: `url(${card.img})`, backgroundSize: "cover", backgroundPosition: "center",
              scrollSnapAlign: "start",
            }}>
              <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.7) 100%)", pointerEvents: "none" }} />
              <div style={{ position: "relative", zIndex: 2, padding: "14px 14px 0" }}>
                <h3 style={{ color: "white", fontSize: "25px", fontFamily: "Urbanist, sans-serif", fontWeight: 700, margin: "0 0 3px" }}>{card.title}</h3>
                <p style={{ color: "rgba(255,255,255,0.7)", fontSize: "13px", fontFamily: "Inter, sans-serif", lineHeight: "13px", margin: 0, maxWidth: "200px" }}>{card.description}</p>
              </div>
              <div style={{ position: "relative", zIndex: 2, padding: "0 14px 14px" }}>
                <Link to={card.to} style={explorerButtonStyle}>Explorer</Link>
              </div>
            </div>
          ))}
        </div>

        {/* Mobile dots */}
        <div style={{ display: "flex", justifyContent: "center", gap: "6px", marginTop: "16px" }}>
          {allCards.map((_, i) => (
            <div key={i} style={{
              width: i === activeIdx ? "20px" : "6px", height: "6px", borderRadius: "3px",
              backgroundColor: i === activeIdx ? t.text : t.line,
              transition: "width 0.3s ease, background-color 0.3s ease",
            }} />
          ))}
        </div>

      </div>

      {/* ══════════════════════════════════════════
          DESKTOP LAYOUT  — display:block at sm+
      ══════════════════════════════════════════ */}
      <div className="hidden sm:block pt-[80px]">

        {/* Desktop heading + large card */}
        <div style={{ width: "72.91%", margin: "0 auto" }}>
          <div className="w-[100%]" style={{ textAlign: "center", marginBottom: "16px", position: "relative" }}>
            <svg width="40" height="40" style={{ position: "absolute", top: "0px" }} fill="none">
              <rect x="12" y="12" width="28" height="28" rx="9" fill="#E3177B" />
              <rect width="12" height="12" rx="5" fill="#E3177B" />
            </svg>
            <h2 className="max-w-[60%] mx-auto" style={{ lineHeight: 1.03 }}>
              <span style={{ color: t.text, fontSize: "42px", fontWeight: 600, textTransform: "uppercase", fontFamily: "Urbanist, sans-serif", transition: "color 0.3s" }}>Équipements</span>
              <span style={{ color: t.text, fontSize: "42px", fontWeight: 300, textTransform: "uppercase", fontFamily: "Urbanist, sans-serif", transition: "color 0.3s" }}>{" "}pour tous les événements</span>
            </h2>
          </div>
          <p style={{ textAlign: "center", color: t.muted, fontSize: "15px", fontFamily: "Inter, sans-serif", fontWeight: 300, maxWidth: "38%", margin: "0 auto 16px", transition: "color 0.3s" }}>
            Parcourez notre inventaire complet et trouvez exactement ce dont vous avez besoin.
          </p>

          {/* Large card — Mobilier */}
          <div style={{ position: "relative", borderRadius: "20px", overflow: "hidden", marginBottom: "16px", display: "flex", alignItems: "center", height: "220px", backgroundImage: `url(${img1})`, backgroundSize: "cover", backgroundPosition: "center" }}>
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.1) 100%)", border: "1px solid #ffffff21", borderRadius: "20px", pointerEvents: "none" }} />
            <div style={{ position: "relative", zIndex: 2, padding: "48px 60px", maxWidth: "340px" }}>
              <h3 style={{ color: "white", fontSize: "30px", fontFamily: "Urbanist, sans-serif", fontWeight: 700, lineHeight: "41.6px", margin: "0 0 12px" }}>Mobilier</h3>
              <p style={{ color: "rgba(255,255,255,0.8)", fontSize: "12px", fontFamily: "Inter, sans-serif", fontWeight: 400, lineHeight: "18px", margin: "0 0 40px", maxWidth: "227px" }}>Scène, son, vidéo, informatique, éclairage &amp; effet, structure.</p>
              <Link
                to="/products?cat=mobilier-co"
                style={{ ...explorerButtonStyle, fontSize: "16px", padding: "3px 12px", borderRadius: "6px", lineHeight: "27px" }}
              >
                Explorer
              </Link>
            </div>
          </div>
        </div>

        {/* Desktop small cards carousel */}
        <div
          ref={desktopScrollRef}
          style={{
            width: "100%",
            display: "flex",
            gap: `${CARD_GAP}px`,
            overflowX: "auto",
            scrollSnapType: "x mandatory",
            scrollPaddingLeft: SIDE_OFFSET,
            paddingLeft: SIDE_OFFSET,
            paddingRight: SIDE_OFFSET,
            boxSizing: "border-box",
            WebkitOverflowScrolling: "touch",
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
          className="[&::-webkit-scrollbar]:hidden"
        >
          {smallCards.map((card, i) => (
            <div
              key={i}
              style={{
                position: "relative",
                borderRadius: "20px",
                overflow: "hidden",
                width: `${CARD_WIDTH}px`,
                height: "auto",
                aspectRatio: "1 / 0.58",
                flexShrink: 0,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                backgroundImage: `url(${card.img})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                scrollSnapAlign: "start",
              }}
            >
              <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0) 40%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.6) 100%)", pointerEvents: "none" }} />
              <div style={{ position: "relative", zIndex: 2, padding: "14px 14px 0" }}>
                <h3 style={{ color: "white", fontSize: "14px", fontFamily: "Urbanist, sans-serif", fontWeight: 700, lineHeight: "17px", margin: "3px 0 3px" }}>{card.title}</h3>
                <p className="max-w-[200px] mt-4" style={{ color: "rgba(255,255,255,0.75)", fontSize: "12px", fontFamily: "Inter, sans-serif", fontWeight: 400, lineHeight: "13px" }}>{card.description}</p>
              </div>
              <div style={{ position: "relative", zIndex: 2, padding: "0 14px 14px" }}>
                <Link
                  to={card.to}
                  style={{ ...explorerButtonStyle, fontSize: "13px", padding: "4px 8px" }}
                >
                  Explorer
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop nav arrows */}
        <div style={{ width: "72.91%", margin: "0 auto", display: "flex", justifyContent: "center", gap: "8px", marginTop: "32px" }}>
          <button onClick={() => scrollDesktop("left")} style={{ width: "30px", height: "30px", background: "transparent", border: `1px solid ${t.line}`, borderRadius: "5px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="7" height="12" viewBox="0 0 12 20" fill="none"><path d="M10 2L2 10L10 18" stroke={t.text} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <button onClick={() => scrollDesktop("right")} style={{ width: "30px", height: "30px", background: "transparent", border: `1px solid ${t.line}`, borderRadius: "5px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="7" height="12" viewBox="0 0 12 20" fill="none"><path d="M2 2L10 10L2 18" stroke={t.text} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>

      </div>

    </section>
  );
};

export default Section2;