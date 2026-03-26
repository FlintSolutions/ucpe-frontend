import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";

const NAV = [
    {
        to: "/dashboard/profile",
        label: "Mon profil",
        icon: (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
            </svg>
        ),
    },
    {
        to: "/dashboard/devis",
        label: "Mes demandes de devis",
        icon: (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
        ),
    },
    {
        to: "/dashboard/favoris",
        label: "Mes favoris",
        icon: (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
        ),
    },
];

const NAVBAR_HEIGHT = 80;
const SIDEBAR_WIDTH = 240;
const MOBILE_BREAKPOINT = 768;

function useIsMobile() {
    const [v, setV] = useState(() => window.innerWidth < MOBILE_BREAKPOINT);
    useEffect(() => {
        const fn = () => setV(window.innerWidth < MOBILE_BREAKPOINT);
        window.addEventListener("resize", fn);
        return () => window.removeEventListener("resize", fn);
    }, []);
    return v;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { t } = useTheme();
    const { user, loading } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const isMobile = useIsMobile();

    useEffect(() => {
        if (!loading && (!user || user.role === "admin")) {
            navigate("/", { replace: true });
        }
    }, [user, loading, navigate]);

    if (loading || !user || user.role === "admin") return null;

    return (
        <div style={{ width: "100%", backgroundColor: t.bg, paddingTop: `${NAVBAR_HEIGHT}px` }}>

            <style>{`
                .sidebar-scroll::-webkit-scrollbar { display: none; }
                .mobile-tabs::-webkit-scrollbar { display: none; }
            `}</style>

            {/* ══════════════════════════════════════
                MOBILE
            ══════════════════════════════════════ */}
            {isMobile && (
                <>
                    {/* Horizontal tab bar */}
                    <div style={{
                        position: "sticky",
                        top: `${NAVBAR_HEIGHT}px`,
                        zIndex: 30,
                        backgroundColor: t.bg,
                        borderBottom: `1px solid ${t.line}`,
                    }}>
                        <div
                            className="mobile-tabs"
                            style={{
                                display: "flex",
                                overflowX: "auto",
                                scrollbarWidth: "none",
                                msOverflowStyle: "none",
                                padding: "0 16px",
                                gap: "4px",
                            } as React.CSSProperties}
                        >
                            {NAV.map(({ to, label, icon }) => {
                                const active = location.pathname === to;
                                return (
                                    <Link
                                        key={to}
                                        to={to}
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "7px",
                                            padding: "14px 12px",
                                            whiteSpace: "nowrap",
                                            flexShrink: 0,
                                            fontSize: "13px",
                                            fontWeight: active ? 500 : 400,
                                            color: active ? t.text : t.muted,
                                            textDecoration: "none",
                                            fontFamily: "inherit",
                                            letterSpacing: "0.01em",
                                            borderBottom: `2px solid ${active ? t.text : "transparent"}`,
                                            transition: "color 0.15s, border-color 0.15s",
                                            boxSizing: "border-box",
                                        }}
                                    >
                                        <span style={{ color: active ? t.text : t.muted, flexShrink: 0, display: "flex" }}>
                                            {icon}
                                        </span>
                                        {label}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>

                    {/* Mobile page content */}
                    <div>{children}</div>
                </>
            )}

            {/* ══════════════════════════════════════
                DESKTOP — sidebar + main
            ══════════════════════════════════════ */}
            {!isMobile && (
                <div style={{
                    width: "72.91%",
                    margin: "0 auto",
                    display: "flex",
                    alignItems: "stretch",
                    position: "sticky",
                    top: `${NAVBAR_HEIGHT}px`,
                    // height: `calc(100vh - ${NAVBAR_HEIGHT}px)`,
                    height: "700px",
                    overflow: "hidden",
                }}>
                    {/* Sidebar */}
                    <aside
                        style={{
                            width: `${SIDEBAR_WIDTH}px`,
                            flexShrink: 0,
                            backgroundColor: t.bg,
                            height: "100%",
                            overflowY: "hidden",
                        }}
                    >
                        <nav style={{ padding: "24px 12px 16px" }}>
                            <p style={{
                                fontSize: "11px",
                                fontWeight: 600,
                                letterSpacing: "0.12em",
                                textTransform: "uppercase",
                                color: t.muted,
                                padding: "0 8px",
                                marginBottom: "8px",
                                marginTop: "4px",
                                fontFamily: "inherit",
                            }}>
                                Espace client
                            </p>
                            {NAV.map(({ to, label, icon }) => {
                                const active = location.pathname === to;
                                return (
                                    <Link
                                        key={to}
                                        to={to}
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "10px",
                                            padding: "9px 10px",
                                            borderRadius: "8px",
                                            marginBottom: "2px",
                                            fontSize: "14px",
                                            fontWeight: active ? 500 : 400,
                                            color: active ? t.text : t.muted,
                                            textDecoration: "none",
                                            fontFamily: "inherit",
                                            background: active ? t.bg2 : "transparent",
                                            transition: "background 0.15s, color 0.15s",
                                            letterSpacing: "0.01em",
                                        }}
                                        onMouseEnter={e => {
                                            if (!active) (e.currentTarget as HTMLElement).style.background = t.bg2;
                                        }}
                                        onMouseLeave={e => {
                                            if (!active) (e.currentTarget as HTMLElement).style.background = "transparent";
                                        }}
                                    >
                                        <span style={{ color: active ? t.text : t.muted, flexShrink: 0 }}>{icon}</span>
                                        {label}
                                    </Link>
                                );
                            })}
                        </nav>
                    </aside>

                    {/* Main — children manage their own scroll */}
                    <main style={{
                        flex: 1,
                        minWidth: 0,
                        backgroundColor: t.bg,
                        height: "100%",
                        overflow: "hidden",
                    }}>
                        {children}
                    </main>
                </div>
            )}

        </div>
    );
}