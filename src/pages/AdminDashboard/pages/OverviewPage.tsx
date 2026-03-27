/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../../../context/ThemeContext";
import { useAuth } from "../../../context/AuthContext";
import { api } from "../../../services/api";
import {
  FileText, Mail, MailOpen, Clock, ArrowUpRight,
  Users, Euro, Package,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface DayStat { date: string; count: number }

interface ProductStats {
  total: number;
  inStock: number;
  outOfStock: number;
  variantProducts: number;
  variantGroups: number;
  noPriceCount: number;
}

interface DevisRow {
  id: number;
  status: "pending" | "processing" | "sent" | "rejected";
  createdAt: string;
  firstName?: string;
  lastName?: string;
  totalFinal: number | null;
  items: { price: number; quantity: number }[];
}

interface ContactMessage {
  id: number;
  name: string;
  email: string;
  sujet: string;
  message: string;
  read: boolean;
  createdAt: string;
  replied?: boolean;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const DAYS_FR = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
const MONTHS_FR = ["janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

function formatDateFr(date: Date) {
  const days = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  return `${days[date.getDay()]} ${date.getDate()} ${MONTHS_FR[date.getMonth()]} ${date.getFullYear()}`;
}

function elapsed(iso: string) {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.floor(ms / 60000);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  if (m < 2) return "à l'instant";
  if (m < 60) return `${m} min`;
  if (h < 24) return `${h}h`;
  if (d === 1) return "hier";
  return `${d}j`;
}

function isTodayStr(iso: string) {
  return iso.slice(0, 10) === new Date().toISOString().slice(0, 10);
}

function computeCA(d: DevisRow): number {
  if (d.totalFinal != null) return d.totalFinal;
  return (d.items ?? []).reduce((s, i) => s + i.price * i.quantity, 0);
}

const STATUS_LABEL: Record<string, string> = {
  pending: "En attente", processing: "En cours", sent: "Envoyé", rejected: "Rejeté",
};

function useIsMobile() {
  const [v, setV] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    const h = () => setV(window.innerWidth < 768);
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, []);
  return v;
}

// ─── CountUp ──────────────────────────────────────────────────────────────────
function CountUp({ to, decimals = 0 }: { to: number; decimals?: number }) {
  const [val, setVal] = useState(0);
  const raf = useRef<number>(0);
  useEffect(() => {
    const start = performance.now();
    const tick = (now: number) => {
      const pct = Math.min((now - start) / 800, 1);
      setVal(to * (1 - Math.pow(1 - pct, 3)));
      if (pct < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [to]);
  return <>{val.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f")}</>;
}

// ─── KPI Card ─────────────────────────────────────────────────────────────────
function KpiCard({ icon, label, value, suffix, t, onClick, loading }: {
  icon: React.ReactNode; label: string; value: number;
  suffix?: string; t: any; onClick?: () => void; loading?: boolean;
}) {
  const [hov, setHov] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: t.surface,
        border: `1px solid ${hov && onClick ? t.text : t.line}`,
        borderRadius: "6px", padding: "14px 16px",
        cursor: onClick ? "pointer" : "default",
        transition: "border-color .15s",
        height: "100px",
        display: "flex", alignItems: "center", gap: "12px",
      }}
    >
      <div style={{
        width: "50px", height: "50px", borderRadius: "6px", flexShrink: 0,
        border: `1px solid ${t.line}`, background: t.bg2,
        display: "flex", alignItems: "center", justifyContent: "center",
        color: t.muted,
      }}>
        {icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: "10px", color: t.muted, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {label}
        </p>
        {loading ? (
          <p style={{ margin: "2px 0 0", fontSize: "11px", color: t.muted }}>…</p>
        ) : (
          <p style={{ margin: "1px 0 0", fontSize: "20px", fontWeight: 800, color: t.text, letterSpacing: "-0.04em", lineHeight: 1 }}>
            <CountUp to={value} decimals={Number.isInteger(value) ? 0 : 2} />
            {suffix && <span style={{ fontSize: "11px", fontWeight: 500, color: t.muted, marginLeft: "3px" }}>{suffix}</span>}
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Area Chart ───────────────────────────────────────────────────────────────
function AreaChart({ data, t }: { data: DayStat[]; t: any }) {
  const W = 480; const H = 76;
  const PAD = { top: 14, right: 6, bottom: 20, left: 18 };
  const iW = W - PAD.left - PAD.right;
  const iH = H - PAD.top - PAD.bottom;
  const max = Math.max(...data.map(d => d.count), 1);

  const pts = data.map((d, i) => ({
    x: PAD.left + (i / Math.max(data.length - 1, 1)) * iW,
    y: PAD.top + (1 - d.count / max) * iH,
    ...d,
  }));

  function curve(ps: { x: number; y: number }[]) {
    if (ps.length < 2) return "";
    let path = `M${ps[0].x.toFixed(1)} ${ps[0].y.toFixed(1)}`;
    for (let i = 0; i < ps.length - 1; i++) {
      const cx = ((ps[i].x + ps[i + 1].x) / 2).toFixed(1);
      path += ` C${cx} ${ps[i].y.toFixed(1)},${cx} ${ps[i + 1].y.toFixed(1)},${ps[i + 1].x.toFixed(1)} ${ps[i + 1].y.toFixed(1)}`;
    }
    return path;
  }

  const line = curve(pts);
  const bot = (PAD.top + iH).toFixed(1);
  const area = pts.length > 1 ? `${line} L${pts[pts.length - 1].x.toFixed(1)} ${bot} L${pts[0].x.toFixed(1)} ${bot}Z` : "";

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none"
      style={{ width: "100%", height: "100%", overflow: "visible" }}>
      <defs>
        <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={t.text} stopOpacity="0.08" />
          <stop offset="100%" stopColor={t.text} stopOpacity="0" />
        </linearGradient>
      </defs>
      <line x1={PAD.left} y1={PAD.top + iH} x2={PAD.left + iW} y2={PAD.top + iH}
        stroke={t.line} strokeWidth="0.5" />
      {area && <path d={area} fill="url(#cg)" />}
      {line && <path d={line} fill="none" stroke={t.text} strokeWidth="1.5"
        strokeLinecap="round" strokeLinejoin="round" opacity="0.6" />}
      {pts.map((p, i) => {
        const isToday = i === pts.length - 1;
        const label = isToday ? "Auj." : DAYS_FR[new Date(p.date + "T00:00:00").getDay()];
        return (
          <g key={p.date}>
            <circle cx={p.x} cy={p.y} r={isToday ? 3 : 2}
              fill={isToday ? t.text : t.surface}
              stroke={t.text} strokeWidth="1.5" opacity={isToday ? 1 : 0.45} />
            {p.count > 0 && (
              <text x={p.x} y={p.y - 6} textAnchor="middle" fontSize="8"
                fontWeight={isToday ? "700" : "400"}
                fill={t.text} fontFamily="inherit" opacity={isToday ? 0.85 : 0.45}>
                {p.count}
              </text>
            )}
            <text x={p.x} y={PAD.top + iH + 13} textAnchor="middle" fontSize="8"
              fontWeight={isToday ? "700" : "400"}
              fill={isToday ? t.text : t.muted} fontFamily="inherit" letterSpacing="0.03em">
              {label.toUpperCase()}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────
function SectionHeader({ title, badge, onMore, t }: {
  title: string; badge?: number; onMore?: () => void; t: any;
}) {
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "11px 14px 9px", borderBottom: `1px solid ${t.line}`,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
        <span style={{ fontSize: "11px", fontWeight: 700, color: t.text }}>{title}</span>
        {badge != null && badge > 0 && (
          <span style={{
            fontSize: "10px", fontWeight: 700, padding: "1px 5px", borderRadius: "8px",
            background: "#dc2626", color: "#fff", lineHeight: 1.4,
          }}>
            {badge}
          </span>
        )}
      </div>
      {onMore && (
        <button
          onClick={onMore}
          style={{
            display: "flex", alignItems: "center", gap: "3px",
            fontSize: "11px", color: t.muted, background: "none", border: "none",
            cursor: "pointer", padding: "2px 6px", borderRadius: "4px", transition: "all .12s",
          }}
          onMouseEnter={e => { e.currentTarget.style.background = t.bg2; e.currentTarget.style.color = t.text; }}
          onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = t.muted; }}
        >
          Voir tout <ArrowUpRight size={11} />
        </button>
      )}
    </div>
  );
}

function Skeleton({ t }: { t: any }) {
  return <div style={{ padding: "24px", textAlign: "center", fontSize: "12px", color: t.muted }}>Chargement…</div>;
}

function Empty({ label, t }: { label: string; t: any }) {
  return <div style={{ padding: "24px", textAlign: "center", fontSize: "12px", color: t.muted }}>{label}</div>;
}

// ─── Devis item ───────────────────────────────────────────────────────────────
function DevisItem({ d, t, last, onClick }: { d: DevisRow; t: any; last: boolean; onClick: () => void }) {
  const [hov, setHov] = useState(false);
  const initials = [d.firstName?.[0], d.lastName?.[0]].filter(Boolean).join("").toUpperCase() || "?";
  const fullName = [d.firstName, d.lastName].filter(Boolean).join(" ") || "Client inconnu";
  const ca = computeCA(d);

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: "flex", alignItems: "center", gap: "10px",
        padding: "10px 14px",
        borderBottom: last ? "none" : `1px solid ${t.line}`,
        cursor: "pointer", background: hov ? t.bg2 : "transparent", transition: "background .1s",
      }}
    >
      <div style={{
        width: "28px", height: "28px", borderRadius: "5px", flexShrink: 0,
        background: t.bg2, border: `1px solid ${t.line}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: "10px", fontWeight: 800, color: t.text,
      }}>
        {initials}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: "12px", fontWeight: 600, color: t.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {fullName}
        </div>
        <div style={{ fontSize: "10px", color: t.muted, display: "flex", alignItems: "center", gap: "3px", marginTop: "1px" }}>
          <Clock size={8} /> {elapsed(d.createdAt)}
          <span style={{ opacity: 0.35 }}>·</span>
          {STATUS_LABEL[d.status] ?? d.status}
        </div>
      </div>
      <div style={{ flexShrink: 0, textAlign: "right" }}>
        {ca > 0
          ? <div style={{ fontSize: "12px", fontWeight: 700, color: t.text }}>{ca.toLocaleString("fr-FR", { minimumFractionDigits: 0 })} €</div>
          : null}
        <div style={{ fontSize: "10px", color: t.muted }}>#{d.id}</div>
      </div>
    </div>
  );
}

// ─── Message item — email-inbox style ────────────────────────────────────────
function MessageItem({ msg, t, last, onClick }: { msg: ContactMessage; t: any; last: boolean; onClick: () => void }) {
  const [hov, setHov] = useState(false);
  const unread = !msg.read;

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: "flex", alignItems: "flex-start", gap: "10px",
        padding: "11px 14px",
        borderBottom: last ? "none" : `1px solid ${t.line}`,
        borderLeft: `2px solid ${unread ? "#dc2626" : "transparent"}`,
        cursor: "pointer",
        background: hov ? t.bg2 : "transparent",
        transition: "background .1s",
      }}
    >
      {/* Letter avatar */}
      <div style={{
        width: "28px", height: "28px", borderRadius: "5px", flexShrink: 0,
        background: t.bg2, border: `1px solid ${t.line}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: "10px", fontWeight: 800, color: t.text,
      }}>
        {msg.name.trim()[0]?.toUpperCase() ?? "?"}
      </div>

      {/* Text block */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "6px" }}>
          <span style={{ fontSize: "12px", fontWeight: unread ? 700 : 500, color: t.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {msg.name}
          </span>
          <span style={{ fontSize: "10px", color: t.muted, flexShrink: 0 }}>
            {elapsed(msg.createdAt)}
          </span>
        </div>
        <div style={{ fontSize: "11px", fontWeight: unread ? 600 : 400, color: unread ? t.text : t.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: "1px" }}>
          {msg.sujet}
        </div>
        <div style={{ fontSize: "11px", color: t.muted, opacity: 0.65, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {msg.message}
        </div>
      </div>

      {/* Read/unread icon */}
      <div style={{ flexShrink: 0, paddingTop: "2px" }}>
        {unread
          ? <Mail size={12} color="#dc2626" />
          : <MailOpen size={12} color={t.muted} />}
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function OverviewPage() {
  const { t } = useTheme();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const [weekData, setWeekData] = useState<DayStat[]>([]);
  const [productStats, setProductStats] = useState<ProductStats | null>(null);
  const [allDevis, setAllDevis] = useState<DevisRow[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [totalUsers, setTotalUsers] = useState<number>(0);
  const [pageReady, setPageReady] = useState(false);
  const [ldUsers, setLdUsers] = useState(true);
  const [ldProds, setLdProds] = useState(true);
  const [ldDevis, setLdDevis] = useState(true);
  const [ldMsgs, setLdMsgs] = useState(true);


  useEffect(() => {
    const timer = setTimeout(() => setPageReady(true), 1000);
    return () => clearTimeout(timer);
  }, []);


  useEffect(() => {
    if (user?.role !== "admin") return;

    api.get<any>("/api/users/stats/new")
      .then(res => setWeekData(res.data ?? []))
      .finally(() => setLdUsers(false));

    api.get<any>("/api/users?pagination[page]=1&pagination[pageSize]=1")
      .then(res => setTotalUsers(res.pagination?.total ?? 0))
      .catch(() => { });

    api.get<any>("/api/products/stats")
      .then(res => setProductStats(res.data ?? null))
      .finally(() => setLdProds(false));

    api.get<any>("/api/devis?pagination[page]=1&pagination[pageSize]=50")
      .then(res => setAllDevis(res.data ?? []))
      .finally(() => setLdDevis(false));

    api.get<any>("/api/contact")
      .then(res => {
        const all: ContactMessage[] = res.data ?? [];
        const sorted = [...all].sort((a, b) => {
          if (!a.read && b.read) return -1;
          if (a.read && !b.read) return 1;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
        setMessages(sorted.slice(0, 4));
      })
      .finally(() => setLdMsgs(false));
  }, [user]);


  // ── Derived ───────────────────────────────────────────────────────────────
  const todayDevis = allDevis.filter(d => isTodayStr(d.createdAt));
  const todayCount = todayDevis.length;
  const todayCA = todayDevis.reduce((s, d) => s + computeCA(d), 0);
  const recentDevis = allDevis.slice(0, 4);
  const unreadCount = messages.filter(m => !m.read).length;

  const cardBorder = `1px solid ${t.line}`;
  const card: React.CSSProperties = { background: t.surface, border: cardBorder, borderRadius: "6px", overflow: "hidden" };

  if (!pageReady) {
    return (
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        height: "600px",
        background: t.bg,
      }}>
        <span style={{
          fontSize: "14px",
          fontWeight: 600,
          color: t.text,
          letterSpacing: "0.04em",
        }}>
          Chargement…
        </span>
      </div>
    );
  }

  return (
    <div style={{
      display: "flex", flexDirection: "column", gap: "10px",
      height: isMobile ? "auto" : "600px",
    }}>

      {/* Date */}
      <p style={{ margin: 0, fontSize: "20px", color: t.muted, fontWeight: 600, flexShrink: 0 }}>
        {formatDateFr(new Date())}
      </p>

      {/* KPIs */}
      <div style={{
        display: "grid",
        gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(4, 1fr)",
        gap: "10px", flexShrink: 0,
      }}>
        <KpiCard icon={<FileText size={15} />} label="Devis aujourd'hui" value={todayCount} t={t} loading={ldDevis} onClick={() => navigate("/devis")} />
        <KpiCard icon={<Euro size={15} />} label="CA potentiel (jour)" value={todayCA} suffix="€" t={t} loading={ldDevis} onClick={() => navigate("/devis")} />
        <KpiCard icon={<Users size={15} />} label="Clients inscrits" value={totalUsers} t={t} loading={ldUsers} onClick={() => navigate("/users")} />
        <KpiCard icon={<Package size={15} />} label="Produits catalogue" value={productStats?.total ?? 0} t={t} loading={ldProds} onClick={() => navigate("/products")} />
      </div>

      {/* Main 2-col area */}
      <div style={{
        display: "flex", flexDirection: isMobile ? "column" : "row",
        gap: "10px", flex: 1, minHeight: 0,
      }}>

        {/* Left: chart + devis */}
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", flex: "0 0 55%", minHeight: 0 }}>

          {/* Chart */}
          <div style={{ ...card, flexShrink: 0 }}>
            <SectionHeader title="Nouveaux clients — 7 jours" t={t} onMore={() => navigate("/users")} />
            <div style={{ padding: "12px 16px 10px" }}>
              <div style={{ height: "80px" }}>
                {ldUsers
                  ? <Skeleton t={t} />
                  : weekData.length > 0
                    ? <AreaChart data={weekData} t={t} />
                    : <Empty label="Aucune donnée" t={t} />}
              </div>
            </div>
          </div>

          {/* Devis */}
          <div style={{ ...card, flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
            <SectionHeader title="Dernières demandes de devis" t={t} onMore={() => navigate("/devis")} />

            {/* Today's summary strip */}
            {!ldDevis && todayCount > 0 && (
              <div style={{
                display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap",
                padding: "6px 14px", borderBottom: cardBorder, background: t.bg,
              }}>
                <span style={{ fontSize: "10px", color: t.muted, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em" }}>
                  Aujourd'hui
                </span>
                <span style={{ fontSize: "10px", color: t.muted }}>{todayCount} devis</span>
                <span style={{ fontSize: "10px", color: t.muted, opacity: 0.35 }}>·</span>
                <span style={{ fontSize: "11px", fontWeight: 700, color: t.text }}>
                  {todayCA.toLocaleString("fr-FR", { minimumFractionDigits: 0 })} € CA potentiel
                </span>
              </div>
            )}

            <div style={{ flex: 1, overflowY: "auto" }}>
              {ldDevis
                ? <Skeleton t={t} />
                : recentDevis.length === 0
                  ? <Empty label="Aucune demande de devis" t={t} />
                  : recentDevis.map((d, i) => (
                    <DevisItem key={d.id} d={d} t={t} last={i === recentDevis.length - 1} onClick={() => navigate("/devis")} />
                  ))
              }
            </div>
          </div>
        </div>

        {/* Right: messagerie */}
        <div style={{ ...card, flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
          <SectionHeader title="Messagerie clients" badge={unreadCount} onMore={() => navigate("/contact")} t={t} />

          <div style={{ flex: 1, overflowY: "auto" }}>
            {ldMsgs
              ? <Skeleton t={t} />
              : messages.length === 0
                ? <Empty label="Aucun message reçu" t={t} />
                : messages.map((msg, i) => (
                  <MessageItem key={msg.id} msg={msg} t={t} last={i === messages.length - 1} onClick={() => navigate("/contact")} />
                ))
            }
          </div>

          {!ldMsgs && messages.length > 0 && (
            <div style={{
              borderTop: cardBorder, padding: "8px 14px",
              display: "flex", alignItems: "center", gap: "10px",
              background: t.bg, flexShrink: 0,
            }}>
              {unreadCount > 0 && (
                <span style={{ fontSize: "11px", color: "#dc2626", fontWeight: 600 }}>
                  {unreadCount} non lu{unreadCount > 1 ? "s" : ""}
                </span>
              )}
              {messages.filter(m => m.replied).length > 0 && (
                <span style={{ fontSize: "11px", color: t.muted }}>
                  {messages.filter(m => m.replied).length} répondu{messages.filter(m => m.replied).length > 1 ? "s" : ""}
                </span>
              )}
              <button
                onClick={() => navigate("/contact")}
                style={{
                  marginLeft: "auto", fontSize: "11px", color: t.muted,
                  background: "none", border: "none", cursor: "pointer",
                  display: "flex", alignItems: "center", gap: "3px",
                  padding: "2px 6px", borderRadius: "4px", transition: "all .12s",
                }}
                onMouseEnter={e => { e.currentTarget.style.background = t.bg2; e.currentTarget.style.color = t.text; }}
                onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = t.muted; }}
              >
                Gérer <ArrowUpRight size={11} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}