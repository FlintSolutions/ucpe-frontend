import { useState, useEffect, useRef } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";
import logoDark from "../../assets/logodark.webp";
import logoLight from "../../assets/logolight.webp";
import {
  LayoutDashboard, Users, Package, FileText, Tag, Sun, Moon, LogOut,
  ChevronLeft, ChevronRight, Layers2, Mail, ImageIcon, Newspaper,
  Menu, X, TicketPercent, UserCog,
} from "lucide-react";

export type NavKey =
  | "overview" | "users" | "products" | "devis" | "categories"
  | "variants" | "contact" | "inspiration" | "blog" | "coupons" | "team";

// eslint-disable-next-line react-refresh/only-export-components
export const SIDENAV: {
  key: NavKey;
  title: string;
  path: string;
  icon: React.ReactNode;
  mobileIcon: React.ReactNode;
  adminOnly?: boolean;
}[] = [
  { key: "overview",    title: "Tableau de bord",     path: "/",            icon: <LayoutDashboard size={15} />, mobileIcon: <LayoutDashboard size={20} /> },
  { key: "team",        title: "Équipe",               path: "/team",        icon: <UserCog size={15} />,         mobileIcon: <UserCog size={20} />,         adminOnly: true },
  { key: "users",       title: "Clients",         path: "/users",       icon: <Users size={15} />,           mobileIcon: <Users size={20} /> },
  { key: "products",    title: "Produits",             path: "/products",    icon: <Package size={15} />,         mobileIcon: <Package size={20} /> },
  { key: "categories",  title: "Catégories",           path: "/categories",  icon: <Tag size={15} />,             mobileIcon: <Tag size={20} /> },
  { key: "variants",    title: "Variantes",            path: "/variants",    icon: <Layers2 size={15} />,         mobileIcon: <Layers2 size={20} /> },
  { key: "coupons",     title: "Codes promo",          path: "/coupons",     icon: <TicketPercent size={15} />,   mobileIcon: <TicketPercent size={20} /> },
  { key: "devis",       title: "Devis",                path: "/devis",       icon: <FileText size={15} />,        mobileIcon: <FileText size={20} /> },
  { key: "contact",     title: "Contact",              path: "/contact",     icon: <Mail size={15} />,            mobileIcon: <Mail size={20} /> },
  { key: "inspiration", title: "Projet & réalisation", path: "/inspiration", icon: <ImageIcon size={15} />,       mobileIcon: <ImageIcon size={20} /> },
  { key: "blog",        title: "Blog",                 path: "/blog",        icon: <Newspaper size={15} />,       mobileIcon: <Newspaper size={20} /> },
];

const NAV_GROUPS = [
  { label: null,        keys: ["overview"] },
  { label: "Admin",     keys: ["team"] },
  { label: "Catalogue", keys: ["products", "categories", "variants"] },
  { label: "Gestion",   keys: ["users", "devis", "coupons", "contact"] },
  { label: "Contenu",   keys: ["inspiration", "blog"] },
];

function getScaleAndSize() {
  const screenW = window.innerWidth;
  const screenH = window.innerHeight;
  const scale = screenW / 1440;
  const scaledH = screenH / scale;
  return { scale, scaledH };
}

const SIDEBAR_EXPANDED  = 232;
const SIDEBAR_COLLAPSED = 60;
const MOBILE_BP         = 768;

function NavItems({
  collapsed,
  unreadCount,
  onNavigate,
  fontSize = 13,
  isAdmin,
  userPermissions,
}: {
  collapsed: boolean;
  unreadCount: number;
  onNavigate?: () => void;
  fontSize?: number;
  isAdmin: boolean;
  userPermissions: string[] | null;
}) {
  const { t } = useTheme();
  const navMap = Object.fromEntries(SIDENAV.map((n) => [n.key, n]));

  function isVisible(key: NavKey): boolean {
    const item = navMap[key];
    if (!item) return false;
    if (item.adminOnly) return isAdmin;
    if (isAdmin) return true;
    return userPermissions?.includes(key) ?? false;
  }

  return (
    <>
      {NAV_GROUPS.map((group, gi) => {
        const items = group.keys
          .map((k) => navMap[k as NavKey])
          .filter(Boolean)
          .filter(item => isVisible(item.key));

        if (!items.length) return null;

        return (
          <div key={gi} style={{ marginBottom: "4px" }}>
            {collapsed && group.label && gi > 0 && (
              <div style={{ height: "1px", background: t.line, margin: "8px 6px", opacity: 0.5 }} />
            )}
            {items.map(({ key, title, path, icon }) => {
              const isContact = key === "contact";
              const badge = isContact && unreadCount > 0 ? unreadCount : null;
              return (
                <NavLink
                  key={key}
                  to={path}
                  end={path === "/"}
                  className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
                  style={({ isActive }) => ({
                    padding: collapsed ? "9px 0" : `${fontSize >= 16 ? 11 : 8}px 10px`,
                    justifyContent: collapsed ? "center" : "flex-start",
                    gap: fontSize >= 16 ? "13px" : "10px",
                    color: isActive ? t.text : t.muted,
                    fontWeight: isActive ? 500 : 400,
                    marginBottom: "1px",
                  })}
                  title={collapsed ? title : undefined}
                  onClick={onNavigate}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span style={{
                          position: "absolute", left: 0, top: "20%", bottom: "20%",
                          width: "2.5px", borderRadius: "4px",
                          background: t.text, opacity: 0.85,
                        }} />
                      )}
                      <span style={{ display: "flex", alignItems: "center", flexShrink: 0, position: "relative", opacity: isActive ? 1 : 0.65 }}>
                        {icon}
                        {badge && collapsed && (
                          <span style={{
                            position: "absolute", top: "-5px", right: "-6px",
                            minWidth: "14px", height: "14px", borderRadius: "4px",
                            background: "#ff3b30", color: "#fff",
                            fontSize: "8px", fontWeight: 700,
                            display: "flex", alignItems: "center", justifyContent: "center",
                            padding: "0 3px",
                          }}>
                            {badge > 99 ? "99+" : badge}
                          </span>
                        )}
                      </span>
                      {!collapsed && (
                        <>
                          <span style={{ fontSize: `${fontSize}px`, whiteSpace: "nowrap", flex: 1, letterSpacing: "-0.01em" }}>
                            {title}
                          </span>
                          {badge && (
                            <span style={{
                              minWidth: "18px", height: "18px", borderRadius: "4px",
                              background: "#ff3b30", color: "#fff",
                              fontSize: "9px", fontWeight: 700,
                              display: "flex", alignItems: "center", justifyContent: "center",
                              padding: "0 5px", flexShrink: 0,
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
          </div>
        );
      })}
    </>
  );
}

function MobileLayout({
  user,
  unreadCount,
  logo,
  initials,
  handleLogout,
  isAdmin,
}: {
  user: { firstName: string; lastName: string };
  unreadCount: number;
  logo: string;
  initials: string;
  handleLogout: () => void;
  isAdmin: boolean;
}) {
  const { theme, t, toggleTheme } = useTheme();
  const { user: authUser } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const userPermissions = authUser?.permissions ?? null;

  useEffect(() => {
    if (!drawerOpen) return;
    const handle = (e: MouseEvent) => {
      if (drawerRef.current && !drawerRef.current.contains(e.target as Node))
        setDrawerOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [drawerOpen]);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [drawerOpen]);

  const visibleItems = SIDENAV.filter(item => {
    if (item.adminOnly) return isAdmin;
    if (isAdmin) return true;
    return userPermissions?.includes(item.key) ?? false;
  });

  const showPlus = visibleItems.length > 4;
  const tabItems = showPlus ? visibleItems.slice(0, 4) : visibleItems;

  return (
    <div style={{
      display: "flex", flexDirection: "column",
      height: "100dvh", background: t.bg, color: t.text, overflow: "hidden",
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif',
    }}>
      <header style={{
        height: "64px", flexShrink: 0,
        background: t.surface, borderBottom: `1px solid ${t.line}`,
        display: "flex", alignItems: "center",
        padding: "0 20px", gap: "14px",
        position: "sticky", top: 0, zIndex: 50,
      }}>
        <img src={logo} alt="Logo" style={{ height: "24px", width: "auto", objectFit: "contain" }} />
        <div style={{ flex: 1 }} />
        <div style={{
          width: "36px", height: "36px", borderRadius: "4px",
          background: t.text, color: t.surface,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "12px", fontWeight: 700, letterSpacing: "0.04em", flexShrink: 0,
        }}>
          {initials}
        </div>
        <button
          onClick={() => setDrawerOpen(true)}
          style={{
            width: "40px", height: "40px", borderRadius: "4px",
            background: "none", border: "none", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: t.muted, WebkitTapHighlightColor: "transparent",
          }}
        >
          <Menu size={22} />
        </button>
      </header>

      <main style={{ flex: 1, overflowY: "auto", padding: "20px 16px 80px" }}>
        <Outlet />
      </main>

      <nav style={{
        height: "72px", flexShrink: 0,
        background: t.surface, borderTop: `1px solid ${t.line}`,
        display: "flex", alignItems: "stretch",
        position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 40,
        paddingBottom: "env(safe-area-inset-bottom)",
      }}>
        {tabItems.map(({ key, path, title, mobileIcon }) => {
          const isContact = key === "contact";
          const badge = isContact && unreadCount > 0 ? unreadCount : null;
          return (
            <NavLink
              key={key}
              to={path}
              end={path === "/"}
              style={({ isActive }) => ({
                flex: 1, display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center", gap: "4px",
                textDecoration: "none", position: "relative",
                color: isActive ? t.text : t.muted,
                opacity: isActive ? 1 : 0.45,
                transition: "opacity 0.15s, color 0.15s",
                WebkitTapHighlightColor: "transparent",
              })}
            >
              <span style={{ position: "relative", display: "flex" }}>
                {mobileIcon}
                {badge && (
                  <span style={{
                    position: "absolute", top: "-4px", right: "-6px",
                    minWidth: "16px", height: "16px", borderRadius: "4px",
                    background: "#ff3b30", color: "#fff",
                    fontSize: "9px", fontWeight: 700,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    padding: "0 3px",
                  }}>
                    {badge > 99 ? "99+" : badge}
                  </span>
                )}
              </span>
              <span style={{ fontSize: "11px", fontWeight: 500, letterSpacing: "0.01em", whiteSpace: "nowrap" }}>
                {title}
              </span>
            </NavLink>
          );
        })}
        {showPlus && (
          <button
            onClick={() => setDrawerOpen(true)}
            style={{
              flex: 1, display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center", gap: "4px",
              background: "none", border: "none", cursor: "pointer",
              color: t.muted, opacity: 0.45,
              WebkitTapHighlightColor: "transparent",
            }}
          >
            <Menu size={22} />
            <span style={{ fontSize: "11px", fontWeight: 500, letterSpacing: "0.01em" }}>Plus</span>
          </button>
        )}
      </nav>

      <div
        onClick={() => setDrawerOpen(false)}
        style={{
          position: "fixed", inset: 0, zIndex: 60,
          background: "rgba(0,0,0,0.32)", backdropFilter: "blur(3px)",
          WebkitBackdropFilter: "blur(3px)",
          opacity: drawerOpen ? 1 : 0,
          pointerEvents: drawerOpen ? "auto" : "none",
          transition: "opacity 0.25s ease",
        }}
      />

      <div
        ref={drawerRef}
        style={{
          position: "fixed", top: 0, right: 0, bottom: 0, zIndex: 70,
          width: "88vw", maxWidth: "360px",
          background: t.surface, borderLeft: `1px solid ${t.line}`,
          display: "flex", flexDirection: "column",
          transform: drawerOpen ? "translateX(0)" : "translateX(105%)",
          transition: "transform 0.28s cubic-bezier(0.4,0,0.2,1)",
          boxShadow: "-24px 0 64px rgba(0,0,0,0.14)",
        }}
      >
        <div style={{
          height: "72px", display: "flex", alignItems: "center",
          padding: "0 20px", borderBottom: `1px solid ${t.line}`,
          flexShrink: 0, gap: "14px",
        }}>
          <div style={{
            width: "40px", height: "40px", borderRadius: "4px",
            background: t.text, color: t.surface,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "13px", fontWeight: 700, flexShrink: 0,
          }}>
            {initials}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: "15px", fontWeight: 600, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {user.firstName} {user.lastName}
            </div>
            <div style={{ fontSize: "11px", color: t.muted, letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 500, opacity: 0.7 }}>
              {isAdmin ? "Admin" : "Employé"}
            </div>
          </div>
          <button
            onClick={() => setDrawerOpen(false)}
            style={{
              width: "34px", height: "34px", borderRadius: "4px",
              background: t.bg2, border: "none", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: t.muted, flexShrink: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>

        <nav style={{ flex: 1, overflowY: "auto", padding: "12px 12px" }}>
          <NavItems
            collapsed={false}
            unreadCount={unreadCount}
            onNavigate={() => setDrawerOpen(false)}
            fontSize={16}
            isAdmin={isAdmin}
            userPermissions={userPermissions}
          />
        </nav>

        <div style={{ borderTop: `1px solid ${t.line}`, padding: "12px", display: "flex", flexDirection: "column", gap: "2px", flexShrink: 0 }}>
          <button
            onClick={toggleTheme}
            style={{
              width: "100%", padding: "12px 12px", gap: "12px",
              display: "flex", alignItems: "center",
              background: "none", border: "none", borderRadius: "4px",
              color: t.muted, cursor: "pointer", opacity: 0.75, fontSize: "15px",
            }}
          >
            {theme === "dark" ? <Moon size={18} /> : <Sun size={18} />}
            <span>{theme === "dark" ? "Mode sombre" : "Mode clair"}</span>
          </button>
          <button
            onClick={handleLogout}
            style={{
              width: "100%", padding: "12px 12px", gap: "12px",
              display: "flex", alignItems: "center",
              background: "none", border: "none", borderRadius: "4px",
              color: "#ff3b30", cursor: "pointer", fontSize: "15px",
            }}
          >
            <LogOut size={18} />
            <span>Déconnexion</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const { theme, t, toggleTheme } = useTheme();
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < MOBILE_BP);
  const [{ scale, scaledH }, setScaleInfo] = useState(getScaleAndSize);

  const isAdmin = user?.role === 'admin';
  const userPermissions = user?.permissions ?? null;

  useEffect(() => {
    const handleResize = () => {
      setScaleInfo(getScaleAndSize());
      setIsMobile(window.innerWidth < MOBILE_BP);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (!loading && (!user || (user.role !== "admin" && user.role !== "employee")))
      navigate("/login", { replace: true });
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!user || (user.role !== "admin" && user.role !== "employee")) return;
    const fetchUnread = () =>
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      api.get<any>("/api/contact/unread-count")
        .then((res) => setUnreadCount(res.data?.count ?? 0))
        .catch(() => {});
    fetchUnread();
    const interval = setInterval(fetchUnread, 60_000);
    return () => clearInterval(interval);
  }, [user]);

  if (loading || !user || (user.role !== "admin" && user.role !== "employee")) return null;

  const logo = theme === "dark" ? logoDark : logoLight;
  const initials = `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  if (isMobile) {
    return (
      <>
        <style>{`
          html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: ${t.bg}; overflow: hidden; }
          * { box-sizing: border-box; }
          .nav-item {
            text-decoration: none; display: flex; align-items: center;
            border-radius: 10px; transition: background 0.15s, color 0.15s;
            position: relative; -webkit-tap-highlight-color: transparent;
          }
          .nav-item:hover, .nav-item.active { background: ${t.bg2}; color: ${t.text} !important; }
        `}</style>
        <MobileLayout
          user={user}
          unreadCount={unreadCount}
          logo={logo}
          initials={initials}
          handleLogout={handleLogout}
          isAdmin={isAdmin}
        />
      </>
    );
  }

  const sideW = collapsed ? SIDEBAR_COLLAPSED : SIDEBAR_EXPANDED;

  return (
    <>
      <style>{`
        html, body {
          overflow: hidden; margin: 0; padding: 0; width: 100%; height: 100%;
          background: ${t.bg};
          font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif;
        }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${t.line}; border-radius: 99px; }
        ::-webkit-scrollbar-thumb:hover { background: ${t.muted}44; }
        .nav-item {
          text-decoration: none; display: flex; align-items: center;
          border-radius: 8px; transition: background 0.15s, color 0.15s;
          position: relative; -webkit-tap-highlight-color: transparent;
        }
        .nav-item:hover { background: ${t.bg2}; }
        .nav-item.active { background: ${t.bg2}; color: ${t.text} !important; }
        .icon-btn {
          background: none; border: none; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          border-radius: 8px; transition: background 0.15s, color 0.15s, opacity 0.15s;
        }
        .icon-btn:hover { background: ${t.bg2}; opacity: 1 !important; }
      `}</style>

      <div style={{
        width: "1440px", height: `${scaledH}px`,
        background: t.bg, color: t.text, display: "flex",
        transform: `scale(${scale})`, transformOrigin: "top left",
        overflow: "hidden",
        fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif',
      }}>
        <aside style={{
          width: `${sideW}px`, flexShrink: 0, height: `${scaledH}px`,
          background: t.surface, borderRight: `1px solid ${t.line}`,
          display: "flex", flexDirection: "column",
          transition: "width 0.22s cubic-bezier(0.4,0,0.2,1)",
          overflow: "hidden", position: "relative", zIndex: 10,
        }}>
          <div style={{
            height: "64px", display: "flex", alignItems: "center",
            padding: collapsed ? "0" : "0 20px",
            justifyContent: collapsed ? "center" : "flex-start",
            borderBottom: `1px solid ${t.line}`, flexShrink: 0, gap: "10px",
          }}>
            <img src={logo} alt="Logo" style={{ height: "18px", width: "auto", objectFit: "contain", flexShrink: 0, opacity: 0.9 }} />
            {!collapsed && <div style={{ width: "1px", height: "14px", background: t.line, flexShrink: 0 }} />}
            {!collapsed && (
              <span style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: t.muted, whiteSpace: "nowrap" }}>
                {isAdmin ? "Admin" : "Employé"}
              </span>
            )}
          </div>

          <nav style={{ flex: 1, overflowY: "auto", overflowX: "hidden", padding: "12px 10px", display: "flex", flexDirection: "column", gap: "2px" }}>
            <NavItems
              collapsed={collapsed}
              unreadCount={unreadCount}
              isAdmin={isAdmin}
              userPermissions={userPermissions}
            />
          </nav>

          <div style={{ borderTop: `1px solid ${t.line}`, padding: "10px", display: "flex", flexDirection: "column", gap: "2px", flexShrink: 0 }}>
            {!collapsed ? (
              <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px 10px", borderRadius: "4px", marginBottom: "4px" }}>
                <div style={{ width: "30px", height: "30px", borderRadius: "4px", background: t.text, color: t.surface, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", fontWeight: 700, letterSpacing: "0.04em", flexShrink: 0 }}>
                  {initials}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: "12.5px", fontWeight: 500, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {user.firstName} {user.lastName}
                  </div>
                  <div style={{ fontSize: "10px", color: t.muted, letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 500, opacity: 0.7 }}>
                    {isAdmin ? "Admin" : "Employé"}
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", justifyContent: "center", marginBottom: "4px", padding: "4px 0" }}>
                <div style={{ width: "30px", height: "30px", borderRadius: "4px", background: t.text, color: t.surface, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", fontWeight: 700, flexShrink: 0 }}>
                  {initials}
                </div>
              </div>
            )}

            <button className="icon-btn" onClick={toggleTheme}
              style={{ width: "100%", padding: collapsed ? "8px 0" : "7px 10px", justifyContent: collapsed ? "center" : "flex-start", gap: "9px", color: t.muted, opacity: 0.75 }}>
              {theme === "dark" ? <Moon size={15} /> : <Sun size={15} />}
              {!collapsed && <span style={{ fontSize: "13px", fontWeight: 400 }}>{theme === "dark" ? "Mode sombre" : "Mode clair"}</span>}
            </button>

            <button className="icon-btn" onClick={handleLogout}
              style={{ width: "100%", padding: collapsed ? "8px 0" : "7px 10px", justifyContent: collapsed ? "center" : "flex-start", gap: "9px", color: t.muted, opacity: 0.75 }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "rgba(255,59,48,0.08)"; (e.currentTarget as HTMLElement).style.color = "#ff3b30"; (e.currentTarget as HTMLElement).style.opacity = "1"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = ""; (e.currentTarget as HTMLElement).style.color = t.muted; (e.currentTarget as HTMLElement).style.opacity = "0.75"; }}>
              <LogOut size={15} />
              {!collapsed && <span style={{ fontSize: "13px", fontWeight: 400 }}>Déconnexion</span>}
            </button>

            <button className="icon-btn" onClick={() => setCollapsed((c) => !c)}
              style={{ width: "100%", padding: collapsed ? "8px 0" : "7px 10px", justifyContent: collapsed ? "center" : "flex-start", gap: "9px", color: t.muted, opacity: 0.75 }}>
              {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
              {!collapsed && <span style={{ fontSize: "13px", fontWeight: 400 }}>Réduire</span>}
            </button>
          </div>
        </aside>

        <main style={{ flex: 1, minWidth: 0, height: `${scaledH}px`, overflowY: "auto", background: t.bg, padding: "36px 40px" }}>
          <Outlet />
        </main>
      </div>
    </>
  );
}