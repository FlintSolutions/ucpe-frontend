import { useState, useRef, useEffect } from "react";
// import logo from "../assets/logo.png";
import logo from "../assets/logo.webp";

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

const CartIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
    <line x1="3" y1="6" x2="21" y2="6"/>
    <path d="M16 10a4 4 0 01-8 0"/>
  </svg>
);

const UserIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>
);

const ChevronDown = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9"/>
  </svg>
);

function MegaMenu({ item, visible }: { item: NavItem; visible: boolean }) {
  return (
    <div
      className={`fixed left-0 right-0 bg-[#1A1C1B] border-t border-b border-[#2e3330] shadow-2xl transition-all duration-200 ${
        visible ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
      }`}
      style={{ top: "64px", zIndex: 100 }}
    >
      <div className="max-w-[1400px] mx-auto px-6 py-8">
        <div
          className="grid gap-x-6 gap-y-6"
          style={{
            gridTemplateColumns: `repeat(${Math.min(item.columns.length, 10)}, minmax(0, 1fr))`,
          }}
        >
          {item.columns.map((col, ci) => (
            <div key={ci}>
              <h4 className="text-white text-xs font-semibold uppercase tracking-widest mb-3 pb-2 border-b border-[#2e3330]">
                {col.name}
              </h4>
              <ul className="space-y-2">
                {col.items.map((sub, si) => (
                  <li key={si}>
                    <a href="#" className="text-[#9aaa9f] text-sm hover:text-white transition-colors">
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

export default function Navbar() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMouseEnter = (i: number) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setActiveIndex(i);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => setActiveIndex(null), 150);
  };

  useEffect(() => {
    return () => { if (timeoutRef.current) clearTimeout(timeoutRef.current); };
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActiveIndex(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <>
      {activeIndex !== null && (
        <div
          className="fixed inset-0 z-40"
          style={{ top: "64px" }}
          onClick={() => setActiveIndex(null)}
        />
      )}

      <nav ref={navRef} className="fixed top-0 left-0 right-0 z-50 bg-[#1A1C1B] border-b border-[#2e3330]">
        <div className="w-[1400px] mx-auto  h-16 flex items-center justify-between">

          {/* LEFT: Logo */}
          <a href="#">
            <img src={logo} alt="UCPE" className="h-10 w-auto" />
          </a>

          {/* CENTER: Nav links */}
          <div className="flex items-center gap-1">
            {NAV_ITEMS.map((item, i) => (
              <div
                key={i}
                onMouseEnter={() => handleMouseEnter(i)}
                onMouseLeave={handleMouseLeave}
              >
                <button
                  className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition-colors ${
                    activeIndex === i ? "text-white" : "text-[#9aaa9f] hover:text-white"
                  }`}
                >
                  {item.label}
                  <span className={`transition-transform duration-200 ${activeIndex === i ? "rotate-180" : ""}`}>
                    <ChevronDown />
                  </span>
                </button>
                <MegaMenu item={item} visible={activeIndex === i} />
              </div>
            ))}
          </div>

          {/* RIGHT: Inspiration + User + Cart */}
          <div className="flex items-center gap-4">
            <a href="#" className="text-sm text-[#9aaa9f] hover:text-white transition-colors">
              Inspiration
            </a>
            <button className="text-[#9aaa9f] hover:text-white transition-colors">
              <UserIcon />
            </button>
            <button className="text-[#9aaa9f] hover:text-white transition-colors">
              <CartIcon />
            </button>
          </div>

        </div>
      </nav>
    </>
  );
}