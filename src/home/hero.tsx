import { useTheme } from "../context/ThemeContext";
// import hero1 from "../assets/HERO/hero1.png";
import hero1 from "../assets/HERO/hero1.webp";
// import hero2 from "../assets/HERO/hero2.png";
import hero2 from "../assets/HERO/hero2.webp";
// import hero3 from "../assets/HERO/hero3.png";
import hero3 from "../assets/HERO/hero3.webp";
// import hero4 from "../assets/HERO/hero4.png";
import hero4 from "../assets/HERO/hero4.webp";
// import hero5 from "../assets/HERO/hero5.png";
import hero5 from "../assets/HERO/hero5.webp";
// import hero6 from "../assets/HERO/hero6.png";
import hero6 from "../assets/HERO/hero6.webp";
// import hero7 from "../assets/HERO/hero7.png";
import hero7 from "../assets/HERO/hero7.webp";
// import hero8 from "../assets/HERO/hero8.png";
import hero8 from "../assets/HERO/hero8.webp";
// import hero9 from "../assets/HERO/hero9.png";
import hero9 from "../assets/HERO/hero9.webp";
// import hero11light from "../assets/HERO/hero11light.png";
import hero11light from "../assets/HERO/hero11light.webp";
// import hero11dark from "../assets/HERO/hero11dark.png";
import hero11dark from "../assets/HERO/hero11dark.webp";
// import hero12 from "../assets/HERO/hero12.png";
import hero12 from "../assets/HERO/hero12.webp";
// import hero13 from "../assets/HERO/hero13.png";
import hero13 from "../assets/HERO/hero13.webp";
// import hero14light from "../assets/HERO/hero14light.png";
import hero14light from "../assets/HERO/hero14light.webp";
// import hero14dark from "../assets/HERO/hero14dark.png";
import hero14dark from "../assets/HERO/hero14dark.webp";
// import hero16 from "../assets/HERO/hero16.png";
import hero16 from "../assets/HERO/hero16.webp";
// import hero17 from "../assets/HERO/hero17.png";
import hero17 from "../assets/HERO/hero17.webp";
// import hero18 from "../assets/HERO/hero18.png";
import hero18 from "../assets/HERO/hero18.webp";
// import hero19 from "../assets/HERO/hero19.png";
import hero19 from "../assets/HERO/hero19.webp";
// import hero20 from "../assets/HERO/hero20.png";
import hero20 from "../assets/HERO/hero20.webp";
// import hero21 from "../assets/HERO/hero21.png";
import hero21 from "../assets/HERO/hero21.webp";
// import hero22 from "../assets/HERO/hero22.png";
import hero22 from "../assets/HERO/hero22.webp";
// import hero23 from "../assets/HERO/hero23.png";
import hero23 from "../assets/HERO/hero23.webp";
// import hero24 from "../assets/HERO/hero24.png";
import hero24 from "../assets/HERO/hero24.webp";
import { Link } from "react-router-dom";

const centerImg: React.CSSProperties = {
  width: "100%",
  height: "auto",
  display: "block",
  marginLeft: "auto",
  marginRight: "auto",
  borderRadius: "20px",
};

const carouselImg: React.CSSProperties = {
  width: "90%",
  height: "auto",
  display: "block",
  marginLeft: "auto",
  marginRight: "auto",
  objectFit: "cover",
  borderRadius: "20px",
  flexShrink: 0,
};

function CarouselUp({ images }: { images: string[] }) {
  const doubled = [...images, ...images, ...images];
  return (
    <div style={{ overflow: "hidden", height: "100%", position: "relative" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: "32px", animation: "scrollUp 22s linear infinite" }}>
        {doubled.map((src, i) => <img key={i} src={src} alt="" width={300} height={400} loading={i < 4 ? "eager" : "lazy"} fetchPriority="high" style={carouselImg} />)}
      </div>
    </div>
  );
}

function CarouselDown({ images }: { images: string[] }) {
  const doubled = [...images, ...images, ...images];
  return (
    <div style={{ overflow: "hidden", height: "100%", position: "relative" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: "32px", animation: "scrollDown 22s linear infinite" }}>
        {doubled.map((src, i) => <img key={i} src={src} alt="" width={300} height={400} loading={i < 4 ? "eager" : "lazy"} fetchPriority="high" style={carouselImg} />)}
      </div>
    </div>
  );
}

function CarouselHorizLeft({ images }: { images: string[] }) {
  const doubled = [...images, ...images];
  return (
    <div style={{ overflow: "hidden", width: "100%", position: "relative" }}>
      <div style={{ display: "flex", flexDirection: "row", gap: "16px", animation: "scrollLeft 18s linear infinite" }}>
        {doubled.map((src, i) => (
          <img key={i} src={src} alt="" width={140} height={140} loading={i < 3 ? "eager" : "lazy"} fetchPriority="high" style={{ height: "140px", width: "auto", borderRadius: "16px", objectFit: "cover", flexShrink: 0, display: "block" }} />
        ))}
      </div>
    </div>
  );
}

function CarouselHorizRight({ images }: { images: string[] }) {
  const doubled = [...images, ...images];
  return (
    <div style={{ overflow: "hidden", width: "100%", position: "relative" }}>
      <div style={{ display: "flex", flexDirection: "row", gap: "16px", animation: "scrollRight 18s linear infinite" }}>
        {doubled.map((src, i) => (
          <img key={i} src={src} alt="" width={140} height={140} loading="lazy" fetchPriority="high" style={{ height: "140px", width: "auto", borderRadius: "16px", objectFit: "cover", flexShrink: 0, display: "block" }} />
        ))}
      </div>
    </div>
  );
}

export default function Hero() {
  const { theme, t } = useTheme();

  // ── Derived values from 5 tokens ──────────────────────────────────────────
  // Primary button  : t.text bg  /  t.bg text  (inverted pair)
  // Secondary button: transparent bg, t.line border, t.text color
  // Social icons    : t.muted, brand color on hover
  // All fades       : t.bg  (same as navbar — seamless bleed)

  return (
    <>
      <style>{`
        @keyframes scrollUp {
          0%   { transform: translateY(0); }
          100% { transform: translateY(-50%); }
        }
        @keyframes scrollDown {
          0%   { transform: translateY(-50%); }
          100% { transform: translateY(0); }
        }
        @keyframes scrollLeft {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes scrollRight {
          0%   { transform: translateX(-50%); }
          100% { transform: translateX(0); }
        }

        .hero-btn-primary {
          padding: 5px 10px;
          background: ${t.text};
          border-radius: 6px;
          border: 1px solid ${t.text};
          color: ${t.bg};
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.25s ease, color 0.25s ease, border-color 0.25s ease, transform 0.2s ease, box-shadow 0.25s ease;
        }
        .hero-btn-primary-sec4 {
          padding: 5px 10px;
          border-radius: 6px;
          border: 1px solid ${t.text};
          color: ${t.text};
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.25s ease, color 0.25s ease, border-color 0.25s ease, transform 0.2s ease, box-shadow 0.25s ease;
        }
        .hero-btn-primary:hover {
          background: transparent;
          border-color: ${t.text};
          color: ${t.text};
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(0,0,0,0.15);
        }
        .hero-btn-primary:active { transform: translateY(0); }

        .hero-btn-secondary {
          padding: 5px 10px;
          background: transparent;
          border-radius: 6px;
          border: 1px solid ${t.line};
          color: ${t.text};
          font-weight: 500;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.25s ease, border-color 0.25s ease, transform 0.2s ease, box-shadow 0.25s ease;
        }
        .hero-btn-secondary-sec4 {
          padding: 5px 10px;
          background: transparent;
          border-radius: 6px;
          color: ${t.text};
          font-weight: 500;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.25s ease, border-color 0.25s ease, transform 0.2s ease, box-shadow 0.25s ease;
        }
        .hero-btn-secondary:hover {
          border-color: ${t.text};
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(0,0,0,0.08);
        }
        .hero-btn-secondary:active { transform: translateY(0); }

        .hero-social {
          display: flex;
          align-items: center;
          justify-content: center;
          color: ${t.muted};
          transition: color 0.2s ease, transform 0.2s ease;
          text-decoration: none;
        }
        .hero-social:hover { transform: translateY(-3px); }
        .hero-social[aria-label="Facebook"]:hover  { color: #1877F2; }
        .hero-social[aria-label="Instagram"]:hover { color: #E1306C; }
        .hero-social[aria-label="LinkedIn"]:hover  { color: #0A66C2; }
        .hero-social[aria-label="YouTube"]:hover   { color: #FF0000; }

        .hero-desktop { display: block; }
        .hero-mobile  { display: none;  }

        @media (max-width: 768px) {
          .hero-desktop { display: none; }
          .hero-mobile  { display: flex; }

          .hero-btn-primary,
          .hero-btn-secondary {
            font-size: 15px;
            padding: 10px 18px;
          }

          .mobile-carousel-wrap { position: relative; }
          .mobile-carousel-wrap::before,
          .mobile-carousel-wrap::after {
            content: "";
            position: absolute;
            top: 0; bottom: 0;
            width: 48px;
            z-index: 2;
            pointer-events: none;
          }
          .mobile-carousel-wrap::before {
            left: 0;
            background: linear-gradient(90deg, ${t.bg}, transparent);
          }
          .mobile-carousel-wrap::after {
            right: 0;
            background: linear-gradient(270deg, ${t.bg}, transparent);
          }
        }
      `}</style>

      <section style={{ width: "100%", backgroundColor: t.bg, position: "relative", overflow: "hidden", paddingTop: "64px", transition: "background-color 0.3s ease" }}>

        {/* ════════ DESKTOP ════════ */}
        <div className="hero-desktop" style={{ width: "100%", position: "relative", height: "680px", minHeight: "700px" }}>
          <div
            className="mt-[-10%]" style={{
              width: "1542px", position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)",
              height: "100%", display: "grid", gridTemplateColumns: "1fr 1fr  2fr  1fr 1fr", gap: "8px",
            }}>
            <CarouselUp images={[hero1, hero2, hero3, hero4]} />
            <CarouselDown images={[hero5, hero6, hero7, hero8]} />
            {/* <CarouselUp images={[hero17, hero18, hero19, hero20]} /> */}

            {/* CENTER */}
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
              {/* Zone 1 */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "32px", padding: "0 8px", alignItems: "start" }}>
                <img src={hero9} alt="" width={400} height={500} loading="eager" fetchPriority="high" style={centerImg} />
                <div style={{ width: "100%", marginLeft: "auto", marginRight: "auto", display: "flex", flexDirection: "column", gap: "32px" }}>
                  <img src={hero13} alt="" width={400} height={300} loading="eager" style={{ width: "100%", height: "auto", display: "block", borderRadius: "20px" }} />
                  <img src={theme === "dark" ? hero14dark : hero14light} alt="" width={400} height={300} loading="lazy" style={{ width: "100%", height: "auto", display: "block", borderRadius: "20px" }} />
                </div>
              </div>

              {/* Zone 2 — text */}
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 48px" }}>
                <h1 style={{ textAlign: "center", margin: "0 0 20px", lineHeight: 1.03 }}>
                  <span style={{
                    color: t.text,
                    fontSize: "42px",
                    fontFamily: "Urbanist, sans-serif",
                    fontWeight: 200,
                    textTransform: "uppercase",
                    display: "inline",
                    transition: "color 0.3s",
                    letterSpacing: "0.04em",
                  }}>
                    Location de
                  </span>{" "}
                  <span style={{
                    color: t.text,
                    fontSize: "42px",
                    fontFamily: "Urbanist, sans-serif",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    display: "inline",
                    transition: "color 0.3s",
                    letterSpacing: "0.01em",
                  }}>
                    matériel événementiel
                  </span>
                </h1>
                <p style={{ textAlign: "center", margin: "0 0 28px", maxWidth: "440px", lineHeight: 1.5 }}>
                  <span style={{ color: t.muted, fontSize: "15px", fontFamily: "Inter, sans-serif", fontWeight: 300, transition: "color 0.3s" }}>
                    Mobilier, son, lumière et structures pour tous{" "}
                  </span>
                  <span style={{ color: t.text, fontSize: "15px", fontFamily: "Inter, sans-serif", fontWeight: 700, transition: "color 0.3s" }}>
                    vos événements
                  </span>
                  <span style={{ color: t.muted, fontSize: "15px", fontFamily: "Inter, sans-serif", fontWeight: 300, transition: "color 0.3s" }}>
                    . Nous équipons les plus grands événements d&apos;Europe avec fiabilité et expertise.
                  </span>
                </p>
                <div className="text-[14px]" style={{ display: "flex", gap: "16px", alignItems: "center" }}>
                  <Link to="/contact" className="hero-btn-primary" style={{ textDecoration: "none" }}>Demander un devis</Link>
                  <Link to="/products" className="hero-btn-secondary" style={{ textDecoration: "none" }}>Voir le catalogue</Link>
                </div>
                {/* <div style={{ display: "flex", alignItems: "center", gap: "16px", marginTop: "32px" }}>
                  <a href="#" className="hero-social" aria-label="Facebook"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></svg></a>
                  <a href="#" className="hero-social" aria-label="Instagram"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" /></svg></a>
                  <a href="#" className="hero-social" aria-label="LinkedIn"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" /><rect x="2" y="9" width="4" height="12" /><circle cx="4" cy="4" r="2" /></svg></a>
                  <a href="#" className="hero-social" aria-label="YouTube"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46a2.78 2.78 0 0 0-1.95 1.96A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58A2.78 2.78 0 0 0 3.41 19.54C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.95-1.96A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58z" /><polygon points="9.75 15.02 15.5 12 9.75 8.98 9.75 15.02" fill="currentColor" stroke="none" /></svg></a>
                </div> */}
              </div>

              {/* Zone 3 */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "32px", padding: "0 8px", alignItems: "start" }}>
                <div style={{ width: "100%", marginLeft: "auto", marginRight: "auto", display: "flex", flexDirection: "column", gap: "32px" }}>
                  <img src={theme === "dark" ? hero11dark : hero11light} alt="" style={{ width: "100%", height: "auto", display: "block", borderRadius: "20px" }} />
                  <img src={hero12} alt="" width={400} height={300} loading="lazy" style={{ width: "100%", height: "auto", display: "block", borderRadius: "20px" }} />
                </div>
                <img src={hero16} alt="" width={400} height={500} loading="lazy" style={centerImg} />
              </div>
            </div>
            {/* <CarouselDown images={[hero5, hero6, hero7, hero8]} /> */}
            <CarouselUp images={[hero17, hero18, hero19, hero20]} />
            <CarouselDown images={[hero21, hero22, hero23, hero24]} />
          </div>

          {/* Desktop gradient overlays — all use t.bg to match navbar */}
          <div style={{ position: "absolute", top: -64, left: 0, right: 0, height: "200px", background: `linear-gradient(180deg,  ${t.bg} 0%, transparent 100%)`, pointerEvents: "none", zIndex: 20, transition: "background 0.3s" }} />
          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: "200px", background: `linear-gradient(0deg,   ${t.bg} 0%, transparent 100%)`, pointerEvents: "none", zIndex: 20, transition: "background 0.3s" }} />
          {/* <div style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: "80px", background: `linear-gradient(90deg,  ${t.bg} 0%, transparent 100%)`, pointerEvents: "none", zIndex: 20, transition: "background 0.3s" }} />
          <div style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: "80px", background: `linear-gradient(270deg, ${t.bg} 0%, transparent 100%)`, pointerEvents: "none", zIndex: 20, transition: "background 0.3s" }} /> */}
        </div>

        {/* ════════ MOBILE ════════ */}
        <div className="hero-mobile mt-[-7%]" style={{ flexDirection: "column", alignItems: "stretch", width: "100%", minHeight: "100vh", paddingBottom: "48px", position: "relative" }}>
          {/* Top fade */}
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "120px", background: `linear-gradient(180deg, ${t.bg} 0%, transparent 100%)`, pointerEvents: "none", zIndex: 10, transition: "background 0.3s" }} />

          {/* TOP carousel */}
          <div className="mobile-carousel-wrap" style={{ marginTop: "24px" }}>
            <CarouselHorizLeft images={[hero1, hero2, hero3, hero4, hero5, hero6, hero7, hero8, hero9]} />
          </div>

          {/* Text zone */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "40px 24px 32px" }}>
            <h1 style={{ textAlign: "center", margin: "0 0 16px", lineHeight: 1.05 }}>
              <span style={{ color: t.text, fontSize: "31px", fontWeight: 300, textTransform: "uppercase", display: "inline", transition: "color 0.3s" }}>
                Location de
              </span>{" "}
              <span style={{ color: t.text, fontSize: "31px", fontWeight: 700, textTransform: "uppercase", display: "inline", transition: "color 0.3s" }}>
                matériel événementiel
              </span>
            </h1>
            <p style={{ textAlign: "center", margin: "0 0 28px", maxWidth: "340px", lineHeight: 1.6 }}>
              <span style={{ color: t.muted, fontSize: "15px", fontFamily: "Inter, sans-serif", fontWeight: 300, transition: "color 0.3s" }}>
                Mobilier, son, lumière et structures pour tous{" "}
              </span>
              <span style={{ color: t.text, fontSize: "15px", fontFamily: "Inter, sans-serif", fontWeight: 700, transition: "color 0.3s" }}>
                vos événements
              </span>
              <span style={{ color: t.muted, fontSize: "15px", fontFamily: "Inter, sans-serif", fontWeight: 300, transition: "color 0.3s" }}>
                . Nous équipons les plus grands événements d&apos;Europe.
              </span>
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", width: "100%", maxWidth: "320px" }}>
              <Link to="/contact" className="hero-btn-primary" style={{ width: "100%", textAlign: "center", textDecoration: "none", display: "block" }}>Demander un devis</Link>
              <Link to="/products" className="hero-btn-secondary" style={{ width: "100%", textAlign: "center", textDecoration: "none", display: "block" }}>Voir le catalogue</Link>
            </div>
            {/* <div style={{ display: "flex", alignItems: "center", gap: "20px", marginTop: "28px" }}>
              <a href="#" className="hero-social" aria-label="Facebook"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></svg></a>
              <a href="#" className="hero-social" aria-label="Instagram"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" /></svg></a>
              <a href="#" className="hero-social" aria-label="LinkedIn"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" /><rect x="2" y="9" width="4" height="12" /><circle cx="4" cy="4" r="2" /></svg></a>
              <a href="#" className="hero-social" aria-label="YouTube"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46a2.78 2.78 0 0 0-1.95 1.96A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58A2.78 2.78 0 0 0 3.41 19.54C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.95-1.96A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58z" /><polygon points="9.75 15.02 15.5 12 9.75 8.98 9.75 15.02" fill="currentColor" stroke="none" /></svg></a>
            </div> */}
          </div>

          {/* BOTTOM carousel */}
          <div className="mobile-carousel-wrap">
            <CarouselHorizRight images={[hero12, hero13, hero16, hero17, hero18, hero19, hero20, hero21, hero22]} />
          </div>

          {/* Bottom fade */}
          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: "120px", background: `linear-gradient(0deg, ${t.bg} 0%, transparent 100%)`, pointerEvents: "none", zIndex: 10, transition: "background 0.3s" }} />
        </div>

      </section>
    </>
  );
}