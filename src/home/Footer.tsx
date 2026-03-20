import { useTheme } from "../context/ThemeContext";
import { Link } from "react-router-dom";
import logoDark from "../assets/logodark.webp";
import logoLight from "../assets/logolight.webp";

const NAV_ITEMS = [
    { label: "Mobilier & Co",           slug: "mobilier-co" },
    { label: "Écologique",              slug: "ecologique" },
    { label: "Technique",               slug: "technique" },
    { label: "Signalétique & Stands",   slug: "signaletique-stands" },
    { label: "Tentes & Chauffages",     slug: "tentes-chauffages" },
];

const SOCIAL_ITEMS = [
    { label: "Facebook",  href: "https://www.facebook.com/Agenceucpe",                                                icon: (color: string) => <FacebookIcon color={color} />  },
    { label: "Instagram", href: "https://www.instagram.com/agence_ucpe/",                                            icon: (color: string) => <InstagramIcon color={color} /> },
    { label: "YouTube",   href: "https://www.youtube.com/channel/UCiVNSop0t0SGz1i3WWyHLBw?view_as=subscriber",       icon: (color: string) => <YouTubeIcon color={color} />   },
];

const Footer = () => {
    const { theme, t } = useTheme();
    const logo = theme === "dark" ? logoDark : logoLight;

    const textStyle = { color: t.text, wordWrap: "break-word" as const };

    const linkStyle = (extra?: React.CSSProperties): React.CSSProperties => ({
        ...textStyle,
        textDecoration: "none",
        cursor: "pointer",
        ...extra,
    });

    return (
        <div style={{ width: "100%", backgroundColor: t.bg, position: "relative", zIndex: 20 }}>

            {/* ── DESKTOP ── */}
            <div className="hidden md:block" style={{ width: "72.91%",  margin: "0 auto", padding: "60px 0 40px" }}>

                {/* TOP ROW */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 48 }}>

                    {/* Col 1 — Logo + description */}
                    <div style={{ width: 450 }}>
                        <img src={logo} alt="UCPE" style={{ width: 127, height: 54, marginBottom: 24, objectFit: "contain" }} />
                        <p style={{ ...textStyle, fontSize: 14, fontWeight: 500, width: 315, lineHeight: "21px", margin: 0 }}>
                            Nos bureaux et nos ateliers nous permettent d&apos;intervenir sur toute la France.
                        </p>
                    </div>

                    {/* Col 2 — Équipements */}
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        <span style={{ ...textStyle, fontSize: 16, fontWeight: 700, textTransform: "uppercase", lineHeight: "24px" }}>Équipements</span>
                        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                            {NAV_ITEMS.map(({ label, slug }) => (
                                <Link
                                    key={slug}
                                    to={`/products?cat=${slug}`}
                                    style={linkStyle({ fontSize: 12, fontWeight: 500, lineHeight: "18px" })}
                                    onMouseEnter={e => (e.currentTarget.style.opacity = "0.6")}
                                    onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
                                >
                                    {label}
                                </Link>
                            ))}
                        </div>
                    </div>

                    {/* Col 3 — Nous suivre */}
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        <span style={{ ...textStyle, fontSize: 16, fontWeight: 700, textTransform: "uppercase", lineHeight: "24px" }}>Nous suivre</span>
                        <div style={{ display: "flex", flexDirection: "column", gap: 12.5 }}>
                            {SOCIAL_ITEMS.map(({ label, href, icon }) => (
                                <a
                                    key={label}
                                    href={href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{ display: "flex", alignItems: "center", gap: 12, textDecoration: "none" }}
                                    onMouseEnter={e => (e.currentTarget.style.opacity = "0.6")}
                                    onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
                                >
                                    {icon(t.text)}
                                    <span style={{ ...textStyle, fontSize: 12, fontWeight: 500, lineHeight: "18px" }}>{label}</span>
                                </a>
                            ))}
                        </div>
                    </div>

                    {/* Col 4 — Service client */}
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        <span style={{ ...textStyle, fontSize: 16, fontWeight: 700, textTransform: "uppercase", lineHeight: "24px" }}>Service client</span>
                        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                            <a
                                href="https://www.groupesanslimites.com/"
                                target="_blank"
                                rel="noopener noreferrer"
                                style={linkStyle({ fontSize: 12, fontWeight: 500, lineHeight: "18px", textDecoration: "underline" })}
                                onMouseEnter={e => (e.currentTarget.style.opacity = "0.6")}
                                onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
                            >
                                Groupe sans limites
                            </a>
                            {/* <span style={{ ...textStyle, fontSize: 12, fontWeight: 500, lineHeight: "18px", cursor: "pointer" }}>Souscrire à la newsletter</span> */}
                        </div>
                    </div>

                </div>

                {/* BOTTOM ROW */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>

                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        <span style={{ ...textStyle, fontSize: 12, fontWeight: 500, lineHeight: "18px" }}>
                            © 2026 UCPE. Tous droits réservés.
                        </span>
                        {/* <a href="https://flint.ma" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none", fontSize: 12, fontWeight: 500, lineHeight: "18px" }}>
                            <span style={{ color: t.text }}>Réalisé par </span>
                            <span style={{ color: "#E3458F" }}>Flint solutions</span>
                        </a> */}
                    </div>

                    <div style={{ display: "flex", justifyContent: "flex-end" }}>
                        {/* <span>Politique de confidentialité</span> */}
                        {/* <span>Conditions d'utilisation</span> */}
                        {/* <span>Paramètres des cookies</span> */}
                        <Link
                            to="/mentions-legales"
                            style={linkStyle({ fontSize: 12, fontWeight: 500, lineHeight: "18px", textDecoration: "underline" })}
                            onMouseEnter={e => (e.currentTarget.style.opacity = "0.6")}
                            onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
                        >
                            MENTIONS LÉGALES
                        </Link>
                    </div>

                </div>
            </div>

            {/* ── MOBILE ── */}
            <div className="md:hidden" style={{ padding: "32px 24px 28px", backgroundColor: t.bg }}>

                {/* Logo + tagline */}
                <div style={{ marginBottom: 24 }}>
                    <img src={logo} alt="UCPE" style={{ width: 90, height: 36, objectFit: "contain", marginBottom: 14 }} />
                    <p style={{ ...textStyle, fontSize: 13, lineHeight: "1.6", margin: 0, maxWidth: 240, color: t.muted }}>
                        Nos bureaux et ateliers nous permettent d&apos;intervenir sur toute la France.
                    </p>
                </div>

                <div style={{ height: 1, backgroundColor: t.line, marginBottom: 24 }} />

                {/* Nav grid */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginBottom: 24 }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        <span style={{ fontSize: 10, fontWeight: 500, letterSpacing: "0.12em", textTransform: "uppercase", color: t.muted }}>Équipements</span>
                        {NAV_ITEMS.map(({ label, slug }) => (
                            <Link
                                key={slug}
                                to={`/products?cat=${slug}`}
                                style={linkStyle({ fontSize: 13 })}
                                onMouseEnter={e => (e.currentTarget.style.opacity = "0.6")}
                                onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
                            >
                                {label}
                            </Link>
                        ))}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        <span style={{ fontSize: 10, fontWeight: 500, letterSpacing: "0.12em", textTransform: "uppercase", color: t.muted }}>Service client</span>
                        <a
                            href="https://www.groupesanslimites.com/"
                            target="_blank"
                            rel="noopener noreferrer"
                            style={linkStyle({ fontSize: 13, textDecoration: "underline" })}
                            onMouseEnter={e => (e.currentTarget.style.opacity = "0.6")}
                            onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
                        >
                            Groupe sans limites
                        </a>
                        <span style={{ ...textStyle, fontSize: 13, cursor: "pointer" }}>Newsletter</span>
                    </div>
                </div>

                <div style={{ height: 1, backgroundColor: t.line, marginBottom: 24 }} />

                {/* Social icons */}
                <div style={{ marginBottom: 24 }}>
                    <span style={{ fontSize: 10, fontWeight: 500, letterSpacing: "0.12em", textTransform: "uppercase", color: t.muted, display: "block", marginBottom: 14 }}>Nous suivre</span>
                    <div style={{ display: "flex", gap: 12 }}>
                        {SOCIAL_ITEMS.map(({ label, href, icon }) => (
                            <a
                                key={label}
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={label}
                                style={{ width: 36, height: 36, borderRadius: "50%", border: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none" }}
                                onMouseEnter={e => (e.currentTarget.style.opacity = "0.6")}
                                onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
                            >
                                {icon(t.text)}
                            </a>
                        ))}
                    </div>
                </div>

                <div style={{ height: 1, backgroundColor: t.line, marginBottom: 20 }} />

                {/* Copyright */}
                <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 14 }}>
                    <span style={{ fontSize: 13, color: t.muted }}>© 2026 UCPE. Tous droits réservés.</span>
                    {/* <a href="https://flint.ma" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none", fontSize: 13 }}>
                        <span style={{ color: t.muted }}>Réalisé par </span>
                        <span style={{ color: "#E3458F", fontWeight: 500 }}>Flint solutions</span>
                    </a> */}
                </div>

                {/* Legal links */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 20px" }}>
                    {/* <span>Confidentialité</span> */}
                    {/* <span>Conditions d'utilisation</span> */}
                    {/* <span>Cookies</span> */}
                    <Link
                        to="/mentions-legales"
                        style={{ fontSize: 11, color: t.muted, textDecoration: "underline", cursor: "pointer" }}
                        onMouseEnter={e => (e.currentTarget.style.opacity = "0.6")}
                        onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
                    >
                        MENTIONS LÉGALES
                    </Link>
                </div>

            </div>
        </div>
    );
};

// ── Icon components ──────────────────────────────────────────────

const FacebookIcon = ({ color }: { color: string }) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const InstagramIcon = ({ color }: { color: string }) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <rect x="2" y="2" width="20" height="20" rx="5" stroke={color} strokeWidth="1.5" />
        <circle cx="12" cy="12" r="4" stroke={color} strokeWidth="1.5" />
        <circle cx="17.5" cy="6.5" r="1" fill={color} />
    </svg>
);

const YouTubeIcon = ({ color }: { color: string }) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46A2.78 2.78 0 0 0 1.46 6.42 29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.95 1.96C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.95-1.96A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58z" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <polygon points="9.75 15.02 15.5 12 9.75 8.98 9.75 15.02" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export default Footer;