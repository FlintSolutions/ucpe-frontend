import { useState, useEffect } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";
import logoDark from "../../assets/logodark.webp";
import logoLight from "../../assets/logolight.webp";
import {
  LayoutDashboard,
  Users,
  Package,
  FileText,
  Tag,
  Sun,
  Moon,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Layers2,
  Mail,
  ImageIcon,
} from "lucide-react";

export type NavKey = "overview" | "users" | "products" | "devis" | "categories" | "variants" | "contact" | "inspiration";

// eslint-disable-next-line react-refresh/only-export-components
export const SIDENAV: { key: NavKey; title: string; path: string; icon: React.ReactNode; badge?: string }[] = [
  { key: "overview", title: "Tableau de bord", path: "/", icon: <LayoutDashboard size={16} /> },
  { key: "users", title: "Utilisateurs", path: "/users", icon: <Users size={16} /> },
  { key: "products", title: "Produits", path: "/products", icon: <Package size={16} /> },
  { key: "categories", title: "Catégories", path: "/categories", icon: <Tag size={16} /> },
  { key: "variants", title: "Variantes", path: "/variants", icon: <Layers2 size={16} /> },
  { key: "devis", title: "Devis", path: "/devis", icon: <FileText size={16} /> },
  { key: "contact", title: "Contact", path: "/contact", icon: <Mail size={16} /> },
  { key: "inspiration", title: "Inspiration", path: "/inspiration", icon: <ImageIcon size={16} /> },
];

function ThemeToggle({ collapsed }: { collapsed: boolean }) {
  const { theme, toggleTheme, t } = useTheme();
  return (
    <button
      onClick={toggleTheme}
      title="Changer le thème"
      style={{
        width: "100%", display: "flex", alignItems: "center", gap: "10px",
        padding: collapsed ? "9px 0" : "9px 12px",
        justifyContent: collapsed ? "center" : "flex-start",
        background: "none", border: "none", borderRadius: "8px",
        color: t.muted, cursor: "pointer",
        transition: "background 0.15s, color 0.15s",
      }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = t.bg2; (e.currentTarget as HTMLElement).style.color = t.text; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "none"; (e.currentTarget as HTMLElement).style.color = t.muted; }}
    >
      {theme === "dark" ? <Moon size={16} /> : <Sun size={16} />}
      {!collapsed && (
        <span style={{ fontSize: "13px", fontWeight: 500, whiteSpace: "nowrap" }}>
          {theme === "dark" ? "Mode sombre" : "Mode clair"}
        </span>
      )}
    </button>
  );
}

const TOPBAR_H = 56;
const SIDEBAR_EXPANDED = 220;
const SIDEBAR_COLLAPSED = 52;

// AFTER
function getScaleAndSize() {
  const screenW = window.innerWidth;
  const screenH = window.innerHeight;
  const scale = screenW / 1440;
  const scaledH = screenH / scale;
  return { scale, scaledH };
}

export default function AdminLayout() {
  const { theme, t } = useTheme();
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [{ scale, scaledH }, setScaleInfo] = useState(getScaleAndSize);

  useEffect(() => {
    const handleResize = () => setScaleInfo(getScaleAndSize());
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (!loading && (!user || user.role !== "admin")) navigate("/login", { replace: true });
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!user || user.role !== "admin") return;
    const fetch = () =>
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      api.get<any>("/api/contact/unread-count")
        .then(res => setUnreadCount(res.data?.count ?? 0))
        .catch(() => { });
    fetch();
    const interval = setInterval(fetch, 60_000);
    return () => clearInterval(interval);
  }, [user]);

  if (loading || !user || user.role !== "admin") return null;

  const logo = theme === "dark" ? logoDark : logoLight;
  const initials = `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
  const sideW = collapsed ? SIDEBAR_COLLAPSED : SIDEBAR_EXPANDED;

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <>
      <style>{`
        html, body {
          overflow: hidden;
          margin: 0;
          padding: 0;
          width: 100%;
          height: 100%;
          background: ${t.bg};
        }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 3px; }
        ::-webkit-scrollbar-thumb { background: ${t.line}; border-radius: 99px; }
        .admin-navlink {
          text-decoration: none;
          display: flex;
          align-items: center;
          border-radius: 7px;
          transition: background 0.12s, color 0.12s;
        }
        .admin-navlink:hover {
          background: ${t.bg2};
          color: ${t.text} !important;
        }
      `}</style>

      <div
        style={{
          width: "1440px",
          height: `${scaledH}px`,
          background: t.bg,
          color: t.text,
          display: "flex",
          flexDirection: "column",
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          overflow: "hidden",
        }}
      >

        {/* ── Top bar ── */}
        <header style={{
          height: `${TOPBAR_H}px`,
          background: t.surface,
          borderBottom: `1px solid ${t.line}`,
          display: "flex", alignItems: "center",
          padding: "0 24px", gap: "16px",
          position: "sticky", top: 0, zIndex: 50, flexShrink: 0,
        }}>
          <img src={logo} alt="Logo" style={{ height: "20px", width: "auto", objectFit: "contain", flexShrink: 0 }} />
          <div style={{ width: "1px", height: "16px", background: t.line, flexShrink: 0 }} />
          <div style={{ flex: 1 }} />

          {/* ── User block ── */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexShrink: 0 }}>
            <div style={{ textAlign: "right", lineHeight: 1.4 }}>
              <div style={{ fontSize: "13px", fontWeight: 500, color: t.text, whiteSpace: "nowrap" }}>
                {user.firstName} {user.lastName}
              </div>
              <div style={{
                fontSize: "10px", fontWeight: 500, color: t.muted,
                letterSpacing: "0.08em", textTransform: "uppercase",
              }}>
                Administrateur
              </div>
            </div>
            <div style={{ width: "1px", height: "24px", background: t.line, flexShrink: 0 }} />
            <div style={{
              width: "32px", height: "32px", borderRadius: "8px",
              background: t.text, display: "flex", alignItems: "center",
              justifyContent: "center", fontSize: "11px", fontWeight: 700,
              color: t.surface, letterSpacing: "0.06em", flexShrink: 0,
            }}>
              {initials}
            </div>
          </div>
        </header>

        {/* ── Body ── */}
        <div style={{ display: "flex", flex: 1, minHeight: 0 }}>

          {/* Sidebar */}
          <aside style={{
            width: `${sideW}px`, flexShrink: 0,
            background: t.surface, borderRight: `1px solid ${t.line}`,
            display: "flex", flexDirection: "column",
            position: "sticky", top: `${TOPBAR_H}px`,
            height: `${scaledH - TOPBAR_H}px`,
            transition: "width 0.2s cubic-bezier(0.4,0,0.2,1)",
            overflow: "hidden",
          }}>

            {/* Collapse toggle */}
            <div style={{
              display: "flex", justifyContent: collapsed ? "center" : "flex-end",
              padding: "10px 8px 4px", flexShrink: 0,
            }}>
              <button
                onClick={() => setCollapsed(c => !c)}
                title={collapsed ? "Agrandir" : "Réduire"}
                style={{
                  width: "22px", height: "22px", borderRadius: "6px",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  background: "none", border: `1px solid ${t.line}`,
                  color: t.muted, cursor: "pointer",
                  transition: "background 0.12s, color 0.12s",
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = t.bg2; (e.currentTarget as HTMLElement).style.color = t.text; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "none"; (e.currentTarget as HTMLElement).style.color = t.muted; }}
              >
                {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
              </button>
            </div>

            {/* Nav */}
            <nav style={{
              flex: 1, padding: "6px 8px 0",
              display: "flex", flexDirection: "column", gap: "1px",
              overflowY: "auto", overflowX: "hidden",
            }}>
              {SIDENAV.map(({ key, title, path, icon }) => {
                const isContact = key === "contact";
                const badge = isContact && unreadCount > 0 ? unreadCount : null;

                return (
                  <NavLink
                    key={key}
                    to={path}
                    end={path === "/"}
                    className="admin-navlink"
                    style={({ isActive }) => ({
                      padding: collapsed ? "8px 0" : "8px 10px",
                      justifyContent: collapsed ? "center" : "flex-start",
                      gap: "9px",
                      color: isActive ? t.text : t.muted,
                      background: isActive ? t.bg2 : "transparent",
                      fontWeight: isActive ? 600 : 400,
                      position: "relative",
                    })}
                    title={collapsed ? title : undefined}
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span style={{
                            position: "absolute", left: 0, top: "18%", bottom: "18%",
                            width: "2px", borderRadius: "0 2px 2px 0", background: t.text,
                          }} />
                        )}

                        <span style={{ display: "flex", alignItems: "center", flexShrink: 0, position: "relative" }}>
                          {icon}
                          {badge && collapsed && (
                            <span style={{
                              position: "absolute", top: "-5px", right: "-6px",
                              minWidth: "14px", height: "14px", borderRadius: "99px",
                              background: "#e53535", color: "#fff",
                              fontSize: "8px", fontWeight: 700,
                              display: "flex", alignItems: "center", justifyContent: "center",
                              padding: "0 3px", lineHeight: 1,
                            }}>
                              {badge > 99 ? "99+" : badge}
                            </span>
                          )}
                        </span>

                        {!collapsed && (
                          <>
                            <span style={{ fontSize: "13px", whiteSpace: "nowrap", flex: 1 }}>{title}</span>
                            {badge && (
                              <span style={{
                                minWidth: "18px", height: "18px", borderRadius: "99px",
                                background: "#e53535", color: "#fff",
                                fontSize: "9px", fontWeight: 700,
                                display: "flex", alignItems: "center", justifyContent: "center",
                                padding: "0 5px", lineHeight: 1, flexShrink: 0,
                              }}>
                                {badge > 99 ? "99+" : badge}
                              </span>
                            )}
                          </>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>

            {/* Bottom */}
            <div style={{
              padding: "8px", borderTop: `1px solid ${t.line}`,
              display: "flex", flexDirection: "column", gap: "1px", flexShrink: 0,
            }}>
              <ThemeToggle collapsed={collapsed} />
              <button
                onClick={handleLogout}
                title="Déconnexion"
                style={{
                  width: "100%", display: "flex", alignItems: "center", gap: "9px",
                  padding: collapsed ? "8px 0" : "8px 10px",
                  justifyContent: collapsed ? "center" : "flex-start",
                  background: "none", border: "none", borderRadius: "7px",
                  color: t.muted, cursor: "pointer",
                  transition: "background 0.15s, color 0.15s",
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.background = "rgba(220,38,38,0.07)";
                  (e.currentTarget as HTMLElement).style.color = "#dc2626";
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.background = "none";
                  (e.currentTarget as HTMLElement).style.color = t.muted;
                }}
              >
                <LogOut size={15} />
                {!collapsed && (
                  <span style={{ fontSize: "13px", fontWeight: 400, whiteSpace: "nowrap" }}>
                    Déconnexion
                  </span>
                )}
              </button>
            </div>
          </aside>

          {/* Page content */}
          <main style={{ flex: 1, minWidth: 0, overflowY: "auto", padding: "28px 32px" }}>
            <Outlet />
          </main>
        </div>
      </div>
    </>
  );
}