import { useState, useEffect } from "react";
import { useTheme } from "../context/ThemeContext";

interface AuthModalProps {
    onClose: () => void;
}

type Tab = "login" | "register";

function InputField({
    label,
    type,
    placeholder,
    t,
}: {
    label: string;
    type: string;
    placeholder: string;
    t: ReturnType<typeof useTheme>["t"];
}) {
    return (
        <div style={{ marginBottom: "14px" }}>
            <label
                style={{
                    display: "block",
                    fontSize: "10px",
                    fontWeight: 600,
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                    color: t.muted,
                    marginBottom: "6px",
                    fontFamily: "inherit",
                }}
            >
                {label}
            </label>
            <input
                type={type}
                placeholder={placeholder}
                style={{
                    width: "100%",
                    boxSizing: "border-box",
                    height: "40px",
                    padding: "0 12px",
                    fontSize: "13px",
                    border: `1px solid ${t.line}`,
                    borderRadius: "6px",
                    background: t.bg2,
                    color: t.text,
                    outline: "none",
                    fontFamily: "inherit",
                    transition: "border-color 0.2s",
                }}
                onFocus={(e) => (e.currentTarget.style.borderColor = t.muted)}
                onBlur={(e) => (e.currentTarget.style.borderColor = t.line)}
            />
        </div>
    );
}

export default function AuthModal({ onClose }: AuthModalProps) {
    const { t } = useTheme();
    const [tab, setTab] = useState<Tab>("login");
    const [visible, setVisible] = useState(false);

    // Fade-in on mount
    useEffect(() => {
        const raf = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(raf);
    }, []);

    // Close on Escape
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            // eslint-disable-next-line react-hooks/immutability
            if (e.key === "Escape") handleClose();
        };
        document.addEventListener("keydown", handler);
        return () => document.removeEventListener("keydown", handler);
    }, []);

    // Lock body scroll
    useEffect(() => {
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = ""; };
    }, []);

    function handleClose() {
        setVisible(false);
        setTimeout(onClose, 250);
    }

    const tabStyle = (active: boolean): React.CSSProperties => ({
        flex: 1,
        padding: "14px 0",
        fontSize: "11px",
        fontWeight: 500,
        letterSpacing: "0.1em",
        textTransform: "uppercase",
        cursor: "pointer",
        background: "none",
        border: "none",
        borderBottom: active ? `1.5px solid ${t.text}` : `1px solid ${t.line}`,
        color: active ? t.text : t.muted,
        transition: "all 0.2s",
        fontFamily: "inherit",
    });

    const submitBtn: React.CSSProperties = {
        width: "100%",
        height: "42px",
        background: t.text,
        color: t.bg,
        border: "none",
        borderRadius: "6px",
        fontSize: "11px",
        fontWeight: 600,
        letterSpacing: "0.1em",
        textTransform: "uppercase",
        cursor: "pointer",
        fontFamily: "inherit",
        marginTop: "6px",
        transition: "opacity 0.2s",
    };

    return (
        <>
            {/* Backdrop */}
            <div
                onClick={handleClose}
                style={{
                    position: "fixed",
                    inset: 0,
                    zIndex: 2020,
                    backgroundColor: "rgba(0,0,0,0.55)",
                    transition: "opacity 0.25s",
                    opacity: visible ? 1 : 0,
                }}
            />

            {/* Panel */}
            <div
                style={{
                    position: "fixed",
                    top: "50%",
                    left: "50%",
                    transform: visible
                        ? "translate(-50%, -50%) scale(1)"
                        : "translate(-50%, -48%) scale(0.97)",
                    zIndex: 2021,
                    width: "calc(100% - 40px)",
                    maxWidth: "420px",
                    backgroundColor: t.surface,
                    border: `1px solid ${t.line}`,
                    borderRadius: "10px",
                    overflow: "hidden",
                    transition: "transform 0.25s cubic-bezier(0.23,1,0.32,1), opacity 0.25s",
                    opacity: visible ? 1 : 0,
                }}
            >
                {/* Close button */}
                <button
                    onClick={handleClose}
                    style={{
                        position: "absolute",
                        top: "14px",
                        right: "14px",
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: t.muted,
                        display: "flex",
                        alignItems: "center",
                        padding: "2px",
                        transition: "color 0.2s",
                    }}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = t.text)}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = t.muted)}
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                </button>

                {/* Tabs */}
                <div style={{ display: "flex" }}>
                    <button style={tabStyle(tab === "login")} onClick={() => setTab("login")}>
                        Connexion
                    </button>
                    <button style={tabStyle(tab === "register")} onClick={() => setTab("register")}>
                        Créer un compte
                    </button>
                </div>

                {/* Login */}
                {tab === "login" && (
                    <div style={{ padding: "28px 28px 24px" }}>
                        <p style={{ fontSize: "12px", color: t.muted, margin: "0 0 22px", lineHeight: 1.6 }}>
                            Accédez à votre espace personnel pour gérer vos devis et commandes.
                        </p>

                        <InputField label="Email" type="email" placeholder="votre@email.com" t={t} />
                        <InputField label="Mot de passe" type="password" placeholder="••••••••" t={t} />

                        <div style={{ textAlign: "right", marginBottom: "20px", marginTop: "-6px" }}>
                            <a
                                href="#"
                                style={{ fontSize: "11px", color: t.muted, textDecoration: "none" }}
                                onMouseEnter={(e) => (e.currentTarget.style.color = t.text)}
                                onMouseLeave={(e) => (e.currentTarget.style.color = t.muted)}
                            >
                                Mot de passe oublié ?
                            </a>
                        </div>

                        <button
                            style={submitBtn}
                            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.opacity = "0.85")}
                            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.opacity = "1")}
                        >
                            Se connecter
                        </button>

                        <p style={{ fontSize: "12px", color: t.muted, textAlign: "center", marginTop: "20px", paddingTop: "20px", borderTop: `1px solid ${t.line}`, marginBottom: 0 }}>
                            Pas encore de compte ?{" "}
                            <a
                                href="#"
                                onClick={(e) => { e.preventDefault(); setTab("register"); }}
                                style={{ color: t.text, fontWeight: 500, textDecoration: "none" }}
                            >
                                Créer un compte
                            </a>
                        </p>
                    </div>
                )}

                {/* Register */}
                {tab === "register" && (
                    <div style={{ padding: "28px 28px 24px" }}>
                        <p style={{ fontSize: "12px", color: t.muted, margin: "0 0 22px", lineHeight: 1.6 }}>
                            Créez votre compte pour accéder à nos services de location événementielle.
                        </p>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                            <InputField label="Prénom" type="text" placeholder="Jean" t={t} />
                            <InputField label="Nom" type="text" placeholder="Dupont" t={t} />
                        </div>

                        <InputField label="Email professionnel" type="email" placeholder="votre@email.com" t={t} />
                        <InputField label="Société" type="text" placeholder="Nom de l'entreprise" t={t} />
                        <InputField label="Mot de passe" type="password" placeholder="••••••••" t={t} />

                        <button
                            style={submitBtn}
                            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.opacity = "0.85")}
                            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.opacity = "1")}
                        >
                            Créer mon compte
                        </button>

                        <p style={{ fontSize: "12px", color: t.muted, textAlign: "center", marginTop: "20px", paddingTop: "20px", borderTop: `1px solid ${t.line}`, marginBottom: 0 }}>
                            Déjà inscrit ?{" "}
                            <a

                                href="#"
                                onClick={(e) => { e.preventDefault(); setTab("login"); }}
                                style={{ color: t.text, fontWeight: 500, textDecoration: "none" }}
                            >
                                Se connecter
                            </a>
                        </p>
                    </div>
                )}
            </div >
        </>
    );
}