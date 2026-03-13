import { useTheme } from "../context/ThemeContext";
import rose from "../assets/rose.webp";
import mainimg from "../assets/section4/mainimg.webp";

const ACCENT = "#E3177B";

const Section4 = () => {
  const { t } = useTheme();

  return (
    <>
      {/* ─── DESKTOP (≥768px) ─────────────────────────────────────────── */}
      <div className="hidden md:block" style={{
        position: "relative",
        width: "100%",
        background: t.bg,
        height: 996,
        paddingTop: 100,
        overflowX: "hidden",
      }}>
        <img src={rose} alt="" style={{ position: "absolute", top: 20, left: -550, width: 983, height: "auto" }} />

        <div style={{ width: "100%", height: "100%", position: "relative" }}>
          <div>
            <div style={{ width: 653, left: "50%", transform: "translateX(-50%)", top: 37, position: "absolute", textAlign: "center" }}>
              <span style={{ color: t.text, fontSize: 50, fontWeight: 300, textTransform: "uppercase", lineHeight: "51.47px", wordWrap: "break-word" }}>Vingt ans de savoir-faire{" "}</span>
              <span style={{ color: t.text, fontSize: 50, fontWeight: 700, textTransform: "uppercase", lineHeight: "51.47px", wordWrap: "break-word" }}>événementiel</span>
            </div>
            <div style={{ width: 599, left: "50%", transform: "translateX(-50%)", top: 159, position: "absolute", textAlign: "center" }}>
              <span style={{ color: t.text, fontSize: 16, fontWeight: 300, lineHeight: "24px", wordWrap: "break-word" }}>Nous avons équipé plus de{" "}</span>
              <span style={{ color: t.text, fontSize: 16, fontWeight: 700, lineHeight: "24px", wordWrap: "break-word" }}>trois mille événements</span>
              <span style={{ color: t.text, fontSize: 16, fontWeight: 300, lineHeight: "24px", wordWrap: "break-word" }}>{" "}en France et en Europe. Notre inventaire compte plus de dix mille références de matériel professionnel, livré et installé dans toute la région avec une précision sans faille.</span>
            </div>
            <div style={{ width: 45, height: 14, left: "50%", transform: "translateX(-50%)", top: 0, position: "absolute", background: ACCENT, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: 12, fontWeight: 700, textTransform: "uppercase", lineHeight: 1 }}>UCPE</div>
            <img src={mainimg} alt="" style={{ position: "absolute", left: "50%", transform: "translateX(-50%)", top: 280, width: 570.55, height: "auto", borderRadius: 8 }} />
            <svg style={{ position: "absolute", top: "34.5%", left: "28%" }} width="92" height="14" viewBox="0 0 92 14" fill="none"><rect x="77.5" width="14" height="14" rx="3" fill="#E3177B" /><path d="M84.5 8H0" stroke="#E3177B" /></svg>
            <svg style={{ position: "absolute", top: "56%", left: "28%" }} width="344" height="43" viewBox="0 0 344 43" fill="none"><rect x="329.5" width="14" height="14" rx="3" fill="#E3177B" /><path d="M333 12L308.858 36.1421C305.107 39.8929 300.02 42 294.716 42H0" stroke="#E3177B" /></svg>
            <svg style={{ position: "absolute", top: "39%", right: "27.7%" }} width="167" height="14" viewBox="0 0 167 14" fill="none"><rect width="14" height="14" rx="3" fill="#E3177B" /><path d="M8.5 7H166.5" stroke="#E3177B" /></svg>
            <svg style={{ position: "absolute", top: "59%", right: "27.7%" }} width="105" height="50" viewBox="0 0 105 50" fill="none"><rect y="36" width="14" height="14" rx="3" fill="#E3177B" /><path d="M11.5 39.5L44.6421 6.35787C48.3929 2.60714 53.4799 0.5 58.7843 0.5H104.5" stroke="#E3177B" /></svg>
            <div style={{ position: "absolute", top: "34%", left: "25%", color: t.text, fontSize: 16, fontWeight: 300, lineHeight: "24px" }}>Luxe</div>
            <div style={{ position: "absolute", top: "59%", left: "22.5%", color: t.text, fontSize: 16, fontWeight: 300, lineHeight: "24px" }}>Créativité</div>
            <div style={{ position: "absolute", top: "38.1%", right: "22.1%", color: t.text, fontSize: 16, fontWeight: 300, lineHeight: "24px" }}>Perfection</div>
            <div style={{ position: "absolute", top: "57.5%", right: "23.4%", color: t.text, fontSize: 16, fontWeight: 300, lineHeight: "24px" }}>Qualité</div>
          </div>
        </div>

        <img src={rose} alt="" style={{ position: "absolute", bottom: -60, right: -550, width: 983, height: "auto" }} />
      </div>

      {/* ─── MOBILE (<768px) ──────────────────────────────────────────── */}
      <div className="md:hidden" style={{
        position: "relative",
        width: "100%",
        background: t.bg,
        overflowX: "hidden",
      }}>

        {/* ── TOP HALF: text ── */}
        <div style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          paddingTop: 52,
          paddingLeft: 28,
          paddingRight: 28,
          paddingBottom: 40,
          overflow: "hidden",
        }}>
          {/* Rose behind the title */}
          <img src={rose} alt="" style={{ position: "absolute", top: "40%", left: "50%", transform: "translate(-50%, -50%)", width: "190%", height: "auto", opacity: 1, pointerEvents: "none", zIndex: 0 }} />

          {/* UCPE badge */}
          <div style={{ position: "relative", zIndex: 1, background: ACCENT, borderRadius: 6, padding: "3px 10px", color: "white", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 18 }}>
            UCPE
          </div>

          {/* Headline */}
          <div style={{ position: "relative", zIndex: 1, textAlign: "center", marginBottom: 18 }}>
            <span style={{ color: t.text, fontSize: 30, fontWeight: 300, textTransform: "uppercase", lineHeight: "1.1" }}>Vingt ans de savoir-faire{" "}</span>
            <span style={{ color: t.text, fontSize: 30, fontWeight: 700, textTransform: "uppercase", lineHeight: "1.1" }}>événementiel</span>
          </div>

          {/* Accent line */}
          {/* <div style={{ position: "relative", zIndex: 1, width: 40, height: 2, background: ACCENT, borderRadius: 2, marginBottom: 18 }} /> */}

          {/* Description */}
          <div style={{ position: "relative", zIndex: 1, textAlign: "center", maxWidth: 300 }}>
            <span style={{ color: t.text, fontSize: 14, fontWeight: 300, lineHeight: "22px" }}>Nous avons équipé plus de{" "}</span>
            <span style={{ color: t.text, fontSize: 14, fontWeight: 700, lineHeight: "22px" }}>trois mille événements</span>
            <span style={{ color: t.text, fontSize: 14, fontWeight: 300, lineHeight: "22px" }}>{" "}en France et en Europe. Notre inventaire compte plus de dix mille références de matériel professionnel, livré et installé dans toute la région avec une précision sans faille.</span>
          </div>
        </div>

        {/* ── Image block with absolute labels ── */}
        <div style={{ position: "relative", paddingBottom: 80, marginTop: 50 }}>

          {/* Luxe — top left */}
          <div style={{ position: "absolute", top: "-13%", left: "15%", display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
            <span style={{ color: t.text, fontSize: 13, fontWeight: 300 }}>Luxe</span>
            <svg width="14" height="34" viewBox="0 0 14 34" fill="none">
              <rect y="20" width="14" height="14" rx="3" fill={ACCENT} />
              <path d="M7 27V0" stroke={ACCENT} />
            </svg>
          </div>

          {/* Perfection — top right */}
          <div style={{ position: "absolute", top: "-13%", right: "11%", display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
            <span style={{ color: t.text, fontSize: 13, fontWeight: 300 }}>Perfection</span>
            <svg width="14" height="34" viewBox="0 0 14 34" fill="none">
              <rect y="20" width="14" height="14" rx="3" fill={ACCENT} />
              <path d="M7 27V0" stroke={ACCENT} />
            </svg>
          </div>

          {/* Main image */}
          <img src={mainimg} alt="" className="mx-auto" style={{ width: "90%", height: "auto", display: "block" }} />

          {/* Créativité — bottom left */}
          <div style={{ position: "absolute", bottom: "15%", left: "11%", display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
            <svg width="14" height="34" viewBox="0 0 14 34" fill="none">
              <rect width="14" height="14" rx="3" fill={ACCENT} />
              <path d="M7 7V34" stroke={ACCENT} />
            </svg>
            <span style={{ color: t.text, fontSize: 13, fontWeight: 300 }}>Créativité</span>
          </div>

          {/* Qualité — bottom right */}
          <div style={{ position: "absolute", bottom: "15%", right: "13%", display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
            <svg width="14" height="34" viewBox="0 0 14 34" fill="none">
              <rect width="14" height="14" rx="3" fill={ACCENT} />
              <path d="M7 7V34" stroke={ACCENT} />
            </svg>
            <span style={{ color: t.text, fontSize: 13, fontWeight: 300 }}>Qualité</span>
          </div>

        </div>

      </div>
    </>
  );
};

export default Section4;