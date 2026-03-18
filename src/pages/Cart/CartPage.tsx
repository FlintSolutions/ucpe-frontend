import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";
import {
  ChevronLeft, Trash2, Minus, Plus, Package, Check, Loader,
  Calendar, MapPin, RotateCcw, ClipboardList, ChevronRight,
  AlertCircle, ChevronDown,
} from "lucide-react";

// ── palette ───────────────────────────────────────────────────────────────────
const c = {
  text: "#0f0f0f",
  muted: "#929292",
  surface: "#ffffff",
  bg: "#f7f7f7",
  bg2: "#eeeeee",
  line: "#e8e8e8",
  red: "#e53535",
  redLight: "#fff5f5",
  green: "#16a34a",
  amber: "#92400e",
  amberBg: "#fffbeb",
  amberBorder: "#fde68a",
};

const BASE_WIDTH = 1440;
const MOBILE_BREAKPOINT = 768;
const LS_KEY = "devis_form_v1";
const LS_STEP_KEY = "devis_step_v1";

// ── hooks ─────────────────────────────────────────────────────────────────────
function useIsMobile() {
  const [v, setV] = useState(() => window.innerWidth < MOBILE_BREAKPOINT);
  useEffect(() => {
    const fn = () => setV(window.innerWidth < MOBILE_BREAKPOINT);
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);
  return v;
}

function useZoom() {
  const [zoom, setZoom] = useState(1);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < MOBILE_BREAKPOINT);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scaledHeight, setScaledHeight] = useState<number | undefined>(undefined);

  useEffect(() => {
    const update = () => {
      const mobile = window.innerWidth < MOBILE_BREAKPOINT;
      setIsMobile(mobile);
      setZoom(mobile ? 1 : window.innerWidth / BASE_WIDTH);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isMobile) { setScaledHeight(undefined); return; }
    const el = innerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScaledHeight(el.scrollHeight * zoom));
    ro.observe(el);
    return () => ro.disconnect();
  }, [zoom, isMobile]);

  return { zoom, isMobile, innerRef, scaledHeight };
}

// ── helpers ───────────────────────────────────────────────────────────────────
function fmtPrice(p: number | null) {
  return p == null || isNaN(p) ? "—" : `${p.toFixed(2)} €`;
}
function clean(v: string) { return v.trim(); }
function isEmpty(v: string) { return clean(v) === ""; }

// ── Custom Date Input — DD-MM-YYYY with fixed dashes ─────────────────────────
function DateInput({
  value, onChange, error,
}: { value: string; onChange: (v: string) => void; error?: string; min?: string }) {
  // Internal state: always strings, can be empty
  const [dd, setDd] = useState(() => value ? value.split("-")[2] ?? "" : "");
  const [mm, setMm] = useState(() => value ? value.split("-")[1] ?? "" : "");
  const [yy, setYy] = useState(() => value ? value.split("-")[0] ?? "" : "");

  const dayRef = useRef<HTMLInputElement>(null);
  const monRef = useRef<HTMLInputElement>(null);
  const yrRef  = useRef<HTMLInputElement>(null);

  // Sync outward whenever any segment changes
  function emit(newDd: string, newMm: string, newYy: string) {
    if (newDd.length === 2 && newMm.length === 2 && newYy.length === 4) {
      onChange(`${newYy}-${newMm}-${newDd}`);
    } else {
      onChange("");
    }
  }

  // When external value changes (e.g. reset), re-sync internal state
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!value) { setDd(""); setMm(""); setYy(""); return; }
    const p = value.split("-");
    if (p.length === 3) { setYy(p[0]); setMm(p[1]); setDd(p[2]); }
  }, [value]);

  const border = error ? `1.5px solid ${c.red}` : `1.5px solid ${c.line}`;
  const bg     = error ? c.redLight : c.surface;

  const seg: React.CSSProperties = {
    border: "none", outline: "none", background: "transparent",
    fontSize: "13px", color: c.text, fontFamily: "inherit",
    textAlign: "center" as const, padding: 0,
    // hide spinners
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    WebkitAppearance: "none" as any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    MozAppearance: "textfield" as any,
  };

  function onlyDigits(v: string, max: number) {
    return v.replace(/\D/g, "").slice(0, max);
  }

  return (
    <div
      style={{ display: "flex", alignItems: "center", height: "40px", border, borderRadius: "8px", background: bg, paddingLeft: "12px", paddingRight: "12px", gap: "2px", cursor: "text" }}
      onClick={() => dayRef.current?.focus()}
    >
      <Calendar size={13} color={error ? c.red : c.muted} style={{ flexShrink: 0, marginRight: "6px" }} />

      {/* Day */}
      <input
        ref={dayRef}
        type="text" inputMode="numeric" placeholder="JJ" maxLength={2}
        value={dd}
        onChange={e => {
          const v = onlyDigits(e.target.value, 2);
          setDd(v); emit(v, mm, yy);
          if (v.length === 2) monRef.current?.focus();
        }}
        style={{ ...seg, width: "20px" }}
      />

      <span style={{ color: c.muted, fontSize: "13px", userSelect: "none", lineHeight: 1 }}>-</span>

      {/* Month */}
      <input
        ref={monRef}
        type="text" inputMode="numeric" placeholder="MM" maxLength={2}
        value={mm}
        onChange={e => {
          const v = onlyDigits(e.target.value, 2);
          setMm(v); emit(dd, v, yy);
          if (v.length === 2) yrRef.current?.focus();
        }}
        onKeyDown={e => { if (e.key === "Backspace" && mm === "") dayRef.current?.focus(); }}
        style={{ ...seg, width: "20px" }}
      />

      <span style={{ color: c.muted, fontSize: "13px", userSelect: "none", lineHeight: 1 }}>-</span>

      {/* Year */}
      <input
        ref={yrRef}
        type="text" inputMode="numeric" placeholder="AAAA" maxLength={4}
        value={yy}
        onChange={e => {
          const v = onlyDigits(e.target.value, 4);
          setYy(v); emit(dd, mm, v);
        }}
        onKeyDown={e => { if (e.key === "Backspace" && yy === "") monRef.current?.focus(); }}
        style={{ ...seg, width: "34px" }}
      />
    </div>
  );
}

// ── Creative Select Dropdown ──────────────────────────────────────────────────
// Custom dropdown with animated open/close, replaces native <select>
function Select({
  value, onChange, options, placeholder, error, style,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  error?: string;
  style?: React.CSSProperties;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find(o => o.value === value);

  useEffect(() => {
    function h(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  return (
    <div ref={ref} style={{ position: "relative", ...style }}>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        style={{
          width: "100%", height: "40px", padding: "0 36px 0 12px",
          border: error ? `1.5px solid ${c.red}` : `1.5px solid ${c.line}`,
          borderRadius: open ? "8px 8px 0 0" : "8px",
          background: error ? c.redLight : open ? "#fafafa" : c.surface,
          fontSize: "13px", color: selected ? c.text : c.muted,
          fontFamily: "inherit", cursor: "pointer", textAlign: "left" as const,
          transition: "border-color .15s, background .15s",
          display: "flex", alignItems: "center",
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
        }}
      >
        <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis" }}>
          {selected ? selected.label : (placeholder ?? "Choisir…")}
        </span>
      </button>
      <ChevronDown
        size={13} color={error ? c.red : c.muted}
        style={{ position: "absolute", right: "11px", top: "50%", transform: `translateY(-50%) rotate(${open ? 180 : 0}deg)`, pointerEvents: "none", transition: "transform .2s" }}
      />
      {open && (
        <div style={{
          position: "absolute", top: "100%", left: 0, right: 0, zIndex: 200,
          background: c.surface, border: `1.5px solid ${c.line}`, borderTop: `1px solid ${c.bg2}`,
          borderRadius: "0 0 8px 8px", maxHeight: "220px", overflowY: "auto",
          boxShadow: "0 8px 24px rgba(0,0,0,.10)",
          scrollbarWidth: "thin",
        }}>
          {options.map((opt, i) => (
            <div key={opt.value}
              onClick={() => { onChange(opt.value); setOpen(false); }}
              style={{
                padding: "9px 12px", fontSize: "13px", cursor: "pointer",
                color: opt.value === value ? c.text : c.muted,
                fontWeight: opt.value === value ? 600 : 400,
                background: opt.value === value ? c.bg : "transparent",
                borderBottom: i < options.length - 1 ? `1px solid ${c.bg2}` : "none",
                display: "flex", alignItems: "center", justifyContent: "space-between",
                transition: "background .1s",
              }}
              onMouseEnter={e => { if (opt.value !== value) (e.currentTarget as HTMLElement).style.background = c.bg; }}
              onMouseLeave={e => { if (opt.value !== value) (e.currentTarget as HTMLElement).style.background = "transparent"; }}
            >
              {opt.label}
              {opt.value === value && <Check size={12} strokeWidth={2.5} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── base styles ───────────────────────────────────────────────────────────────
const baseInput: React.CSSProperties = {
  width: "100%", padding: "10px 12px", borderRadius: "8px",
  border: `1.5px solid ${c.line}`, background: c.surface,
  fontSize: "13px", color: c.text, outline: "none",
  fontFamily: "inherit", boxSizing: "border-box",
  transition: "border-color .15s",
};
const errorInput: React.CSSProperties = { ...baseInput, border: `1.5px solid ${c.red}`, background: c.redLight };

function Field({ label, error, required, children, style }: {
  label: string; error?: string; required?: boolean;
  children: React.ReactNode; style?: React.CSSProperties;
}) {
  return (
    <div style={{ marginBottom: "12px", ...style }}>
      <label style={{ fontSize: "11px", fontWeight: 700, color: error ? c.red : c.muted, letterSpacing: "0.06em", textTransform: "uppercase" as const, display: "flex", alignItems: "center", gap: "4px", marginBottom: "5px" }}>
        {label}{required && <span style={{ color: c.red }}>*</span>}
      </label>
      {children}
      {error && (
        <div style={{ display: "flex", alignItems: "center", gap: "4px", marginTop: "4px" }}>
          <AlertCircle size={10} color={c.red} />
          <span style={{ fontSize: "11px", color: c.red }}>{error}</span>
        </div>
      )}
    </div>
  );
}

function TextInput({ value, onChange, placeholder, error, style, maxLength }: {
  value: string; onChange: (v: string) => void; placeholder?: string;
  error?: string; style?: React.CSSProperties; maxLength?: number;
}) {
  return (
    <input type="text" value={value} onChange={e => onChange(e.target.value)}
      placeholder={placeholder} maxLength={maxLength}
      style={{ ...(error ? errorInput : baseInput), ...style }} />
  );
}

function NumberInput({ value, onChange, min = 1, error, style }: {
  value: string; onChange: (v: string) => void; min?: number; error?: string; style?: React.CSSProperties;
}) {
  return (
    <input type="number" value={value} min={min} onChange={e => onChange(e.target.value)}
      style={{ ...(error ? errorInput : baseInput), ...style }} />
  );
}

function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ background: c.surface, border: `1px solid ${c.line}`, borderRadius: "10px", padding: "16px", marginBottom: "12px", ...style }}>
      {children}
    </div>
  );
}

function RadioCard({ name, value, checked, onChange, title, description, extra }: {
  name: string; value: string; checked: boolean; onChange: () => void;
  title: React.ReactNode; description?: React.ReactNode; extra?: React.ReactNode;
}) {
  return (
    <div onClick={onChange} style={{ border: `1.5px solid ${checked ? c.text : c.line}`, borderRadius: "10px", padding: "14px", cursor: "pointer", background: checked ? "#fafafa" : c.surface, transition: "all .15s", flex: 1, minWidth: "240px" }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
        <div style={{ width: "17px", height: "17px", borderRadius: "50%", border: `2px solid ${checked ? c.text : c.line}`, background: checked ? c.text : "transparent", flexShrink: 0, marginTop: "1px", display: "flex", alignItems: "center", justifyContent: "center", transition: "all .15s" }}>
          {checked && <div style={{ width: "5px", height: "5px", borderRadius: "50%", background: "#fff" }} />}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: "13px", fontWeight: 600, color: c.text, marginBottom: "2px" }}>{title}</div>
          {description && <div style={{ fontSize: "11px", color: c.muted, lineHeight: 1.5 }}>{description}</div>}
          {checked && extra && <div style={{ marginTop: "10px" }}>{extra}</div>}
        </div>
      </div>
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} style={{ display: "none" }} />
    </div>
  );
}

// ── StepBar ───────────────────────────────────────────────────────────────────
const STEPS = [
  { icon: Calendar, label: "Événement" },
  { icon: MapPin, label: "Livraison" },
  { icon: RotateCcw, label: "Reprise" },
  { icon: ClipboardList, label: "Récap" },
];

function StepBar({ current, onClick }: { current: number; onClick: (i: number) => void }) {
  return (
    <div style={{ display: "flex", alignItems: "center", marginBottom: "20px", background: c.surface, border: `1px solid ${c.line}`, borderRadius: "10px", padding: "3px" }}>
      {STEPS.map((s, i) => {
        const active = i === current;
        const done = i < current;
        return (
          <button key={i} onClick={() => done && onClick(i)} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "5px", padding: "9px 4px", borderRadius: "7px", border: "none", cursor: done ? "pointer" : "default", background: active ? c.text : "transparent", color: active ? "#fff" : done ? c.text : c.muted, fontSize: "12px", fontWeight: 600, fontFamily: "inherit", transition: "all .2s" }}>
            <div style={{ width: "17px", height: "17px", borderRadius: "50%", flexShrink: 0, background: active ? "rgba(255,255,255,0.2)" : done ? c.text : c.bg2, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {done ? <Check size={9} color="#fff" strokeWidth={3} /> : <span style={{ fontSize: "9px", fontWeight: 800, color: active ? "#fff" : c.muted }}>{i + 1}</span>}
            </div>
            <span>{s.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// ── CartItemRow ───────────────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CartItemRow({ item, onRemove, onUpdateQty }: { item: any; onRemove: () => void; onUpdateQty: (q: number) => void }) {
  return (
    <div style={{ display: "flex", gap: "10px", padding: "12px 0", borderBottom: `1px solid ${c.line}`, alignItems: "flex-start" }}>
      <Link to={`/produit/${item.slug}`} style={{ textDecoration: "none", flexShrink: 0 }}>
        <div style={{ width: "52px", height: "52px", borderRadius: "7px", overflow: "hidden", background: c.bg2, border: `1px solid ${c.line}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {item.image ? <img src={item.image} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt={item.title} /> : <Package size={18} color={c.muted} />}
        </div>
      </Link>
      <div style={{ flex: 1, minWidth: 0 }}>
        <Link to={`/produit/${item.slug}`} style={{ textDecoration: "none" }}>
          <div style={{ fontSize: "12px", fontWeight: 600, color: c.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</div>
        </Link>
        <div style={{ fontSize: "12px", fontWeight: 700, color: c.text, marginTop: "3px" }}>{fmtPrice(item.price)}</div>
        <div style={{ display: "flex", alignItems: "center", gap: "5px", marginTop: "6px" }}>
          <button onClick={() => onUpdateQty(Math.max(1, item.quantity - 1))} style={{ width: "24px", height: "24px", borderRadius: "5px", border: `1px solid ${c.line}`, background: "transparent", color: c.muted, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><Minus size={10} /></button>
          <span style={{ fontSize: "12px", fontWeight: 600, color: c.text, minWidth: "20px", textAlign: "center" }}>{item.quantity}</span>
          <button onClick={() => onUpdateQty(item.quantity + 1)} style={{ width: "24px", height: "24px", borderRadius: "5px", border: `1px solid ${c.line}`, background: "transparent", color: c.muted, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><Plus size={10} /></button>
        </div>
      </div>
      <button onClick={onRemove} style={{ width: "26px", height: "26px", borderRadius: "5px", border: "none", background: c.bg2, color: c.red, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}><Trash2 size={10} /></button>
    </div>
  );
}

// ── Form data ─────────────────────────────────────────────────────────────────
interface FormData {
  dateEvenement: string; nombreJours: string;
  livraisonZone: "paris" | "oise" | "autre" | "enlevement"; autreDept: string;
  dateLivraison: string; typeLivraison: "ECO" | "PREMIUM";
  ecoSlotLivraison: "am" | "pm"; heurePremiumLivraison: string;
  suppSamediLivraison: boolean; suppDimancheLivraison: boolean;
  marche: boolean; ascenseur: boolean; accesPlat: boolean; ascenseurDims: string;
  lieuNom: string; lieuAdresse1: string; lieuAdresse2: string;
  lieuCP: string; lieuVille: string; lieuContact: string;
  lieuTelFixe: string; lieuTelPortable: string;
  installationPar: "pro" | "client" | "none";
  dateRetour: string; typeReprise: "ECO" | "PREMIUM";
  ecoSlotReprise: "am" | "pm"; heurePremiumReprise: string;
  suppSamediReprise: boolean; suppDimancheReprise: boolean;
  codePromo: string; cgv: boolean;
}

const defaultForm: FormData = {
  dateEvenement: "", nombreJours: "1",
  livraisonZone: "paris", autreDept: "", dateLivraison: "", typeLivraison: "ECO",
  ecoSlotLivraison: "am", heurePremiumLivraison: "", suppSamediLivraison: false, suppDimancheLivraison: false,
  marche: false, ascenseur: false, accesPlat: false, ascenseurDims: "",
  lieuNom: "", lieuAdresse1: "", lieuAdresse2: "", lieuCP: "", lieuVille: "",
  lieuContact: "", lieuTelFixe: "", lieuTelPortable: "", installationPar: "none",
  dateRetour: "", typeReprise: "ECO", ecoSlotReprise: "am", heurePremiumReprise: "",
  suppSamediReprise: false, suppDimancheReprise: false, codePromo: "", cgv: false,
};

type Errors = Partial<Record<keyof FormData, string>>;

function validateStep(step: number, form: FormData): Errors {
  const errs: Errors = {};
  if (step === 0) {
    if (isEmpty(form.dateEvenement)) errs.dateEvenement = "Date de l'événement requise";
    if (isEmpty(form.nombreJours) || Number(form.nombreJours) < 1) errs.nombreJours = "Minimum 1 jour";
  }
  if (step === 1) {
    if (form.livraisonZone === "autre" && isEmpty(form.autreDept)) errs.autreDept = "Sélectionnez un département";
    if (isEmpty(form.dateLivraison)) errs.dateLivraison = "Date de livraison requise";
    if (form.typeLivraison === "PREMIUM" && isEmpty(form.heurePremiumLivraison)) errs.heurePremiumLivraison = "Heure requise";
    if (isEmpty(form.lieuNom)) errs.lieuNom = "Nom du lieu requis";
    if (isEmpty(form.lieuAdresse1)) errs.lieuAdresse1 = "Adresse requise";
    if (isEmpty(form.lieuCP)) errs.lieuCP = "Code postal requis";
    if (isEmpty(form.lieuVille)) errs.lieuVille = "Ville requise";
    if (isEmpty(form.lieuContact)) errs.lieuContact = "Contact requis";
    if (isEmpty(form.lieuTelPortable)) errs.lieuTelPortable = "Téléphone requis";
    if (form.installationPar === "none") errs.installationPar = "Précisez qui s'occupe de l'installation";
  }
  if (step === 2) {
    if (isEmpty(form.dateRetour)) errs.dateRetour = "Date de reprise requise";
    if (form.typeReprise === "PREMIUM" && isEmpty(form.heurePremiumReprise)) errs.heurePremiumReprise = "Heure requise";
  }
  return errs;
}

const DEPTS = [
  "01 - Ain","02 - Aisne","03 - Allier","04 - Alpes-de-Haute-Provence",
  "05 - Hautes-Alpes","06 - Alpes-Maritimes","07 - Ardèche","08 - Ardennes",
  "09 - Ariège","10 - Aube","11 - Aude","12 - Aveyron",
  "13 - Bouches-du-Rhône","14 - Calvados","15 - Cantal","16 - Charente",
  "17 - Charente-Maritime","18 - Cher","19 - Corrèze","21 - Côte-d'Or",
  "22 - Côtes-d'Armor","23 - Creuse","24 - Dordogne","25 - Doubs",
  "26 - Drôme","27 - Eure","28 - Eure-et-Loir","29 - Finistère",
  "2A - Corse-du-Sud","2B - Haute-Corse","30 - Gard","31 - Haute-Garonne",
  "32 - Gers","33 - Gironde","34 - Hérault","35 - Ille-et-Vilaine",
  "36 - Indre","37 - Indre-et-Loire","38 - Isère","39 - Jura",
  "40 - Landes","41 - Loir-et-Cher","42 - Loire","43 - Haute-Loire",
  "44 - Loire-Atlantique","45 - Loiret","46 - Lot","47 - Lot-et-Garonne",
  "48 - Lozère","49 - Maine-et-Loire","50 - Manche","51 - Marne",
  "52 - Haute-Marne","53 - Mayenne","54 - Meurthe-et-Moselle","55 - Meuse",
  "56 - Morbihan","57 - Moselle","58 - Nièvre","59 - Nord",
  "61 - Orne","62 - Pas-de-Calais","63 - Puy-de-Dôme","64 - Pyrénées-Atlantiques",
  "65 - Hautes-Pyrénées","66 - Pyrénées-Orientales","67 - Bas-Rhin","68 - Haut-Rhin",
  "69 - Rhône","70 - Haute-Saône","71 - Saône-et-Loire","72 - Sarthe",
  "73 - Savoie","74 - Haute-Savoie","75 - Paris","76 - Seine-Maritime",
  "77 - Seine-et-Marne","78 - Yvelines","79 - Deux-Sèvres","80 - Somme",
  "81 - Tarn","82 - Tarn-et-Garonne","83 - Var","84 - Vaucluse",
  "85 - Vendée","86 - Vienne","87 - Haute-Vienne","88 - Vosges",
  "89 - Yonne","90 - Territoire de Belfort","91 - Essonne","92 - Hauts-de-Seine",
  "93 - Seine-Saint-Denis","94 - Val-de-Marne","95 - Val-d'Oise",
];

const DEPT_OPTIONS = [{ value: "", label: "Autre département…" }, ...DEPTS.map(d => ({ value: d.split(" - ")[0], label: d }))];
const HOURS = Array.from({ length: 17 }, (_, i) => i + 5);
const HOUR_OPTIONS = [{ value: "", label: "Choisir une heure…" }, ...HOURS.map(h => ({ value: String(h).padStart(2, "0"), label: h === 12 ? "midi" : `${h}h00` }))];

// ── Checkbox ──────────────────────────────────────────────────────────────────
function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label style={{ display: "flex", alignItems: "flex-start", gap: "8px", fontSize: "12px", color: c.muted, cursor: "pointer" }}>
      <div onClick={() => onChange(!checked)} style={{ width: "15px", height: "15px", borderRadius: "4px", flexShrink: 0, marginTop: "1px", border: `2px solid ${checked ? c.text : c.line}`, background: checked ? c.text : "transparent", display: "flex", alignItems: "center", justifyContent: "center", transition: "all .15s", cursor: "pointer" }}>
        {checked && <Check size={9} color="#fff" strokeWidth={3} />}
      </div>
      <span>{label}</span>
    </label>
  );
}

// ── Inline Radio pills ────────────────────────────────────────────────────────
function RadioPills({ value, options, onChange }: {
  name: string; value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
      {options.map(opt => (
        <button key={opt.value} type="button" onClick={() => onChange(opt.value)}
          style={{ padding: "7px 14px", borderRadius: "7px", border: `1.5px solid ${value === opt.value ? c.text : c.line}`, background: value === opt.value ? c.text : c.surface, color: value === opt.value ? "#fff" : c.muted, fontSize: "12px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit", transition: "all .15s" }}>
          {opt.label}
        </button>
      ))}
    </div>
  );
}

// ── Section title ─────────────────────────────────────────────────────────────
const sectionTitle = (icon: React.ReactNode, label: string) => (
  <div style={{ fontSize: "12px", fontWeight: 700, color: c.text, letterSpacing: "0.04em", marginBottom: "14px", display: "flex", alignItems: "center", gap: "7px" }}>
    {icon} {label}
  </div>
);

// ═════════════════════════════════════════════════════════════════════════════
// MAIN
// ═════════════════════════════════════════════════════════════════════════════
export default function CartPage() {
  const { items, removeItem, updateQuantity, clearCart, total } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const topRef = useRef<HTMLDivElement>(null);
  const { zoom, isMobile: zoomIsMobile, innerRef, scaledHeight } = useZoom();

  const [form, setForm] = useState<FormData>(() => {
    try { const s = localStorage.getItem(LS_KEY); return s ? { ...defaultForm, ...JSON.parse(s) } : defaultForm; }
    catch { return defaultForm; }
  });
  const [step, setStep] = useState(() => { try { return Number(localStorage.getItem(LS_STEP_KEY)) || 0; } catch { return 0; } });
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [touched, setTouched] = useState(false);

  // eslint-disable-next-line no-empty
  useEffect(() => { try { localStorage.setItem(LS_KEY, JSON.stringify(form)); } catch {} }, [form]);
  // eslint-disable-next-line no-empty
  useEffect(() => { try { localStorage.setItem(LS_STEP_KEY, String(step)); } catch {} }, [step]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const set = (field: keyof FormData, value: any) => setForm(f => ({ ...f, [field]: value }));
  const scrollTop = () => { window.scrollTo({ top: 0, behavior: "smooth" }); };

  const goNext = () => {
    setTouched(true);
    const errs = validateStep(step, form);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      const firstErr = document.querySelector("[data-error='true']");
      firstErr?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setErrors({}); setTouched(false);
    setStep(s => s + 1); scrollTop();
  };

  const goTo = (i: number) => { setErrors({}); setTouched(false); setStep(i); scrollTop(); };

  const handleSubmit = async () => {
    if (!user) { navigate(`/login?next=${encodeURIComponent("/cart")}`); return; }
    if (!form.cgv) return;
    setSubmitting(true);
    try {
      await api.post("/api/devis", {
        items: items.map(i => ({ productId: i.productId, quantity: i.quantity })),
        dateEvenement: clean(form.dateEvenement), nombreJours: Number(form.nombreJours),
        delivery: { zone: form.livraisonZone, autreDept: form.autreDept, date: form.dateLivraison, type: form.typeLivraison, ecoSlot: form.ecoSlotLivraison, heurePremium: form.heurePremiumLivraison, suppSamedi: form.suppSamediLivraison, suppDimanche: form.suppDimancheLivraison, marche: form.marche, ascenseur: form.ascenseur, accesPlat: form.accesPlat, ascenseurDims: form.ascenseurDims, lieuNom: clean(form.lieuNom), lieuAdresse1: clean(form.lieuAdresse1), lieuAdresse2: clean(form.lieuAdresse2), lieuCP: clean(form.lieuCP), lieuVille: clean(form.lieuVille), lieuContact: clean(form.lieuContact), lieuTelFixe: clean(form.lieuTelFixe), lieuTelPortable: clean(form.lieuTelPortable), installationPar: form.installationPar },
        pickup: { date: form.dateRetour, type: form.typeReprise, ecoSlot: form.ecoSlotReprise, heurePremium: form.heurePremiumReprise, suppSamedi: form.suppSamediReprise, suppDimanche: form.suppDimancheReprise },
        codePromo: clean(form.codePromo) || undefined,
      });
      setSubmitted(true); clearCart();
      // eslint-disable-next-line no-empty
      try { localStorage.removeItem(LS_KEY); localStorage.removeItem(LS_STEP_KEY); } catch {}
      setTimeout(() => navigate("/dashboard/devis"), 2500);
    } catch (e) {
      console.error(e); alert("Erreur lors de la soumission. Veuillez réessayer.");
    } finally { setSubmitting(false); }
  };

  const zoneLabel = form.livraisonZone === "paris" ? "Paris-RP" : form.livraisonZone === "oise" ? "Oise" : form.livraisonZone === "enlevement" ? "Enlèvement dépôt (95)" : form.autreDept ? `Dept. ${form.autreDept}` : "Autre département";
  const hasErrors = Object.keys(errors).length > 0;

  // ── Empty / Submitted states ─────────────────────────────────────────────
  const EmptyState = (
    <div style={{ textAlign: "center", padding: "64px 24px" }}>
      <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: c.bg2, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
        <Package size={28} color={c.muted} />
      </div>
      <p style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: 700, color: c.text }}>Votre panier est vide</p>
      <p style={{ margin: "0 0 20px", fontSize: "13px", color: c.muted }}>Commencez à explorer nos produits</p>
      <button onClick={() => navigate("/products")} style={{ padding: "11px 28px", borderRadius: "9px", border: "none", background: c.text, color: "#fff", fontSize: "13px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
        Continuer vos achats
      </button>
    </div>
  );

  const SuccessState = (
    <div style={{ textAlign: "center", padding: "64px 24px" }}>
      <div style={{ width: "80px", height: "80px", borderRadius: "50%", background: c.green, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
        <Check size={40} color="#fff" strokeWidth={2.5} />
      </div>
      <p style={{ margin: "0 0 6px", fontSize: "20px", fontWeight: 800, color: c.text }}>Demande envoyée !</p>
      <p style={{ margin: 0, fontSize: "13px", color: c.muted }}>Redirection vers vos demandes en cours…</p>
    </div>
  );

  // ── Error banner ─────────────────────────────────────────────────────────
  const ErrorBanner = hasErrors && touched ? (
    <div style={{ background: c.redLight, border: `1px solid ${c.red}`, borderRadius: "8px", padding: "10px 14px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
      <AlertCircle size={14} color={c.red} style={{ flexShrink: 0 }} />
      <span style={{ fontSize: "12px", color: c.red, fontWeight: 600 }}>Veuillez remplir tous les champs obligatoires.</span>
    </div>
  ) : null;

  // ── STEP 1 ───────────────────────────────────────────────────────────────
  const Step1 = (
    <div>
      {sectionTitle(<Calendar size={13} />, "Informations sur la location")}
      <Card>
        <Field label="Date de l'événement" error={errors.dateEvenement} required>
          <div data-error={!!errors.dateEvenement}>
            <DateInput value={form.dateEvenement} onChange={v => set("dateEvenement", v)} error={errors.dateEvenement} />
          </div>
        </Field>
        <Field label="Nombre de jours" error={errors.nombreJours} required style={{ marginBottom: 0 }}>
          <NumberInput value={form.nombreJours} onChange={v => set("nombreJours", v)} min={1} error={errors.nombreJours} style={{ maxWidth: "120px" }} />
        </Field>
      </Card>
      <div style={{ background: c.amberBg, border: `1px solid ${c.amberBorder}`, borderRadius: "8px", padding: "11px 14px", fontSize: "12px", color: c.amber, lineHeight: 1.6 }}>
        <strong>À noter :</strong> Les tarifs sont valables pour une location jusqu'à 3 jours. Pour une durée plus longue, le tarif sera ajusté sur votre devis.
      </div>
    </div>
  );

  // ── STEP 2 ───────────────────────────────────────────────────────────────
  const Step2 = (
    <div>
      {sectionTitle(<MapPin size={13} />, "La livraison du matériel")}

      <Card>
        <div style={{ fontSize: "11px", fontWeight: 700, color: c.muted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "10px" }}>Zone de livraison <span style={{ color: c.red }}>*</span></div>
        <RadioPills
          name="livraisonZone"
          value={form.livraisonZone}
          options={[
            { value: "paris", label: "Paris-RP" },
            { value: "oise", label: "Oise" },
            { value: "enlevement", label: "Enlèvement dépôt (95)" },
            { value: "autre", label: "Autre département" },
          ]}
          onChange={v => set("livraisonZone", v)}
        />
        {form.livraisonZone === "autre" && (
          <div style={{ marginTop: "10px" }} data-error={!!errors.autreDept}>
            <Select
              value={form.autreDept}
              onChange={v => set("autreDept", v)}
              options={DEPT_OPTIONS}
              error={errors.autreDept}
              style={{ maxWidth: "280px" }}
            />
            {errors.autreDept && <div style={{ display: "flex", alignItems: "center", gap: "4px", marginTop: "4px" }}><AlertCircle size={10} color={c.red} /><span style={{ fontSize: "11px", color: c.red }}>{errors.autreDept}</span></div>}
          </div>
        )}
      </Card>

      <Card>
        <Field label="Date de livraison" error={errors.dateLivraison} required style={{ marginBottom: 0 }}>
          <div data-error={!!errors.dateLivraison}><DateInput value={form.dateLivraison} onChange={v => set("dateLivraison", v)} error={errors.dateLivraison} /></div>
        </Field>
      </Card>

      <Card>
        <div style={{ fontSize: "11px", fontWeight: 700, color: c.muted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "10px" }}>Type de livraison <span style={{ color: c.red }}>*</span></div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <RadioCard name="typeLivraison" value="ECO" checked={form.typeLivraison === "ECO"} onChange={() => set("typeLivraison", "ECO")}
            title="Économique sans RDV — sur devis" description="Lun–Ven, créneau matin ou après-midi"
            extra={
              <RadioPills name="ecoSlotLivraison" value={form.ecoSlotLivraison} onChange={v => set("ecoSlotLivraison", v)}
                options={[{ value: "am", label: "09h–13h" }, { value: "pm", label: "13h–18h" }]} />
            }
          />
          <RadioCard name="typeLivraison" value="PREMIUM" checked={form.typeLivraison === "PREMIUM"} onChange={() => set("typeLivraison", "PREMIUM")}
            title="Premium avec RDV — sur devis" description="Entre 5h et 21h, Lun–Ven"
            extra={
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <Field label="Heure souhaitée" error={errors.heurePremiumLivraison} required style={{ marginBottom: 0 }}>
                  <Select value={form.heurePremiumLivraison} onChange={v => set("heurePremiumLivraison", v)} options={HOUR_OPTIONS} error={errors.heurePremiumLivraison} style={{ maxWidth: "160px" }} />
                </Field>
                <Checkbox checked={form.suppSamediLivraison} onChange={v => set("suppSamediLivraison", v)} label="Supplément 29 € HT — livraison samedi" />
                <Checkbox checked={form.suppDimancheLivraison} onChange={v => set("suppDimancheLivraison", v)} label="Supplément 135 € HT — dimanche / jours fériés / nuit" />
              </div>
            }
          />
        </div>
      </Card>

      <Card>
        <div style={{ fontSize: "11px", fontWeight: 700, color: c.muted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "10px" }}>Accès au lieu</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginBottom: "10px" }}>
          <Checkbox checked={form.marche} onChange={v => set("marche", v)} label="Plus de 3 marches" />
          <Checkbox checked={form.ascenseur} onChange={v => set("ascenseur", v)} label="Ascenseur disponible" />
          <Checkbox checked={form.accesPlat} onChange={v => set("accesPlat", v)} label="Accès plat" />
        </div>
        {form.ascenseur && (
          <Field label="Dimensions ascenseur (cm)" style={{ marginBottom: 0 }}>
            <TextInput value={form.ascenseurDims} onChange={v => set("ascenseurDims", v)} placeholder="ex: 100 × 140 × 220" />
          </Field>
        )}
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "12px" }}>
        <Card style={{ margin: 0 }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: c.muted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "12px" }}>Lieu de l'événement</div>
          <Field label="Nom / Lieu" error={errors.lieuNom} required><TextInput value={form.lieuNom} onChange={v => set("lieuNom", v)} placeholder="Château, salle…" error={errors.lieuNom} /></Field>
          <Field label="Adresse" error={errors.lieuAdresse1} required><TextInput value={form.lieuAdresse1} onChange={v => set("lieuAdresse1", v)} placeholder="Ligne 1" error={errors.lieuAdresse1} /></Field>
          <Field label="Complément"><TextInput value={form.lieuAdresse2} onChange={v => set("lieuAdresse2", v)} placeholder="Ligne 2 (optionnel)" /></Field>
          <div style={{ display: "grid", gridTemplateColumns: "90px 1fr", gap: "8px" }}>
            <Field label="CP" error={errors.lieuCP} required style={{ marginBottom: 0 }}><TextInput value={form.lieuCP} onChange={v => set("lieuCP", v)} placeholder="75000" error={errors.lieuCP} maxLength={5} /></Field>
            <Field label="Ville" error={errors.lieuVille} required style={{ marginBottom: 0 }}><TextInput value={form.lieuVille} onChange={v => set("lieuVille", v)} placeholder="Paris" error={errors.lieuVille} /></Field>
          </div>
        </Card>
        <Card style={{ margin: 0 }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: c.muted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "12px" }}>Contact sur place</div>
          <Field label="Nom du contact" error={errors.lieuContact} required><TextInput value={form.lieuContact} onChange={v => set("lieuContact", v)} placeholder="Prénom Nom" error={errors.lieuContact} /></Field>
          <Field label="Tél. fixe"><TextInput value={form.lieuTelFixe} onChange={v => set("lieuTelFixe", v)} placeholder="01 XX XX XX XX" /></Field>
          <Field label="Tél. portable" error={errors.lieuTelPortable} required style={{ marginBottom: 0 }}><TextInput value={form.lieuTelPortable} onChange={v => set("lieuTelPortable", v)} placeholder="06 XX XX XX XX" error={errors.lieuTelPortable} /></Field>
        </Card>
      </div>

      <Card style={{ border: errors.installationPar ? `1.5px solid ${c.red}` : `1px solid ${c.line}` }}>
        <div style={{ fontSize: "11px", fontWeight: 700, color: errors.installationPar ? c.red : c.muted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "10px" }}>Installation <span style={{ color: c.red }}>*</span></div>
        <RadioPills name="installationPar" value={form.installationPar}
          options={[{ value: "pro", label: "Par Solutions-Événements (supplément)" }, { value: "client", label: "Par vos soins" }]}
          onChange={v => set("installationPar", v)} />
        {errors.installationPar && <div style={{ display: "flex", alignItems: "center", gap: "4px", marginTop: "8px" }} data-error="true"><AlertCircle size={10} color={c.red} /><span style={{ fontSize: "11px", color: c.red }}>{errors.installationPar}</span></div>}
        <p style={{ margin: "10px 0 0", fontSize: "11px", color: c.muted, lineHeight: 1.5 }}>La livraison ne comprend pas le montage/démontage du matériel.</p>
      </Card>

      <div style={{ fontSize: "11px", color: c.muted, lineHeight: 1.7, padding: "12px 14px", background: c.bg, borderRadius: "8px", border: `1px solid ${c.line}` }}>
        <strong style={{ color: c.text }}>Conditions principales :</strong>
        <ul style={{ margin: "6px 0 0", paddingLeft: "14px" }}>
          <li>Livraison jusqu'au dernier mètre, dans la limite de 50 m.</li>
          <li>L'accès doit être plat et sans marche (supplément manutention disponible).</li>
          <li>Immobilisation &gt; 1h sur place : supplément 45 €/h entamée.</li>
        </ul>
      </div>
    </div>
  );

  // ── STEP 3 ───────────────────────────────────────────────────────────────
  const Step3 = (
    <div>
      {sectionTitle(<RotateCcw size={13} />, "La reprise du matériel")}
      <Card>
        <Field label="Date de reprise" error={errors.dateRetour} required style={{ marginBottom: 0 }}>
          <div data-error={!!errors.dateRetour}><DateInput value={form.dateRetour} onChange={v => set("dateRetour", v)} error={errors.dateRetour} /></div>
        </Field>
      </Card>
      <Card>
        <div style={{ fontSize: "11px", fontWeight: 700, color: c.muted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "10px" }}>Type de reprise <span style={{ color: c.red }}>*</span></div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <RadioCard name="typeReprise" value="ECO" checked={form.typeReprise === "ECO"} onChange={() => set("typeReprise", "ECO")}
            title="Économique sans RDV — 88 € HT" description="Lun–Ven, créneau matin ou après-midi"
            extra={<RadioPills name="ecoSlotReprise" value={form.ecoSlotReprise} onChange={v => set("ecoSlotReprise", v)} options={[{ value: "am", label: "09h–13h" }, { value: "pm", label: "13h–18h" }]} />}
          />
          <RadioCard name="typeReprise" value="PREMIUM" checked={form.typeReprise === "PREMIUM"} onChange={() => set("typeReprise", "PREMIUM")}
            title="Premium avec RDV — 138 € HT" description="Entre 5h et 21h, Lun–Ven"
            extra={
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <Field label="Heure souhaitée" error={errors.heurePremiumReprise} required style={{ marginBottom: 0 }}>
                  <Select value={form.heurePremiumReprise} onChange={v => set("heurePremiumReprise", v)} options={HOUR_OPTIONS} error={errors.heurePremiumReprise} style={{ maxWidth: "160px" }} />
                </Field>
                <Checkbox checked={form.suppSamediReprise} onChange={v => set("suppSamediReprise", v)} label="Supplément 29 € HT — reprise samedi" />
                <Checkbox checked={form.suppDimancheReprise} onChange={v => set("suppDimancheReprise", v)} label="Supplément 135 € HT — dimanche / jours fériés / nuit" />
              </div>
            }
          />
        </div>
      </Card>
    </div>
  );

  // ── STEP 4 ───────────────────────────────────────────────────────────────
  const Step4 = (
    <div>
      {sectionTitle(<ClipboardList size={13} />, "Récapitulatif & Validation")}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "12px" }}>
        {[
          {
            title: "Votre panier",
            content: <div>{items.map(item => <div key={item.productId} style={{ fontSize: "12px", color: c.muted, marginTop: "3px" }}>{item.title} <span style={{ color: c.text, fontWeight: 600 }}>× {item.quantity}</span></div>)}</div>,
          },
          {
            title: "Événement",
            content: <div style={{ fontSize: "12px", color: c.text, lineHeight: 1.7 }}><div><span style={{ color: c.muted }}>Date :</span> {form.dateEvenement || "—"}</div><div><span style={{ color: c.muted }}>Durée :</span> {form.nombreJours} jour{Number(form.nombreJours) > 1 ? "s" : ""}</div></div>,
          },
          {
            title: `Livraison — ${zoneLabel}`,
            content: <div style={{ fontSize: "12px", color: c.text, lineHeight: 1.7 }}><div><span style={{ color: c.muted }}>Date :</span> {form.dateLivraison || "—"}</div><div><span style={{ color: c.muted }}>Type :</span> {form.typeLivraison === "ECO" ? `Éco — ${form.ecoSlotLivraison === "am" ? "09h–13h" : "13h–18h"}` : `Premium — ${form.heurePremiumLivraison ? `${form.heurePremiumLivraison}h` : "—"}`}</div>{form.lieuVille && <div><span style={{ color: c.muted }}>Lieu :</span> {form.lieuNom}, {form.lieuVille}</div>}</div>,
          },
          {
            title: `Reprise — ${zoneLabel}`,
            content: <div style={{ fontSize: "12px", color: c.text, lineHeight: 1.7 }}><div><span style={{ color: c.muted }}>Date :</span> {form.dateRetour || "—"}</div><div><span style={{ color: c.muted }}>Type :</span> {form.typeReprise === "ECO" ? `Éco — ${form.ecoSlotReprise === "am" ? "09h–13h" : "13h–18h"}` : `Premium — ${form.heurePremiumReprise ? `${form.heurePremiumReprise}h` : "—"}`}</div></div>,
          },
        ].map(card => (
          <Card key={card.title} style={{ margin: 0 }}>
            <div style={{ fontSize: "10px", fontWeight: 700, color: c.muted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "8px" }}>{card.title}</div>
            {card.content}
          </Card>
        ))}
      </div>

      <Card>
        <Field label="Code avantage" style={{ marginBottom: 0 }}>
          <TextInput value={form.codePromo} onChange={v => set("codePromo", v)} placeholder="Saisissez votre code…" maxLength={20} style={{ maxWidth: "260px" }} />
        </Field>
      </Card>

      <Card>
        <p style={{ fontSize: "12px", color: c.muted, margin: "0 0 14px", lineHeight: 1.6 }}>
          Pour finaliser votre demande, cliquez ci-dessous. Nous répondons sous <strong style={{ color: c.text }}>24 à 48h</strong>.
        </p>
        <label style={{ display: "flex", alignItems: "flex-start", gap: "9px", cursor: "pointer", marginBottom: "16px", padding: "12px", background: c.bg, borderRadius: "8px", border: `1px solid ${c.line}` }}>
          <div onClick={() => set("cgv", !form.cgv)} style={{ width: "16px", height: "16px", borderRadius: "4px", flexShrink: 0, marginTop: "1px", border: `2px solid ${form.cgv ? c.text : c.line}`, background: form.cgv ? c.text : "transparent", display: "flex", alignItems: "center", justifyContent: "center", transition: "all .15s", cursor: "pointer" }}>
            {form.cgv && <Check size={10} color="#fff" strokeWidth={3} />}
          </div>
          <span style={{ fontSize: "12px", color: c.text, lineHeight: 1.6 }}>
            J'accepte <span style={{ fontWeight: 700, textDecoration: "underline" }}>les conditions générales de vente – location – prestation de service</span>, et suis responsable des marchandises confiées et de l'exactitude de mes déclarations.
          </span>
        </label>
        <button disabled={submitting} onClick={handleSubmit} style={{ width: "100%", height: "46px", borderRadius: "9px", border: "none", background: !user || form.cgv ? c.text : c.bg2, color: !user || form.cgv ? "#fff" : c.muted, fontSize: "13px", fontWeight: 700, cursor: submitting ? "not-allowed" : "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", transition: "all .2s", opacity: submitting ? 0.7 : 1 }}>
          {submitting ? <><Loader size={13} style={{ animation: "spin 1s linear infinite" }} /> Envoi…</>
            : !user ? <>Se connecter pour enregistrer <ChevronRight size={13} /></>
            : !form.cgv ? "Acceptez les CGV pour continuer"
            : <>Enregistrer la demande de devis <ChevronRight size={13} /></>}
        </button>
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </Card>
    </div>
  );

  const stepContent = [Step1, Step2, Step3, Step4];

  const NextBtn = step < 3 ? (
    <button onClick={goNext} style={{ marginTop: "20px", padding: "12px 32px", borderRadius: "9px", border: "none", background: c.text, color: "#fff", fontSize: "13px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", display: "inline-flex", alignItems: "center", gap: "7px" }}>
      Étape {step + 2} <ChevronRight size={14} />
    </button>
  ) : null;

  // ══════════════════════════════════════════════════════════════════════════
  // MOBILE — simple, clean, no internal fixed headers
  // ══════════════════════════════════════════════════════════════════════════
  if (isMobile) {
    if (items.length === 0 && !submitted) return <div style={{ fontFamily: "inherit", background: c.bg }}>{EmptyState}</div>;
    if (submitted) return <div style={{ fontFamily: "inherit", background: c.bg }}>{SuccessState}</div>;

    return (
      <div ref={topRef} style={{ fontFamily: "inherit", background: c.bg, minHeight: "100%" }}>

        {/* Inline back + step indicator — not sticky */}
        <div style={{ background: c.surface, borderBottom: `1px solid ${c.line}`, padding: "10px 16px", display: "flex", alignItems: "center", gap: "10px" }}>
          <button onClick={() => step > 0 ? goTo(step - 1) : navigate(-1)} style={{ width: "34px", height: "34px", borderRadius: "50%", border: "none", background: c.bg, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}>
            <ChevronLeft size={17} color={c.text} />
          </button>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "14px", fontWeight: 700, color: c.text }}>
              {["Événement", "Livraison", "Reprise", "Récapitulatif"][step]}
            </div>
            <div style={{ fontSize: "11px", color: c.muted }}>Étape {step + 1} / 4</div>
          </div>
        </div>

        {/* Cart summary */}
        <div style={{ padding: "10px 16px", background: c.surface, borderBottom: `1px solid ${c.line}` }}>
          {items.map(item => (
            <CartItemRow key={item.productId} item={item} onRemove={() => removeItem(item.productId)} onUpdateQty={q => updateQuantity(item.productId, q)} />
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", paddingTop: "10px", fontSize: "13px", fontWeight: 700, color: c.text }}>
            <span>Total</span><span>{fmtPrice(total)}</span>
          </div>
        </div>

        {/* Form */}
        <div style={{ padding: "16px" }}>
          <StepBar current={step} onClick={goTo} />
          {ErrorBanner}
          {stepContent[step]}
          {step < 3 && (
            <button onClick={goNext} style={{ width: "100%", height: "46px", borderRadius: "9px", border: "none", background: c.text, color: "#fff", fontSize: "13px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: "7px", marginTop: "16px" }}>
              Étape {step + 2} <ChevronRight size={14} />
            </button>
          )}
        </div>
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // DESKTOP — zoom wrapper, no internal nav, sidebar sticky
  // ══════════════════════════════════════════════════════════════════════════
  if (items.length === 0 && !submitted) return (
    <div style={{ height: scaledHeight, overflowY: "hidden", overflowX: "hidden", maxWidth: "100vw", fontFamily: "inherit" }}>
      <div ref={innerRef} style={{ width: zoomIsMobile ? "100%" : `${BASE_WIDTH}px`, zoom: zoomIsMobile ? 1 : zoom, transformOrigin: "top left" }}>
        {EmptyState}
      </div>
    </div>
  );

  if (submitted) return (
    <div style={{ height: scaledHeight, overflowY: "hidden", overflowX: "hidden", maxWidth: "100vw", fontFamily: "inherit" }}>
      <div ref={innerRef} style={{ width: zoomIsMobile ? "100%" : `${BASE_WIDTH}px`, zoom: zoomIsMobile ? 1 : zoom, transformOrigin: "top left" }}>
        {SuccessState}
      </div>
    </div>
  );

  return (
    <div ref={topRef} style={{ height: scaledHeight, overflowY: "hidden", overflowX: "hidden", maxWidth: "100vw", fontFamily: "inherit" }}>
      <div ref={innerRef} style={{ width: zoomIsMobile ? "100%" : `${BASE_WIDTH}px`, zoom: zoomIsMobile ? 1 : zoom, transformOrigin: "top left" }}>
        <div style={{ width: "72.91%", margin: "0 auto", padding: "28px 0 60px" }}>

          {/* Back button — inline */}
          <button onClick={() => navigate(-1)} style={{ display: "inline-flex", alignItems: "center", gap: "6px", marginBottom: "20px", background: "none", border: "none", cursor: "pointer", fontSize: "13px", color: c.muted, fontFamily: "inherit", padding: 0 }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = c.text}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = c.muted}>
            <ChevronLeft size={14} /> Retour
          </button>

          <h1 style={{ margin: "0 0 24px", fontSize: "24px", fontWeight: 800, color: c.text, letterSpacing: "-0.02em" }}>Mon Panier</h1>

          <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: "28px", alignItems: "start" }}>

            {/* Sidebar: cart items — sticky */}
            <div style={{ position: "sticky", top: "72px" }}>
              <div style={{ background: c.surface, border: `1px solid ${c.line}`, borderRadius: "10px", padding: "16px" }}>
                <div style={{ fontSize: "10px", fontWeight: 700, color: c.muted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "2px" }}>Produits</div>
                {items.map(item => (
                  <CartItemRow key={item.productId} item={item} onRemove={() => removeItem(item.productId)} onUpdateQty={q => updateQuantity(item.productId, q)} />
                ))}
                <div style={{ paddingTop: "12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "12px", color: c.muted }}>Sous-total</span>
                  <span style={{ fontSize: "13px", fontWeight: 600, color: c.text }}>{fmtPrice(total)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: `1px solid ${c.line}`, paddingTop: "10px", marginTop: "8px" }}>
                  <span style={{ fontSize: "13px", fontWeight: 700, color: c.text }}>Total</span>
                  <span style={{ fontSize: "18px", fontWeight: 800, color: c.text }}>{fmtPrice(total)}</span>
                </div>
              </div>
            </div>

            {/* Right: steps */}
            <div>
              <StepBar current={step} onClick={goTo} />
              {ErrorBanner}
              {stepContent[step]}
              {NextBtn}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}