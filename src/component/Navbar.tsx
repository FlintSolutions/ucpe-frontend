import { useState, useRef, useEffect } from "react";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { api } from "../services/api";
import logoDark from "../assets/logodark.webp";
import logoLight from "../assets/logolight.webp";
import { Link, useNavigate } from "react-router-dom";

interface CatLeaf {
    id: number;
    name: string;
    slug: string;
    children?: CatLeaf[];
}

// ── Title Case helper ─────────────────────────────────────────────────────────
function toTitleCase(str: string): string {
    return str.replace(/\S+/g, (word) =>
        word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    );
}

const CartIcon = ({ color }: { color: string }) => (
    <svg width="17" height="16" viewBox="0 0 17 16" fill="none">
        <path d="M13.6 12.8C12.6565 12.8 11.9 13.512 11.9 14.4C11.9 14.8243 12.0791 15.2313 12.3979 15.5314C12.7167 15.8314 13.1491 16 13.6 16C14.0509 16 14.4833 15.8314 14.8021 15.5314C15.1209 15.2313 15.3 14.8243 15.3 14.4C15.3 13.9757 15.1209 13.5687 14.8021 13.2686C14.4833 12.9686 14.0509 12.8 13.6 12.8ZM0 0V1.6H1.7L4.76 7.672L3.604 9.632C3.4765 9.856 3.4 10.12 3.4 10.4C3.4 10.8243 3.57911 11.2313 3.89792 11.5314C4.21673 11.8314 4.64913 12 5.1 12H15.3V10.4H5.457C5.40064 10.4 5.34659 10.3789 5.30674 10.3414C5.26689 10.3039 5.2445 10.253 5.2445 10.2C5.2445 10.16 5.253 10.128 5.27 10.104L6.035 8.8H12.3675C13.005 8.8 13.566 8.464 13.855 7.976L16.898 2.8C16.9575 2.672 17 2.536 17 2.4C17 2.18783 16.9104 1.98434 16.751 1.83431C16.5916 1.68429 16.3754 1.6 16.15 1.6H3.5785L2.7795 0M5.1 12.8C4.1565 12.8 3.4 13.512 3.4 14.4C3.4 14.8243 3.57911 15.2313 3.89792 15.5314C4.21673 15.8314 4.64913 16 5.1 16C5.55087 16 5.98327 15.8314 6.30208 15.5314C6.62089 15.2313 6.8 14.8243 6.8 14.4C6.8 13.9757 6.62089 13.5687 6.30208 13.2686C5.98327 12.9686 5.55087 12.8 5.1 12.8Z" fill={color} />
    </svg>
);

const UserIcon = ({ color }: { color: string }) => (
    <svg width="14" height="16" viewBox="0 0 14 16" fill="none">
        <path d="M13.79 11.4773C12.9248 10.5488 11.8748 9.8078 10.7062 9.30098C9.53761 8.79416 8.27571 8.53251 7 8.53251C5.72429 8.53251 4.46239 8.79416 3.2938 9.30098C2.12521 9.8078 1.07523 10.5488 0.21 11.4773C0.0759798 11.6234 0.00118747 11.8133 0 12.0107V15.2107C0.00283147 15.421 0.0891757 15.6217 0.240342 15.7695C0.391507 15.9172 0.595332 16 0.807692 16H13.1923C13.4065 16 13.612 15.9157 13.7634 15.7657C13.9149 15.6157 14 15.4122 14 15.2V12C13.9962 11.8063 13.9216 11.6206 13.79 11.4773Z" fill={color} />
        <path d="M7 7.46667C9.08169 7.46667 10.7692 5.7952 10.7692 3.73333C10.7692 1.67147 9.08169 0 7 0C4.91831 0 3.23077 1.67147 3.23077 3.73333C3.23077 5.7952 4.91831 7.46667 7 7.46667Z" fill={color} />
    </svg>
);

const ChevronDownIcon = () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="6 9 12 15 18 9" />
    </svg>
);

const SunIcon = () => (
    <svg height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="5" />
        <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
        <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
);

const MoonIcon = () => (
    <svg height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
);

// ── MegaMenu — horizontal scrollable columns ──────────────────────────────────
function MegaMenu({ cat, visible }: { cat: CatLeaf; visible: boolean }) {
    const { t } = useTheme();
    const subs = cat.children ?? [];
    const scrollRef = useRef<HTMLDivElement>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    const checkScroll = () => {
        const el = scrollRef.current;
        if (!el) return;
        setCanScrollLeft(el.scrollLeft > 4);
        setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    };

    useEffect(() => {
        const el = scrollRef.current;
        if (!el) return;
        const id = setTimeout(checkScroll, 30);
        el.addEventListener("scroll", checkScroll, { passive: true });
        const ro = new ResizeObserver(checkScroll);
        ro.observe(el);
        return () => { clearTimeout(id); el.removeEventListener("scroll", checkScroll); ro.disconnect(); };
    }, [visible, subs.length]);

    useEffect(() => {
        if (visible && scrollRef.current) scrollRef.current.scrollLeft = 0;
    }, [visible, cat.id]);

    const scroll = (dir: "left" | "right") => {
        const el = scrollRef.current;
        if (!el) return;
        const step = window.innerWidth * 0.7291 / 6;
        el.scrollBy({ left: dir === "left" ? -step : step, behavior: "smooth" });
    };

    if (subs.length === 0) return null;

    return (
        <div
            style={{
                position: "fixed",
                left: 0,
                right: 0,
                top: "56px",
                zIndex: 2002,
                backgroundColor: t.surface,
                borderTop: `1px solid ${t.line}`,
                boxShadow: "0 8px 32px rgba(0,0,0,0.08)",
                opacity: visible ? 1 : 0,
                pointerEvents: visible ? "auto" : "none",
                transition: "opacity 0.18s ease",
            }}
        >
            <style>{`
                .mega-scroll::-webkit-scrollbar { height: 3px; }
                .mega-scroll::-webkit-scrollbar-track { background: transparent; }
                .mega-scroll::-webkit-scrollbar-thumb { background: ${t.line}; border-radius: 99px; }
                .mega-scroll::-webkit-scrollbar-thumb:hover { background: ${t.muted}; }
                .mega-scroll { scrollbar-width: thin; scrollbar-color: ${t.line} transparent; }
            `}</style>

            <div style={{ position: "relative" }}>

                {canScrollLeft && (
                    <>
                        <div style={{ position: "absolute", left: 0, top: 0, bottom: "3px", width: "72px", background: `linear-gradient(to right, ${t.surface} 40%, transparent)`, zIndex: 2, pointerEvents: "none" }} />
                        <button
                            onClick={() => scroll("left")}
                            style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-60%)", zIndex: 3, background: t.bg, border: `1px solid ${t.line}`, borderRadius: "50%", width: "42px", height: "42px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: t.text, boxShadow: "0 2px 8px rgba(0,0,0,0.08)" }}
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="15 18 9 12 15 6" /></svg>
                        </button>
                    </>
                )}

                <div
                    ref={scrollRef}
                    className="mega-scroll"
                    style={{
                        width: "72.91%",
                        margin: "0 auto",
                        display: "flex",
                        overflowX: "auto",
                        padding: "28px 0 24px",
                        alignItems: "flex-start",
                    }}
                >
                    {subs.map((sub, i) => (
                        <div
                            key={sub.id}
                            style={{
                                flexShrink: 0,
                                width: "calc(72.91vw / 6)",
                                boxSizing: "border-box" as const,
                                paddingLeft: i > 0 ? "24px" : "0",
                                paddingRight: i < subs.length - 1 ? "24px" : "0",
                                borderRight: i < subs.length - 1 ? `1px solid ${t.line}` : "none",
                            }}
                        >
                            {/* Sub heading */}
                            <Link
                                to={`/products?cat=${sub.slug}`}
                                style={{
                                    display: "block",
                                    marginBottom: "12px",
                                    paddingBottom: "10px",
                                    borderBottom: `1px solid ${t.line}`,
                                    fontSize: "11px",
                                    fontWeight: 700,
                                    letterSpacing: "0.12em",
                                    textTransform: "uppercase",
                                    color: t.text,
                                    textDecoration: "none",
                                    transition: "color 0.15s",
                                    whiteSpace: "nowrap",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                }}
                                onMouseEnter={e => (e.currentTarget.style.color = t.muted)}
                                onMouseLeave={e => (e.currentTarget.style.color = t.text)}
                            >
                                {sub.name}
                            </Link>

                            {/* Leaf links */}
                            {(sub.children ?? []).length > 0 && (
                                <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: "7px" }}>
                                    {(sub.children ?? []).map(leaf => (
                                        <li key={leaf.id}>
                                            <Link
                                                to={`/products?cat=${leaf.slug}`}
                                                style={{ fontSize: "12px", color: t.muted, textDecoration: "none", transition: "color 0.15s", display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}
                                                onMouseEnter={e => (e.currentTarget.style.color = t.text)}
                                                onMouseLeave={e => (e.currentTarget.style.color = t.muted)}
                                            >
                                                {leaf.name}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    ))}
                </div>

                {canScrollRight && (
                    <>
                        <div style={{ position: "absolute", right: 0, top: 0, bottom: "3px", width: "72px", background: `linear-gradient(to left, ${t.surface} 40%, transparent)`, zIndex: 2, pointerEvents: "none" }} />
                        <button
                            onClick={() => scroll("right")}
                            style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-60%)", zIndex: 3, background: t.bg, border: `1px solid ${t.line}`, borderRadius: "50%", width: "42px", height: "42px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: t.text, boxShadow: "0 2px 8px rgba(0,0,0,0.08)" }}
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="9 18 15 12 9 6" /></svg>
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}

function ThemeToggle() {
    const { theme, toggleTheme, t } = useTheme();
    return (
        <button
            onClick={toggleTheme}
            style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center", width: "24px", height: "24px", background: "none", border: "none", padding: 0, color: t.muted, cursor: "pointer", flexShrink: 0, transition: "color 0.2s" }}
            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = t.text)}
            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = t.muted)}
        >
            <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", transition: "opacity 0.35s, transform 0.35s", opacity: theme === "dark" ? 1 : 0, transform: theme === "dark" ? "scale(1) rotate(0deg)" : "scale(0.5) rotate(30deg)", pointerEvents: "none" }}>
                <MoonIcon />
            </span>
            <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", transition: "opacity 0.35s, transform 0.35s", opacity: theme === "light" ? 1 : 0, transform: theme === "light" ? "scale(1) rotate(0deg)" : "scale(0.5) rotate(-30deg)", pointerEvents: "none" }}>
                <SunIcon />
            </span>
        </button>
    );
}

function Hamburger({ open, onClick }: { open: boolean; onClick: () => void }) {
    const { t } = useTheme();
    return (
        <button onClick={onClick} aria-label="Toggle menu"
            style={{ background: "none", border: "none", cursor: "pointer", padding: "4px", display: "flex", flexDirection: "column", alignItems: "flex-end", justifyContent: "center", gap: "5px", width: "32px", height: "32px" }}>
            {[0, 1, 2].map((i) => (
                <span key={i} style={{
                    display: "block", height: "1px",
                    width: i === 1 ? "12px" : "20px",
                    backgroundColor: t.text, borderRadius: "1px",
                    transition: "all 0.35s cubic-bezier(0.23, 1, 0.32, 1)",
                    transformOrigin: "center",
                    opacity: open && i === 1 ? 0 : 1,
                    transform: open && i === 0 ? "translateY(6px) rotate(45deg)" : open && i === 2 ? "translateY(-6px) rotate(-45deg)" : "none",
                }} />
            ))}
        </button>
    );
}

function UserDropdown() {
    const { t } = useTheme();
    const { user, logout } = useAuth();
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handler(e: MouseEvent) {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        }
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    async function handleLogout() {
        await logout();
        setOpen(false);
    }

    const initials = `${user!.firstName[0]}${user!.lastName[0]}`.toUpperCase();

    return (
        <div ref={ref} style={{ position: "relative" }}>
            <button
                onClick={() => setOpen(o => !o)}
                style={{ width: "28px", height: "28px", borderRadius: "50%", background: t.surface, border: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: "10px", fontWeight: 600, color: t.text, fontFamily: "inherit", letterSpacing: "0.04em", transition: "border-color 0.2s" }}
                onMouseEnter={e => ((e.currentTarget as HTMLElement).style.borderColor = t.muted)}
                onMouseLeave={e => ((e.currentTarget as HTMLElement).style.borderColor = t.line)}
            >
                {initials}
            </button>

            {open && (
                <div style={{ position: "absolute", top: "calc(100% + 10px)", right: 0, width: "210px", background: t.surface, border: `1px solid ${t.line}`, borderRadius: "10px", overflow: "hidden", zIndex: 3000, boxShadow: "0 8px 24px rgba(0,0,0,0.10)" }}>
                    <div style={{ padding: "14px 16px 12px", borderBottom: `1px solid ${t.line}` }}>
                        <p style={{ margin: 0, fontSize: "12px", fontWeight: 600, color: t.text, fontFamily: "inherit" }}>{user!.firstName} {user!.lastName}</p>
                        <p style={{ margin: "2px 0 0", fontSize: "10px", color: t.muted, fontFamily: "inherit" }}>{user!.email}</p>
                        {user!.role === "admin" && (
                            <span style={{ display: "inline-block", marginTop: "6px", fontSize: "9px", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: t.surface, background: t.text, borderRadius: "4px", padding: "2px 6px", fontFamily: "inherit" }}>Admin</span>
                        )}
                    </div>
                    <div style={{ padding: "6px 0" }}>
                        {user!.role === "admin" && (
                            <Link to="/admin" onClick={() => setOpen(false)} style={mStyle(t)} onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = t.bg2)} onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = "transparent")}>
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></svg>
                                Dashboard admin
                            </Link>
                        )}
                        <Link to="/dashboard/profile" onClick={() => setOpen(false)} style={mStyle(t)} onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = t.bg2)} onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = "transparent")}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                            Mon profil
                        </Link>
                        <Link to="/dashboard/devis" onClick={() => setOpen(false)} style={mStyle(t)} onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = t.bg2)} onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = "transparent")}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
                            Mes demandes de devis
                        </Link>
                        <Link to="/dashboard/favoris" onClick={() => setOpen(false)} style={mStyle(t)} onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = t.bg2)} onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = "transparent")}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>
                            Mes favoris
                        </Link>
                    </div>
                    <div style={{ borderTop: `1px solid ${t.line}`, padding: "6px 0" }}>
                        <button onClick={handleLogout} style={{ ...mStyle(t), width: "100%", border: "none", cursor: "pointer", color: "#a32d2d" }} onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = t.bg2)} onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = "transparent")}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
                            Se déconnecter
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

function mStyle(t: ReturnType<typeof useTheme>["t"]): React.CSSProperties {
    return { display: "flex", alignItems: "center", gap: "10px", padding: "9px 16px", fontSize: "11px", fontWeight: 500, color: t.text, textDecoration: "none", fontFamily: "inherit", background: "transparent", transition: "background 0.15s", letterSpacing: "0.01em" };
}

const STATIC_LINKS = [
    { label: "Projet & Réalisation", to: "/inspiration" },
    { label: "Contact",     to: "/contact"     },
    { label: "Blog",     to: "/blog"     },
];

function MobileMenu({ open, onClose, cats }: { open: boolean; onClose: () => void; cats: CatLeaf[] }) {
    const { theme, t } = useTheme();
    const { user, logout } = useAuth();
    const { itemCount } = useCart();
    const navigate = useNavigate();
    const [openIdx, setOpenIdx] = useState<number | null>(null);
    const [openSubIds, setOpenSubIds] = useState<Set<number>>(new Set());

    useEffect(() => {
        document.body.style.overflow = open ? "hidden" : "";
        if (!open) { setTimeout(() => { setOpenIdx(null); setOpenSubIds(new Set()); }, 400); }
        return () => { document.body.style.overflow = ""; };
    }, [open]);

    const logo = theme === "dark" ? logoDark : logoLight;

    async function handleLogout() {
        await logout();
        onClose();
        navigate("/");
    }

    function toggleSub(id: number) {
        setOpenSubIds(prev => {
            const next = new Set(prev);
            // eslint-disable-next-line @typescript-eslint/no-unused-expressions
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    }

    return (
        <>
            <style>{`
                @keyframes mobileMenuIn  { from { opacity:0; transform:scale(0.97) translateY(-8px); } to { opacity:1; transform:scale(1) translateY(0); } }
                @keyframes mobileMenuOut { from { opacity:1; transform:scale(1) translateY(0); } to { opacity:0; transform:scale(0.97) translateY(-8px); } }
            `}</style>

            <div style={{ position: "fixed", inset: 0, zIndex: 50, backgroundColor: t.bg, display: "flex", flexDirection: "column", animation: open ? "mobileMenuIn 0.35s cubic-bezier(0.23,1,0.32,1) both" : "mobileMenuOut 0.3s cubic-bezier(0.23,1,0.32,1) both", pointerEvents: open ? "auto" : "none" }}>

                {/* Top bar */}
                <div style={{ height: "56px", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 6%", borderBottom: `1px solid ${t.line}` }}>
                    <Link to="/" onClick={onClose} style={{ lineHeight: 0 }}>
                        <img src={logo} alt="logo" width={130} height={26} style={{ height: "26px", width: "auto" }} />
                    </Link>
                    <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                        <ThemeToggle />
                        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", padding: 0, color: t.muted, display: "flex", alignItems: "center", justifyContent: "center", width: "28px", height: "28px" }}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                        </button>
                    </div>
                </div>

                {/* Scrollable body */}
                <div style={{ flex: 1, overflowY: "auto", overscrollBehavior: "contain" }}>
                    <div style={{ padding: "6px 6% 0" }}>

                        {cats.map((root, i) => {
                            const isOpen = openIdx === i;
                            const subs = root.children ?? [];
                            return (
                                <div key={root.id}>
                                    <button
                                        onClick={() => setOpenIdx(isOpen ? null : i)}
                                        style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "15px 0", background: "none", border: "none", cursor: "pointer", borderBottom: `1px solid ${isOpen ? "transparent" : t.line}` }}
                                    >
                                        {/* ✅ FIXED: removed textTransform uppercase, added toTitleCase */}
                                        <span style={{ fontSize: "13px", fontWeight: 500, letterSpacing: "0.05em", fontFamily: "inherit", color: isOpen ? t.text : t.muted, transition: "color 0.2s" }}>
                                            {toTitleCase(root.name)}
                                        </span>
                                        <span style={{ color: t.muted, display: "flex", alignItems: "center", transition: "transform 0.25s", transform: isOpen ? "rotate(45deg)" : "rotate(0deg)" }}>
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                                        </span>
                                    </button>

                                    <div style={{ overflow: "hidden", maxHeight: isOpen ? "2000px" : "0px", transition: "max-height 0.4s cubic-bezier(0.23,1,0.32,1)", borderBottom: isOpen ? `1px solid ${t.line}` : "none" }}>
                                        <div style={{ padding: "4px 0 16px" }}>
                                            {subs.map(sub => {
                                                const leaves = sub.children ?? [];
                                                const subIsOpen = openSubIds.has(sub.id);
                                                return (
                                                    <div key={sub.id} style={{ marginBottom: "2px" }}>
                                                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                                            <Link
                                                                to={`/products?cat=${sub.slug}`}
                                                                onClick={onClose}
                                                                style={{ flex: 1, padding: "8px 0 6px", fontSize: "11px", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: t.text, textDecoration: "none", fontFamily: "inherit" }}
                                                            >
                                                                {sub.name}
                                                            </Link>
                                                            {leaves.length > 0 && (
                                                                <button onClick={() => toggleSub(sub.id)} style={{ background: "none", border: "none", cursor: "pointer", color: t.muted, padding: "4px", display: "flex", alignItems: "center", transition: "transform 0.2s", transform: subIsOpen ? "rotate(45deg)" : "rotate(0deg)" }}>
                                                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                                                                </button>
                                                            )}
                                                        </div>
                                                        {leaves.length > 0 && (
                                                            <div style={{ overflow: "hidden", maxHeight: subIsOpen ? "800px" : "0px", transition: "max-height 0.3s cubic-bezier(0.23,1,0.32,1)" }}>
                                                                <div style={{ display: "flex", flexWrap: "wrap", paddingBottom: "6px" }}>
                                                                    {leaves.map((leaf, li) => (
                                                                        <span key={leaf.id} style={{ display: "flex", alignItems: "center" }}>
                                                                            <Link to={`/products?cat=${leaf.slug}`} onClick={onClose} style={{ fontSize: "12px", color: t.muted, textDecoration: "none", fontFamily: "inherit" }}
                                                                                onMouseEnter={e => { e.currentTarget.style.color = t.text; }}
                                                                                onMouseLeave={e => { e.currentTarget.style.color = t.muted; }}
                                                                            >
                                                                                {leaf.name}
                                                                            </Link>
                                                                            {li < leaves.length - 1 && <span style={{ margin: "0 8px", color: t.line, fontSize: "10px" }}>·</span>}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}

                        {STATIC_LINKS.map(({ label, to }) => (
                            <div key={label} style={{ borderBottom: `1px solid ${t.line}` }}>
                                <Link
                                    to={to}
                                    onClick={onClose}
                                    style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "15px 0", textDecoration: "none", fontFamily: "inherit", fontSize: "13px", fontWeight: 500, letterSpacing: "0.05em", color: t.muted }}
                                >
                                    {label}
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
                                </Link>
                            </div>
                        ))}

                        {user && (
                            <div style={{ borderBottom: `1px solid ${t.line}` }}>
                                <button onClick={handleLogout} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "15px 0", background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: "13px", fontWeight: 500, letterSpacing: "0.05em", color: "#a32d2d" }}>
                                    Se déconnecter
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a32d2d" strokeWidth="1.5" strokeLinecap="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Bottom bar */}
                <div style={{ flexShrink: 0, borderTop: `1px solid ${t.line}`, backgroundColor: t.surface }}>
                    {user ? (
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 6%", width: "100%" }}>
                            <Link to="/dashboard/profile" onClick={onClose} style={{ display: "flex", alignItems: "center", minWidth: 0, flex: 1, textDecoration: "none", color: "inherit" }}>
                                <div style={{ width: "34px", height: "34px", borderRadius: "50%", background: t.bg2, border: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: 600, color: t.text, flexShrink: 0, letterSpacing: "0.04em" }}>
                                    {user.firstName[0]}{user.lastName[0]}
                                </div>
                                <div style={{ marginLeft: "12px", minWidth: 0 }}>
                                    <p style={{ margin: 0, fontSize: "12px", fontWeight: 600, color: t.text, fontFamily: "inherit", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                        {user.firstName} {user.lastName}
                                    </p>
                                    <p style={{ margin: "1px 0 0", fontSize: "10px", color: t.muted, fontFamily: "inherit", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                        {user.email}
                                    </p>
                                </div>
                            </Link>
                            <div style={{ display: "flex", alignItems: "center", marginLeft: "16px", flexShrink: 0 }}>
                                <Link to="/dashboard/favoris" onClick={onClose} style={{ color: t.muted, display: "flex", alignItems: "center", transition: "color 0.15s" }}
                                    onMouseEnter={e => (e.currentTarget.style.color = t.text)}
                                    onMouseLeave={e => (e.currentTarget.style.color = t.muted)}>
                                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                                    </svg>
                                </Link>
                                <Link to="/cart" onClick={onClose} style={{ position: "relative", color: t.muted, display: "flex", alignItems: "center", marginLeft: "16px", transition: "color 0.15s" }}
                                    onMouseEnter={e => (e.currentTarget.style.color = t.text)}
                                    onMouseLeave={e => (e.currentTarget.style.color = t.muted)}>
                                    <CartIcon color="currentColor" />
                                    {itemCount > 0 && (
                                        <span style={{ position: "absolute", top: "-4px", right: "-4px", width: "18px", height: "18px", borderRadius: "50%", background: "#e53535", color: "#fff", fontSize: "9px", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                            {itemCount}
                                        </span>
                                    )}
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <div style={{ display: "flex" }}>
                            <Link to="/login" onClick={onClose} style={{ flex: "0 0 50%", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", padding: "18px 0", fontSize: "11px", fontWeight: 500, letterSpacing: "0.06em", textTransform: "uppercase", color: t.muted, textDecoration: "none", fontFamily: "inherit", borderRight: `1px solid ${t.line}`, transition: "color 0.15s" }}
                                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = t.text; }}
                                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = t.muted; }}>
                                <UserIcon color="currentColor" /> Se connecter
                            </Link>
                            <Link to="/cart" onClick={onClose} style={{ flex: "0 0 50%", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", padding: "18px 0", fontSize: "11px", fontWeight: 500, letterSpacing: "0.06em", textTransform: "uppercase", color: t.muted, textDecoration: "none", fontFamily: "inherit", transition: "color 0.15s", position: "relative" }}
                                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = t.text; }}
                                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = t.muted; }}>
                                <CartIcon color="currentColor" />
                                <span>Panier</span>
                                {itemCount > 0 && (
                                    <span style={{ position: "absolute", top: "8px", right: "8px", width: "16px", height: "16px", borderRadius: "50%", background: "#e53535", color: "#fff", fontSize: "8px", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                        {itemCount}
                                    </span>
                                )}
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

export default function Navbar() {
    const { theme, t } = useTheme();
    const { user } = useAuth();
    const { itemCount } = useCart();
    const navigate = useNavigate();

    const [cats, setCats] = useState<CatLeaf[]>([]);
    const [activeIndex, setActiveIndex] = useState<number | null>(null);
    const [mobileOpen, setMobileOpen] = useState(false);
    const navRef = useRef<HTMLDivElement>(null);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        api.get<{ success: boolean; data: CatLeaf[] }>("/api/categories/tree")
            .then(res => setCats(res.data ?? []))
            .catch(() => {});
    }, []);

    const enter = (i: number) => { if (timerRef.current) clearTimeout(timerRef.current); setActiveIndex(i); };
    const leave = () => { timerRef.current = setTimeout(() => setActiveIndex(null), 150); };

    useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);
    useEffect(() => {
        const h = (e: MouseEvent) => { if (navRef.current && !navRef.current.contains(e.target as Node)) setActiveIndex(null); };
        document.addEventListener("mousedown", h);
        return () => document.removeEventListener("mousedown", h);
    }, []);

    const logo = theme === "dark" ? logoDark : logoLight;

    return (
        <>
            {activeIndex !== null && (
                <div className="fixed inset-0 z-40 hidden lg:block" style={{ top: "56px" }} onClick={() => setActiveIndex(null)} />
            )}

            <MobileMenu open={mobileOpen} onClose={() => setMobileOpen(false)} cats={cats} />

            <nav ref={navRef} className="fixed top-0 left-0 right-0 z-50"
                style={{ backgroundColor: t.bg, transition: "background-color 0.3s ease" }}>

                {/* Desktop */}
                <div className="hidden lg:flex items-center justify-between"
                    style={{ width: "72.91%",  margin: "0 auto", height: "56px" }}>

                    <Link to="/" style={{ lineHeight: 0 }}>
                        <img src={logo} alt="logo" width={130} height={28} style={{ height: "28px", width: "auto" }} />
                    </Link>

                    <div className="flex items-center gap-1">
                        {cats.map((cat, i) => (
                            <div key={cat.id} onMouseEnter={() => enter(i)} onMouseLeave={leave}>
                                <button
                                    className="flex items-center gap-1.5 px-1 py-2 font-medium transition-colors"
                                    style={{ fontSize: "12px", color: activeIndex === i ? t.muted : t.text, background: "none", border: "none", cursor: "pointer" }}
                                >
                                    {/* ✅ FIXED: toTitleCase applied to desktop nav category names */}
                                    {toTitleCase(cat.name)}
                                    <span style={{ display: "inline-flex", transition: "transform 0.2s", transform: activeIndex === i ? "rotate(180deg)" : "rotate(0deg)" }}>
                                        <ChevronDownIcon />
                                    </span>
                                </button>
                                <MegaMenu cat={cat} visible={activeIndex === i} />
                            </div>
                        ))}

                        {STATIC_LINKS.map(({ label, to }) => (
                            <Link key={label} to={to} className="px-1 py-2 font-medium transition-colors"
                                style={{ fontSize: "12px", color: t.text, textDecoration: "none" }}
                                onMouseEnter={e => (e.currentTarget.style.color = t.muted)}
                                onMouseLeave={e => (e.currentTarget.style.color = t.text)}>
                                {label}
                            </Link>
                        ))}
                    </div>

                    <div className="flex items-center gap-4 -mr-4">
                        {user ? <UserDropdown /> : (
                            <Link to="/login" style={{ color: t.text, display: "flex", transition: "color 0.2s" }}
                                onMouseEnter={e => (e.currentTarget.style.color = t.muted)}
                                onMouseLeave={e => (e.currentTarget.style.color = t.text)}>
                                <UserIcon color="currentColor" />
                            </Link>
                        )}
                        <button
                            onClick={() => navigate('/cart')}
                            style={{ color: t.text, background: "none", border: "none", cursor: "pointer", display: "flex", transition: "color 0.2s", position: "relative" }}
                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = t.muted)}
                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = t.text)}>
                            <CartIcon color="currentColor" />
                            {itemCount > 0 && (
                                <span style={{ position: "absolute", top: "-6px", right: "-6px", width: "18px", height: "18px", borderRadius: "50%", background: "#e53535", color: "#fff", fontSize: "9px", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                    {itemCount}
                                </span>
                            )}
                        </button>
                        <ThemeToggle />
                    </div>
                </div>

                {/* Mobile */}
                <div className="flex lg:hidden items-center justify-between"
                    style={{ width: "90%", margin: "0 auto", height: "56px" }}>
                    <Link to="/" style={{ lineHeight: 0 }}>
                        <img src={logo} alt="logo" width={130} height={28} style={{ height: "28px", width: "auto" }} />
                    </Link>
                    <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                        <ThemeToggle />
                        <Hamburger open={mobileOpen} onClick={() => setMobileOpen(v => !v)} />
                    </div>
                </div>
            </nav>
        </>
    );
}