import { useTheme } from "../context/ThemeContext";
import logoDark from "../assets/logodark.webp";
import logoLight from "../assets/logolight.webp";
const Footer = () => {
    const { theme, t } = useTheme();
    const logo = theme === "dark" ? logoDark : logoLight;

    const textStyle = { color: t.text, wordWrap: "break-word" as const };

    return (
        <div style={{ width: "100%", backgroundColor: t.bg }}>
            <div style={{ width: "1108px", margin: "0 auto", padding: "60px 0 40px" }}>

                {/* ── TOP ROW: 4 columns ── */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 48 }}>

                    {/* Col 1 — Logo + description */}
                    <div style={{ width: 450 }}>
                        <img src={logo} alt="UCPE" style={{ width: 127, height: 54, marginBottom: 24, objectFit: "contain" }} />
                        <p style={{ ...textStyle, maxWidth: 315, fontSize: 14, fontWeight: 500, lineHeight: "21px", margin: 0 }}>
                            Nos bureaux et nos ateliers nous permettent d&apos;intervenir sur toute la France.
                        </p>
                    </div>

                    {/* Col 2 — Équipements */}
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        <span style={{ ...textStyle, fontSize: 16, fontWeight: 700, textTransform: "uppercase", lineHeight: "24px" }}>Équipements</span>
                        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                            {["Mobilier", "Écologique", "Technique", "Signalétique & stands", "Tentes et chauffage"].map((item) => (
                                <span key={item} style={{ ...textStyle, fontSize: 12, fontWeight: 500, lineHeight: "18px", cursor: "pointer" }}>{item}</span>
                            ))}
                        </div>
                    </div>

                    {/* Col 3 — Nous suivre */}
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        <span style={{ ...textStyle, fontSize: 16, fontWeight: 700, textTransform: "uppercase", lineHeight: "24px" }}>Nous suivre</span>
                        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                            {[
                                { label: "Facebook", icon: <FacebookIcon color={t.text} /> },
                                { label: "Instagram", icon: <InstagramIcon color={t.text} /> },
                                { label: "X", icon: <XIcon color={t.text} /> },
                                { label: "LinkedIn", icon: <LinkedInIcon color={t.text} /> },
                                { label: "YouTube", icon: <YouTubeIcon color={t.text} /> },
                            ].map(({ label, icon }) => (
                                <div key={label} style={{ display: "flex", alignItems: "center", gap: 12, cursor: "pointer" }}>
                                    {icon}
                                    <span style={{ ...textStyle, fontSize: 12, fontWeight: 500, lineHeight: "18px" }}>{label}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Col 4 — Service client */}
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        <span style={{ ...textStyle, fontSize: 16, fontWeight: 700, textTransform: "uppercase", lineHeight: "24px" }}>Service client</span>
                        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                            <span style={{ ...textStyle, fontSize: 12, fontWeight: 500, lineHeight: "18px", textDecoration: "underline", cursor: "pointer" }}>Groupe sans limites</span>
                            <span style={{ ...textStyle, fontSize: 12, fontWeight: 500, lineHeight: "18px", cursor: "pointer" }}>Souscrire à la newsletter</span>
                        </div>
                    </div>

                </div>


                <div className="mt-32" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                    <span style={{ ...textStyle, fontSize: 12, fontWeight: 500, lineHeight: "18px" }}>
                        © 2026 UCPE. Tous droits réservés.
                    </span>
                    <span style={{ ...textStyle, fontSize: 12, fontWeight: 300, lineHeight: "18px", color: t.muted }}>
                        Réalisé par Flint solutions
                    </span>
                    <div style={{ display: "flex", width: 550, flexShrink: 0, justifyContent: "space-between", gap: 32 }}>
                        {["Politique de confidentialité", "Conditions d'utilisation", "Paramètres des cookies"].map((item) => (
                            <span key={item} style={{ ...textStyle, fontSize: 12, fontWeight: 500, lineHeight: "18px", textDecoration: "underline", cursor: "pointer" }}>{item}</span>
                        ))}
                    </div>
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

const XIcon = ({ color }: { color: string }) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M4 4l16 16M20 4L4 20" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
);

const LinkedInIcon = ({ color }: { color: string }) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="2" y="9" width="4" height="12" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="4" cy="4" r="2" stroke={color} strokeWidth="1.5" />
    </svg>
);

const YouTubeIcon = ({ color }: { color: string }) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46A2.78 2.78 0 0 0 1.46 6.42 29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.95 1.96C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.95-1.96A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58z" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <polygon points="9.75 15.02 15.5 12 9.75 8.98 9.75 15.02" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export default Footer;