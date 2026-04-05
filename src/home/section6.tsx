import { useTheme } from "../context/ThemeContext";
// import heroCta from "../assets/section6/section6.png";
import heroCta from "../assets/section6/entreprise.webp";
import rose from "../assets/rose.webp";
import { Link } from "react-router-dom";

export default function Section6() {
    const { t } = useTheme();

    return (
        <div style={{ width: "100%", backgroundColor: t.bg }}>

            {/* ══════════════════════════════════════
                DESKTOP
            ══════════════════════════════════════ */}
            <div className="hidden md:block" style={{ width: "72.91%", margin: "0 auto", padding: "60px 0 80px", position: "relative" }}>

                {/* Rose — behind everything, user controls placement */}
                <img
                    src={rose}
                    alt=""
                    aria-hidden
                    style={{
                        position: "absolute",
                        bottom: "-20%",
                        right: "-22.5%",
                        width: "100%",
                        // height: "100%",
                        objectFit: "cover",
                        opacity: 0.75,
                        pointerEvents: "none",
                        zIndex: 0,
                    }}
                />

                {/* Content — above rose (zIndex 1) */}
                <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", gap: 32 }}>
                    <div style={{ marginBottom: "12px" }} className="absolute left-[0%] top-[10px]">
                        <svg width="28" height="28" fill="none">
                            <rect x="8" y="8" width="20" height="20" rx="6" fill="#E3177B" />
                            <rect width="8" height="8" rx="3" fill="#E3177B" />
                        </svg>
                    </div>
                    {/* Text + buttons ABOVE the image */}
                    <div style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 20,
                        textAlign: "center",
                        padding: "0 80px",
                    }}>
                        <h2 style={{
                            margin: 0,
                            fontFamily: "Urbanist, sans-serif",
                            fontSize: "42px",
                            lineHeight: 1.03,
                            textTransform: "uppercase",
                            color: t.text,
                            maxWidth: 900,
                        }}>
                            <span style={{ fontWeight: 300 }}>Parlons de votre </span>
                            <span style={{ fontWeight: 600 }}>événement</span>
                        </h2>
                        <p style={{
                            margin: 0,
                            maxWidth: 520,
                            fontFamily: "Inter, sans-serif",
                            fontSize: "15px",
                            fontWeight: 300,
                            color: t.text,
                            lineHeight: 1.6,
                        }}>
                            Contactez notre équipe pour un devis personnalisé et une consultation sans engagement.
                        </p>
                        <div className="text-[14px]" style={{ display: "flex", gap: "16px", alignItems: "center" }}>
                            <Link to="/contact" className="hero-btn-primary" style={{ textDecoration: "none" , textAlign: "center" }}>Demander un devis</Link>
                            <Link to="/products" className="hero-btn-secondary" style={{ textDecoration: "none" , textAlign: "center" }}>Voir le catalogue</Link>
                        </div>
                    </div>

                    {/* Hero image BELOW text */}
                    <div style={{ borderRadius: 20, overflow: "hidden", width: "100%" }}>
                        <img
                            src={heroCta}
                            alt="Parlons de votre événement"
                            width={1200}
                            height={560}
                            loading="eager"
                            fetchPriority="high"
                            style={{ width: "100%", height: "560px", objectFit: "cover", display: "block" }}
                        />
                    </div>

                </div>
            </div>

            {/* ══════════════════════════════════════
                MOBILE
            ══════════════════════════════════════ */}
            <div className="md:hidden" style={{ padding: "0 0 48px", position: "relative" }}>

                {/* Rose — behind everything */}
                <img
                    src={rose}
                    alt=""
                    aria-hidden
                    width={983}
                    height={983}
                    loading="lazy"
                    style={{
                        position: "absolute",
                        top: 0,
                        right: 0,
                        width: "100%",
                        height: "260px",
                        objectFit: "cover",
                        opacity: 0.5,
                        pointerEvents: "none",
                        zIndex: 0,
                    }}
                />

                {/* Text + buttons above image */}
                <div style={{
                    position: "relative",
                    zIndex: 3,
                    display: "flex",
                    flexDirection: "column",
                    gap: 14,
                    padding: "48px 24px 28px",
                    // textAlign: "center",
                }}>
                    {/* <div  className="">
                        <svg width="28" height="28" fill="none">
                            <rect x="8" y="8" width="20" height="20" rx="6" fill="#E3177B" />
                            <rect width="8" height="8" rx="3" fill="#E3177B" />
                        </svg>
                    </div> */}
                    <h2 style={{
                        margin: 0,
                        fontSize: "36px",
                        fontWeight: 300,
                        textTransform: "uppercase",
                        lineHeight: 1.05,
                        color: t.text,
                    }}>
                        Parlons de votre{" "}
                        <span style={{ fontWeight: 700 }}>événement</span>
                    </h2>
                    <p style={{
                        margin: 0,
                        fontFamily: "Inter, sans-serif",
                        fontSize: "13px",
                        fontWeight: 300,
                        color: t.muted,
                        lineHeight: 1.6,
                        maxWidth: 280,
                    }}>
                        Contactez notre équipe pour un devis personnalisé et une consultation sans engagement.
                    </p>
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px", width: "auto" }}>
                        <Link to="/contact" className="hero-btn-primary" style={{ textDecoration: "none" , textAlign: "center" }}>Demander un devis</Link>
                        <Link to="/products" className="hero-btn-secondary" style={{ textDecoration: "none" , textAlign: "center" }}>Voir le catalogue</Link>
                    </div>
                </div>

                {/* Hero image below text */}
                <div style={{ position: "relative", zIndex: 1, padding: "0 16px" }}>
                    <div style={{ borderRadius: 16, overflow: "hidden" }}>
                        <img
                            src={heroCta}
                            alt="Parlons de votre événement"
                            width={800}
                            height={260}
                            loading="lazy"
                            style={{ width: "100%", height: "260px", objectFit: "cover", display: "block" }}
                        />
                    </div>
                </div>

            </div>

        </div>
    );
}