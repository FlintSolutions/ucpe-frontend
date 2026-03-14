import { useState, useRef, useEffect } from "react";
import { useTheme } from "../context/ThemeContext";
// import logoDark from "../assets/logodark.png";
import logoDark from "../assets/logodark.webp";
// import logoLight from "../assets/logolight.png";
import logoLight from "../assets/logolight.webp";

interface SubCategory {
  name: string;
  items: string[];
}
interface NavItem {
  label: string;
  columns: SubCategory[];
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Mobilier",
    columns: [
      { name: "Assises", items: ["Chaises", "Bancs", "Poufs & tabourets", "Tabourets hauts", "Fauteuils", "Canapés", "Transats", "Systèmes de liaison"] },
      { name: "Tables", items: ["Tables rondes", "Tables rectangulaires", "Tables hautes", "Tables basses", "Mange-debout", "Tables buffets", "Tables enfants"] },
      { name: "Présentoirs", items: ["Stèles", "Consoles", "Vitrines", "Chevalets", "Paper boards", "Supports"] },
      { name: "Séparations", items: ["Cloisons", "Potelets & guidage", "Barrières de sécurité", "Paravents", "Mobilier acoustique"] },
      { name: "Luminaires", items: ["Bars lumineux", "Spots ambiance", "Guirlandes lumineuses", "Boules lumineuses", "Cubes lumineux", "Mange-debout lumineux"] },
      { name: "Backstage", items: ["Kit de survie", "Électroménager", "Manutention", "Consommables", "Loges", "Réfrigérateurs"] },
      { name: "Sol", items: ["Parquet & piste de danse", "Moquette", "Tapis", "Plancher technique", "Caillebotis", "Estrades", "Gazon"] },
      { name: "Jeux", items: ["Babyfoots", "Bornes photo", "Jeux géants", "Piscines à balles"] },
      { name: "Déco", items: ["Coussins déco", "Plantes", "Guirlandes", "Vases", "Parasols", "Panneaux décor", "Sapins & Noël"] },
      { name: "Accueil", items: ["Vestiaires", "Comptoirs", "Bars", "Tunnels", "Hygiène & sécurité"] },
    ],
  },
  {
    label: "Écologique",
    columns: [
      { name: "Gammes durables", items: ["Gamme recyclée", "Gamme bois certifié", "Gamme récup'", "Gamme recyclable"] },
      { name: "Mobilier éco", items: ["Chaises recyclées", "Tables bois", "Assises naturelles", "Déco upcyclée"] },
      { name: "Engagement RSE", items: ["Notre démarche", "Labels & certifications", "Bilan carbone", "Partenaires éco"] },
    ],
  },
  {
    label: "Technique",
    columns: [
      { name: "Scène", items: ["Scènes & estrades", "Pupitres", "Scènes extérieures", "Escaliers & rampes", "Habillages de scènes", "Garde-corps", "Rideaux & fonds"] },
      { name: "Son", items: ["Systèmes son", "Enceintes", "Micros & HF", "Mixage", "Pieds & câbles"] },
      { name: "Lumière", items: ["Éclairage scène", "Projecteurs", "Effets LED", "Lasers", "Stroboscopes", "Gradateurs"] },
      { name: "Vidéo", items: ["Écrans LED", "Vidéoprojecteurs", "Écrans de projection", "Prompteurs", "Switchers"] },
      { name: "Énergie", items: ["Groupes électrogènes", "Câblage & distribution", "Onduleurs", "Éclairage secours"] },
    ],
  },
  {
    label: "Signalétique & Stands",
    columns: [
      { name: "Signalétique", items: ["Totems & stèles", "Panneaux directionnels", "Roll-up banners", "Kakémonos", "Affichage lumineux"] },
      { name: "Stands", items: ["Stands modulaires", "Stands d'exposition", "Comptoirs d'accueil", "Vitrines", "Présentoirs"] },
      { name: "Impression", items: ["Bâches & banderoles", "PLV", "Adhésifs sol & mur", "Décors imprimés"] },
    ],
  },
  {
    label: "Tentes & Chauffage",
    columns: [
      { name: "Tentes & Chapiteaux", items: ["Chapiteaux pagode", "Structures stretch", "Tentes de réception", "Barnums", "Pergolas"] },
      { name: "Chauffage", items: ["Chauffages au gaz", "Chauffages électriques", "Radiateurs infrarouges", "Souffleurs d'air chaud"] },
      { name: "Climatisation", items: ["Climatiseurs mobiles", "Ventilateurs géants", "Brumisateurs"] },
      { name: "Accessoires", items: ["Parois & fenêtres", "Sols pour tentes", "Ancrages & lestage", "Éclairage intégré"] },
    ],
  },
];

// ─── Icons ────────────────────────────────────────────────────────────────────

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

const ChevronDown = () => (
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

// ─── MegaMenu ─────────────────────────────────────────────────────────────────

function MegaMenu({ item, visible }: { item: NavItem; visible: boolean }) {
  const { t } = useTheme();
  return (
    <div
      className={`fixed left-0 right-0 border-t shadow-2xl transition-all duration-200 ${visible ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
      style={{ top: "56px", zIndex: 2002, backgroundColor: t.surface, borderColor: t.line }}
    >
      <div style={{ width: "72.91%", margin: "0 auto", padding: "28px 0 32px" }}>
        <div className="grid gap-x-6 gap-y-6"
          style={{ gridTemplateColumns: `repeat(${Math.min(item.columns.length, 10)}, minmax(0, 1fr))` }}>
          {item.columns.map((col, ci) => (
            <div key={ci}>
              <h4
                className="font-semibold uppercase tracking-widest mb-3 pb-2 border-b"
                style={{ fontSize: "11px", color: t.text, borderColor: t.line }}
              >
                {col.name}
              </h4>
              <ul className="space-y-[7px]">
                {col.items.map((sub, si) => (
                  <li key={si}>
                    <a
                      href="#"
                      className="transition-colors block"
                      style={{ fontSize: "12px", color: t.muted }}
                      onMouseEnter={e => (e.currentTarget.style.color = t.text)}
                      onMouseLeave={e => (e.currentTarget.style.color = t.muted)}
                    >
                      {sub}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Theme Toggle ─────────────────────────────────────────────────────────────

function ThemeToggle() {
  const { theme, toggleTheme, t } = useTheme();
  return (
    <button
      onClick={toggleTheme}
      style={{
        position: "relative", display: "flex", alignItems: "center", justifyContent: "center",
        width: "24px", height: "24px", background: "none", border: "none", padding: 0,
        color: t.muted, cursor: "pointer", flexShrink: 0, transition: "color 0.2s",
      }}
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

// ─── Hamburger ────────────────────────────────────────────────────────────────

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

// ─── Mobile Menu ──────────────────────────────────────────────────────────────

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { theme, t } = useTheme();
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    if (!open) setTimeout(() => setOpenIdx(null), 400);
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const logo = theme === "dark" ? logoDark : logoLight;
  const staticLinks = ["Inspiration", "Contact"];

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 50,
      backgroundColor: t.bg,
      display: "flex", flexDirection: "column",
      transition: "opacity 0.45s cubic-bezier(0.23, 1, 0.32, 1), transform 0.45s cubic-bezier(0.23, 1, 0.32, 1)",
      opacity: open ? 1 : 0,
      transform: open ? "translateY(0)" : "translateY(-6px)",
      pointerEvents: open ? "auto" : "none",
    }}>

      {/* Header */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        height: "56px", padding: "0 5%",
        borderBottom: `1px solid ${t.line}`,
        flexShrink: 0,
      }}>
        <a href="#" onClick={onClose} style={{ lineHeight: 0 }}>
          <img src={logo} alt="logo" style={{ height: "28px", width: "auto" }} />
        </a>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <ThemeToggle />
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", padding: "2px", color: t.muted, display: "flex", alignItems: "center" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {/* Scrollable body */}
      <div style={{ flex: 1, overflowY: "auto", overscrollBehavior: "contain", padding: "0 5%" }}>
        {NAV_ITEMS.map((item, i) => {
          const isOpen = openIdx === i;
          return (
            <div key={i} style={{ borderBottom: `1px solid ${t.line}` }}>
              <button
                onClick={() => setOpenIdx(isOpen ? null : i)}
                style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 0", background: "none", border: "none", cursor: "pointer", textAlign: "left" }}
              >
                <span style={{ fontSize: "14px", fontWeight: 500, letterSpacing: "0.02em", color: isOpen ? t.text : t.muted, transition: "color 0.25s", fontFamily: "inherit", textTransform: "uppercase" }}>
                  {item.label}
                </span>
                <span style={{ width: "20px", height: "20px", position: "relative", flexShrink: 0, color: t.muted }}>
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1">
                    <line x1="10" y1="3" x2="10" y2="17" style={{ transition: "opacity 0.25s", opacity: isOpen ? 0 : 1 }} />
                    <line x1="3" y1="10" x2="17" y2="10" />
                  </svg>
                </span>
              </button>

              <div style={{ overflow: "hidden", maxHeight: isOpen ? "1200px" : "0px", transition: "max-height 0.45s cubic-bezier(0.23, 1, 0.32, 1)" }}>
                <div style={{ paddingBottom: "20px" }}>
                  {item.columns.map((col, ci) => (
                    <div key={ci} style={{ marginBottom: "14px" }}>
                      <div style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase", color: t.text, marginBottom: "4px", fontFamily: "inherit" }}>
                        {col.name}
                      </div>
                      <p style={{ margin: 0, fontSize: "12px", fontWeight: 400, fontFamily: "inherit", color: t.muted, lineHeight: 1.6 }}>
                        {col.items.map((sub, si) => (
                          <span key={si}>
                            <a href="#" style={{ color: "inherit", textDecoration: "none", transition: "color 0.15s" }}
                              onMouseEnter={e => { e.currentTarget.style.color = t.text; }}
                              onMouseLeave={e => { e.currentTarget.style.color = t.muted; }}>
                              {sub}
                            </a>
                            {si < col.items.length - 1 && <span style={{ margin: "0 5px", opacity: 0.35 }}>—</span>}
                          </span>
                        ))}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}

        {staticLinks.map((label) => (
          <div key={label} style={{ borderBottom: `1px solid ${t.line}` }}>
            <a href="#" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 0", textDecoration: "none", fontSize: "14px", fontWeight: 500, letterSpacing: "0.02em", textTransform: "uppercase", color: t.muted, fontFamily: "inherit" }}>
              {label}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </a>
          </div>
        ))}
      </div>

      {/* Bottom bar */}
      <div style={{ flexShrink: 0, display: "flex", borderTop: `1px solid ${t.line}`, backgroundColor: t.surface }}>
        <a href="#"
          style={{ flex: "0 0 50%", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", padding: "18px 0", fontSize: "12px", fontWeight: 500, letterSpacing: "0.06em", color: t.muted, textDecoration: "none", fontFamily: "inherit", borderRight: `1px solid ${t.line}`, transition: "color 0.15s" }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = t.text; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = t.muted; }}>
          <UserIcon color="currentColor" />
          Mon compte
        </a>
        <a href="#"
          style={{ flex: "0 0 50%", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", padding: "18px 0", fontSize: "12px", fontWeight: 500, letterSpacing: "0.06em", color: t.muted, textDecoration: "none", fontFamily: "inherit", transition: "color 0.15s" }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = t.text; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = t.muted; }}>
          <CartIcon color="currentColor" />
          Panier
        </a>
      </div>
    </div>
  );
}

// ─── Navbar ───────────────────────────────────────────────────────────────────

export default function Navbar() {
  const { theme, t } = useTheme();

  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMouseEnter = (i: number) => { if (timeoutRef.current) clearTimeout(timeoutRef.current); setActiveIndex(i); };
  const handleMouseLeave = () => { timeoutRef.current = setTimeout(() => setActiveIndex(null), 150); };

  useEffect(() => () => { if (timeoutRef.current) clearTimeout(timeoutRef.current); }, []);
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

      <MobileMenu open={mobileOpen} onClose={() => setMobileOpen(false)} />

      <nav
        ref={navRef}
        className="fixed top-0 left-0 right-0 z-50"
        style={{ backgroundColor: t.bg,   transition: "background-color 0.3s ease" }}
      >
        {/* ── Desktop ── */}
        <div className="hidden lg:flex items-center justify-between"
          style={{ width: "72.91%", margin: "0 auto", height: "56px" }}>
          <a href="#" style={{ lineHeight: 0 }}>
            <img src={logo} alt="UCPE" style={{ height: "28px", width: "auto" }} />
          </a>

          <div className="flex items-center gap-1">
            {NAV_ITEMS.map((item, i) => (
              <div key={i} onMouseEnter={() => handleMouseEnter(i)} onMouseLeave={handleMouseLeave}>
                <button className="flex items-center gap-1.5 px-1 py-2 font-medium transition-colors"
                  style={{ fontSize: "12px", color: activeIndex === i ? t.muted : t.text, background: "none", border: "none", cursor: "pointer" }}>
                  {item.label}
                  <span style={{ display: "inline-flex", transition: "transform 0.2s", transform: activeIndex === i ? "rotate(180deg)" : "rotate(0deg)" }}>
                    <ChevronDown />
                  </span>
                </button>
                <MegaMenu item={item} visible={activeIndex === i} />
              </div>
            ))}
            {["Inspiration", "Contact"].map((label) => (
              <a key={label} href="#" className="px-1 py-2 font-medium transition-colors"
                style={{ fontSize: "12px", color: t.text, textDecoration: "none" }}
                onMouseEnter={e => (e.currentTarget.style.color = t.muted)}
                onMouseLeave={e => (e.currentTarget.style.color = t.text)}>
                {label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <button style={{ color: t.text, background: "none", border: "none", cursor: "pointer", display: "flex", transition: "color 0.2s" }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = t.muted)}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = t.text)}>
              <UserIcon color="currentColor" />
            </button>
            <button style={{ color: t.text, background: "none", border: "none", cursor: "pointer", display: "flex", transition: "color 0.2s" }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = t.muted)}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = t.text)}>
              <CartIcon color="currentColor" />
            </button>
            <ThemeToggle />
          </div>
        </div>

        {/* ── Mobile ── */}
        <div className="flex lg:hidden items-center justify-between"
          style={{ width: "90%", margin: "0 auto", height: "56px" }}>
          <a href="#" style={{ lineHeight: 0 }}>
            <img src={logo} alt="UCPE" style={{ height: "28px", width: "auto" }} />
          </a>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <ThemeToggle />
            <Hamburger open={mobileOpen} onClick={() => setMobileOpen(!mobileOpen)} />
          </div>
        </div>
      </nav>
    </>
  );
}