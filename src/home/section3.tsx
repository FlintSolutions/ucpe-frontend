import { useEffect, useRef } from "react";
import { useTheme } from "../context/ThemeContext";
// import img1 from "../assets/section3/img1.png";
import img1 from "../assets/section3/img1.webp";
// import img2 from "../assets/section3/img2.png";
import img2 from "../assets/section3/img2.webp";
// import img3 from "../assets/section3/img3.png";
import img3 from "../assets/section3/img3.webp";
// import img4 from "../assets/section3/img4.png";
import img4 from "../assets/section3/img4.webp";
// import img5 from "../assets/section3/img5.png";
import img5 from "../assets/section3/img5.webp";

const IMAGES = [img1, img2, img3, img4, img5];
const CARD_W = 327;
const GAP    = 24;
const SPEED  = 0.6;

function AutoCarousel({ fadeColor }: { fadeColor: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const xRef     = useRef(0);
  const rafRef   = useRef<number>(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    // measure one set width after render
    const oneSetW = IMAGES.length * (CARD_W + GAP);

    const tick = () => {
      xRef.current += SPEED;
      if (xRef.current >= oneSetW) xRef.current -= oneSetW;
      track.style.transform = `translateX(-${xRef.current}px)`;
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const doubled = [...IMAGES, ...IMAGES];

  return (
    <div style={{ width: "100%", overflow: "hidden", position: "relative" }}>
      {/* Edge fades */}
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "10%", background: `linear-gradient(90deg, ${fadeColor} 0%, transparent 100%)`, zIndex: 2, pointerEvents: "none" }} />
      <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: "10%", background: `linear-gradient(270deg, ${fadeColor} 0%, transparent 100%)`, zIndex: 2, pointerEvents: "none" }} />

      <div
        ref={trackRef}
        style={{ display: "flex", alignItems: "flex-start", gap: `${GAP}px`, width: "max-content", willChange: "transform" }}
      >
        {doubled.map((src, i) => (
          <img
            key={i}
            src={src}
            alt=""
            width={327}
            height={400}
            loading={i < 5 ? "eager" : "lazy"}
            fetchPriority={i === 0 ? "high" : "low"}
            style={{ width: `${CARD_W}px`, height: "auto", borderRadius: "20px", display: "block", flexShrink: 0 }}
          />
        ))}
      </div>
    </div>
  );
}

const Section3 = () => {
  const { t } = useTheme();

  return (
    <section style={{ width: "100%", backgroundColor: t.bg2, padding: "40px 0 80px", overflow: "hidden", transition: "background-color 0.3s ease" }}>

      {/* ══════ DESKTOP ══════ */}
      <div className="hidden sm:block">
        <div style={{ width: "72.91%", margin: "0 auto", textAlign: "center", marginBottom: "16px", position: "relative" }}>
          <svg width="40" height="40" style={{ position: "absolute", top: "0px", left: 0 }} fill="none">
            <rect x="12" y="12" width="28" height="28" rx="9" fill="#E3177B" />
            <rect width="12" height="12" rx="5" fill="#E3177B" />
          </svg>
          <h2 style={{ margin: 0, lineHeight: 1.03 }}>
            <span style={{ color: t.text, fontSize: "42px", fontFamily: "Urbanist, sans-serif", fontWeight: 300, textTransform: "uppercase", transition: "color 0.3s" }}>À propos</span>
            <span style={{ color: t.text, fontSize: "42px", fontFamily: "Urbanist, sans-serif", fontWeight: 600, textTransform: "uppercase", transition: "color 0.3s" }}>{" "}de nous</span>
          </h2>
        </div>

        <div style={{ width: "72.91%", margin: "0 auto", textAlign: "center", marginBottom: "56px" }}>
          <p style={{ color: t.text, fontSize: "15px", fontFamily: "Inter, sans-serif", fontWeight: 300, lineHeight: "24px", maxWidth: "440px", margin: "0 auto", transition: "color 0.3s" }}>
            Depuis plus de vingt ans, UCPE équipe les plus beaux événements de France et d&apos;Europe. Notre expertise couvre les événements corporate, les mariages prestigieux et les grands festivals.
          </p>
        </div>

        <AutoCarousel fadeColor={t.bg2} />

      </div>

      {/* ══════ MOBILE ══════ */}
      <div className="sm:hidden">
        <div style={{ padding: "0 6% 28px" }}>
          <div style={{ marginBottom: "12px" }}>
            <svg width="28" height="28" fill="none">
              <rect x="8" y="8" width="20" height="20" rx="6" fill="#E3177B" />
              <rect width="8" height="8" rx="3" fill="#E3177B" />
            </svg>
          </div>
          <h2 style={{ margin: "0 0 16px", lineHeight: 1.05 }}>
            <span style={{ color: t.text, fontSize: "36px", fontFamily: "Urbanist, sans-serif", fontWeight: 300, textTransform: "uppercase", display: "inline", transition: "color 0.3s" }}>À propos</span>
            <span style={{ color: t.text, fontSize: "36px", fontFamily: "Urbanist, sans-serif", fontWeight: 600, textTransform: "uppercase", display: "inline", transition: "color 0.3s" }}>{" "}de nous</span>
          </h2>
          <p style={{ color: t.text, fontSize: "14px", fontFamily: "Inter, sans-serif", fontWeight: 300, lineHeight: "21px", margin: 0, transition: "color 0.3s" }}>
            Depuis plus de vingt ans, UCPE équipe les plus beaux événements de France et d&apos;Europe.
          </p>
        </div>

        <AutoCarousel fadeColor={t.bg2} />

      </div>

    </section>
  );
};

export default Section3;