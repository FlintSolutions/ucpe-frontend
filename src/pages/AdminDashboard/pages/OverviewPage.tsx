/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../../../context/ThemeContext";
import { useAuth } from "../../../context/AuthContext";
import { api } from "../../../services/api";
import { Package, CheckCircle, XCircle, Layers2, FileText, Clock, ArrowUpRight, Mail, MailOpen } from "lucide-react";

interface DayStat { date: string; count: number }
interface ProductStats {
  total:           number;
  inStock:         number;
  outOfStock:      number;
  variantProducts: number;
  variantGroups:   number;
  noPriceCount:    number;
}

interface RecentDevis {
  id: number;
  status: "pending" | "processing" | "sent" | "rejected";
  dateEvenement: string | null;
  createdAt: string;
  firstName?: string;
  lastName?: string;
  totalFinal: number | null;
}

interface ContactMessage {
  id: number;
  name: string;
  email: string;
  sujet: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

const DAYS_FR = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
const MONTHS_FR = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

// ─── Greeting ─────────────────────────────────────────────────────────────────
function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Bonjour";
  if (h < 18) return "Bon après-midi";
  return "Bonsoir";
}

function formatDateFr(date: Date) {
  const days = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  return `${days[date.getDay()]} ${date.getDate()} ${MONTHS_FR[date.getMonth()]} ${date.getFullYear()}`;
}

// ─── Smooth area chart ────────────────────────────────────────────────────────
function AreaChart({ data, t }: { data: DayStat[]; t: any }) {
  const W = 500; const H = 90;
  const PAD = { top: 20, right: 8, bottom: 28, left: 24 };
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const counts = data.map(d => d.count);
  const max = Math.max(...counts, 1);

  const pts = data.map((d, i) => ({
    x: PAD.left + (i / (data.length - 1)) * innerW,
    y: PAD.top + (1 - d.count / max) * innerH,
    ...d,
  }));

  function curvePath(points: { x: number; y: number }[]) {
    if (points.length < 2) return "";
    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i++) {
      const cpx = ((points[i].x + points[i + 1].x) / 2).toFixed(1);
      d += ` C ${cpx} ${points[i].y.toFixed(1)}, ${cpx} ${points[i + 1].y.toFixed(1)}, ${points[i + 1].x.toFixed(1)} ${points[i + 1].y.toFixed(1)}`;
    }
    return d;
  }

  const linePath = curvePath(pts);
  const bottom = (PAD.top + innerH).toFixed(1);
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${bottom} L ${pts[0].x.toFixed(1)} ${bottom} Z`;
  const today = pts[pts.length - 1];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none"
      style={{ width: "100%", height: "100%", overflow: "visible" }}>
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={t.accent ?? t.text} stopOpacity="0.15" />
          <stop offset="100%" stopColor={t.accent ?? t.text} stopOpacity="0" />
        </linearGradient>
      </defs>

      {[0, 0.5, 1].map((pct, i) => {
        const y = PAD.top + pct * innerH;
        const val = Math.round(max * (1 - pct));
        return (
          <g key={i}>
            <line x1={PAD.left} y1={y} x2={PAD.left + innerW} y2={y}
              stroke={t.line} strokeWidth="0.5" strokeDasharray={pct === 0 ? "none" : "3 4"} />
            <text x={PAD.left - 5} y={y + 4} textAnchor="end"
              fontSize="8" fill={t.muted} fontFamily="inherit" opacity="0.6">{val}</text>
          </g>
        );
      })}

      <line x1={today.x} y1={PAD.top} x2={today.x} y2={PAD.top + innerH}
        stroke={t.text} strokeWidth="0.5" strokeDasharray="3 4" opacity="0.2" />
      <path d={areaPath} fill="url(#areaGrad)" />
      <path d={linePath} fill="none" stroke={t.accent ?? t.text} strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round" />

      {pts.map((p, i) => {
        const isToday = i === pts.length - 1;
        const dayIdx = new Date(p.date + "T00:00:00").getDay();
        const label = isToday ? "Auj." : DAYS_FR[dayIdx];
        return (
          <g key={p.date}>
            {isToday && <circle cx={p.x} cy={p.y} r="8" fill={t.accent ?? t.text} fillOpacity="0.1" />}
            <circle cx={p.x} cy={p.y} r={isToday ? 3.5 : 2.5}
              fill={isToday ? (t.accent ?? t.text) : t.surface}
              stroke={t.accent ?? t.text} strokeWidth="1.5" />
            {p.count > 0 && (
              <text x={p.x} y={p.y - 8} textAnchor="middle"
                fontSize="8" fontWeight={isToday ? "700" : "400"}
                fill={isToday ? (t.accent ?? t.text) : t.muted} fontFamily="inherit">
                {p.count}
              </text>
            )}
            <text x={p.x} y={PAD.top + innerH + 14} textAnchor="middle"
              fontSize="8" fontWeight={isToday ? "700" : "400"}
              fill={isToday ? t.text : t.muted} fontFamily="inherit" letterSpacing="0.05em">
              {label.toUpperCase()}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ─── Stock ring ───────────────────────────────────────────────────────────────
function StockRing({ inStock, outOfStock, t }: { inStock: number; outOfStock: number; t: any }) {
  const total = inStock + outOfStock;
  if (total === 0) return null;
  const R = 36; const STROKE = 8;
  const circumference = 2 * Math.PI * R;
  const pct = inStock / total;
  const dash = pct * circumference;
  const pctInt = Math.round(pct * 100);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
      <svg width={90} height={90} viewBox="0 0 90 90">
        <circle cx="45" cy="45" r={R} fill="none" stroke={t.line} strokeWidth={STROKE} />
        <circle cx="45" cy="45" r={R} fill="none" stroke="#ef4444" strokeWidth={STROKE}
          strokeDasharray={`${circumference - dash} ${dash}`}
          strokeLinecap="round" transform={`rotate(${-90 + pct * 360} 45 45)`} />
        <circle cx="45" cy="45" r={R} fill="none" stroke="#22c55e" strokeWidth={STROKE}
          strokeDasharray={`${dash} ${circumference - dash}`}
          strokeLinecap="round" transform="rotate(-90 45 45)" />
        <text x="45" y="42" textAnchor="middle" fontSize="14" fontWeight="800" fill={t.text} fontFamily="inherit">{pctInt}%</text>
        <text x="45" y="56" textAnchor="middle" fontSize="9" fill={t.muted} fontFamily="inherit">en stock</text>
      </svg>
      <div style={{ display: "flex", gap: "12px" }}>
        {[
          { color: "#22c55e", label: "Stock", val: inStock },
          { color: "#ef4444", label: "Épuisé", val: outOfStock }
        ].map(r => (
          <div key={r.label} style={{ display: "flex", alignItems: "center", gap: "5px" }}>
            <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: r.color }} />
            <span style={{ fontSize: "11px", color: t.muted }}>{r.label}</span>
            <span style={{ fontSize: "11px", fontWeight: 700, color: t.text }}>{r.val.toLocaleString("fr-FR")}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Devis row ────────────────────────────────────────────────────────────────
function DevisRow({ d, t, onClick }: { d: RecentDevis; t: any; onClick: () => void }) {
  const createdDate = new Date(d.createdAt);
  // eslint-disable-next-line react-hooks/purity
  const diffMs = Date.now() - createdDate.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHrs = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHrs / 24);
  const elapsed = diffMins < 60 ? `${diffMins}min`
    : diffHrs < 24 ? `${diffHrs}h`
    : diffDays === 1 ? "hier"
    : `${diffDays}j`;

  const initials = [d.firstName?.[0], d.lastName?.[0]].filter(Boolean).join("").toUpperCase() || "?";
  const fullName = [d.firstName, d.lastName].filter(Boolean).join(" ") || "Client inconnu";

  return (
    <div
      onClick={onClick}
      style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px 12px", borderRadius: "8px", cursor: "pointer", transition: "background .12s" }}
      onMouseEnter={e => (e.currentTarget.style.background = t.bg)}
      onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
    >
      <div style={{ width: "30px", height: "30px", borderRadius: "50%", background: t.bg2, border: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", fontWeight: 800, color: t.text, flexShrink: 0, letterSpacing: "0.04em" }}>
        {initials}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: "12px", fontWeight: 600, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{fullName}</div>
        <div style={{ fontSize: "10px", color: t.muted, marginTop: "1px", display: "flex", alignItems: "center", gap: "3px" }}>
          <Clock size={8} /> il y a {elapsed}
        </div>
      </div>
      <div style={{ fontSize: "10px", fontWeight: 700, color: t.muted, letterSpacing: "0.04em" }}>#{d.id}</div>
    </div>
  );
}

// ─── Contact message row ──────────────────────────────────────────────────────
function MessageRow({ msg, t, onClick }: { msg: ContactMessage; t: any; onClick: () => void }) {
  // eslint-disable-next-line react-hooks/purity
  const diffMs = Date.now() - new Date(msg.createdAt).getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHrs = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHrs / 24);
  const elapsed = diffMins < 60 ? `${diffMins}min`
    : diffHrs < 24 ? `${diffHrs}h`
    : diffDays === 1 ? "hier"
    : `${diffDays}j`;

  return (
    <div
      onClick={onClick}
      style={{
        display: "flex", alignItems: "flex-start", gap: "10px",
        padding: "9px 12px", borderRadius: "8px", cursor: "pointer",
        transition: "background .12s",
        background: msg.isRead ? "transparent" : `${t.text}06`,
      }}
      onMouseEnter={e => (e.currentTarget.style.background = t.bg)}
      onMouseLeave={e => (e.currentTarget.style.background = msg.isRead ? "transparent" : `${t.text}06`)}
    >
      {/* Unread dot */}
      <div style={{ paddingTop: "3px", flexShrink: 0 }}>
        {msg.isRead
          ? <MailOpen size={13} color={t.muted} />
          : <Mail size={13} color="#e53535" />
        }
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
          <span style={{ fontSize: "12px", fontWeight: msg.isRead ? 500 : 700, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {msg.name}
          </span>
          <span style={{ fontSize: "10px", color: t.muted, flexShrink: 0, display: "flex", alignItems: "center", gap: "3px" }}>
            <Clock size={8} /> {elapsed}
          </span>
        </div>
        <div style={{ fontSize: "11px", fontWeight: 600, color: t.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginTop: "1px" }}>
          {msg.sujet}
        </div>
        <div style={{ fontSize: "11px", color: t.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", opacity: 0.7 }}>
          {msg.message}
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function OverviewPage() {
  const { t } = useTheme();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [weekData,      setWeekData]      = useState<DayStat[]>([]);
  const [productStats,  setProductStats]  = useState<ProductStats | null>(null);
  const [recentDevis,   setRecentDevis]   = useState<RecentDevis[]>([]);
  const [messages,      setMessages]      = useState<ContactMessage[]>([]);
  const [loadingUsers,  setLoadingUsers]  = useState(true);
  const [loadingProds,  setLoadingProds]  = useState(true);
  const [loadingDevis,  setLoadingDevis]  = useState(true);
  const [loadingMsgs,   setLoadingMsgs]   = useState(true);

  const today = new Date();

  useEffect(() => {
    if (user?.role !== "admin") return;
    api.get<any>("/api/users/stats/new")
      .then(res => setWeekData(res.data ?? []))
      .finally(() => setLoadingUsers(false));
    api.get<any>("/api/products/stats")
      .then(res => setProductStats(res.data ?? null))
      .finally(() => setLoadingProds(false));
    api.get<any>("/api/devis?pagination[page]=1&pagination[pageSize]=6")
      .then(res => setRecentDevis(res.data ?? []))
      .finally(() => setLoadingDevis(false));
    api.get<any>("/api/contact")
      .then(res => {
        const all: ContactMessage[] = res.data ?? [];
        // show latest 6, unread first
        const sorted = [...all].sort((a, b) => {
          if (!a.isRead && b.isRead) return -1;
          if (a.isRead && !b.isRead) return 1;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
        setMessages(sorted.slice(0, 6));
      })
      .finally(() => setLoadingMsgs(false));
  }, [user]);

  // const unreadCount = messages.filter(m => !m.isRead).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px"}}>

      {/* ── Greeting ──────────────────────────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", paddingBottom: "4px" }}>
        <div>
          <p style={{ margin: 0, fontSize: "11px", color: t.muted, textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 600 }}>
            {formatDateFr(today)}
          </p>
          <h1 style={{ margin: "4px 0 0", fontSize: "24px", fontWeight: 900, color: t.text, letterSpacing: "-0.03em", lineHeight: 1.1 }}>
            {getGreeting()}, {user?.firstName} 👋
          </h1>
        </div>
        
      </div>

      {/* ── ROW 1 · Catalogue stats ────────────────────────────────────────── */}
      <div style={{
        background: t.surface, border: `1px solid ${t.line}`,
        borderRadius: "14px", padding: "20px 22px",
        display: "flex", flexDirection: "column", gap: "4px",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "20px", flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: "160px" }}>
            <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: t.bg2, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Package size={18} color={t.muted} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: "11px", color: t.muted, textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 600 }}>Catalogue</p>
              {productStats && (
                <p style={{ margin: "1px 0 0", fontSize: "26px", fontWeight: 900, color: t.text, letterSpacing: "-0.04em", lineHeight: 1 }}>
                  {productStats.total.toLocaleString("fr-FR")}
                  <span style={{ fontSize: "12px", fontWeight: 500, color: t.muted, marginLeft: "5px" }}>produits</span>
                </p>
              )}
            </div>
          </div>

          <div style={{ width: "1px", height: "48px", background: t.line, flexShrink: 0 }} />

          {loadingProds ? (
            <span style={{ fontSize: "12px", color: t.muted }}>Chargement…</span>
          ) : productStats ? (
            <div style={{ display: "flex", gap: "10px", flex: 1, flexWrap: "wrap", alignItems: "center" }}>
              {[
                { icon: <CheckCircle size={13} />, label: "En stock",        value: productStats.inStock,       accent: "#22c55e" },
                { icon: <XCircle size={13} />,     label: "Épuisés",         value: productStats.outOfStock,    accent: "#ef4444" },
                { icon: <Layers2 size={13} />,     label: "Groupes variants", value: productStats.variantGroups, accent: "#8b5cf6" },
              ].map(m => (
                <div key={m.label} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 14px", borderRadius: "10px", background: t.bg2, border: `1px solid ${t.line}` }}>
                  <div style={{ color: m.accent }}>{m.icon}</div>
                  <div>
                    <div style={{ fontSize: "10px", color: t.muted, fontWeight: 500 }}>{m.label}</div>
                    <div style={{ fontSize: "16px", fontWeight: 800, color: m.accent, letterSpacing: "-0.02em", lineHeight: 1.1 }}>
                      {m.value.toLocaleString("fr-FR")}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: "12px", color: t.muted }}>Impossible de charger.</div>
          )}

          {productStats && <div style={{ width: "1px", height: "48px", background: t.line, flexShrink: 0 }} />}
          {productStats && <StockRing inStock={productStats.inStock} outOfStock={productStats.outOfStock} t={t} />}
        </div>
      </div>

      {/* ── ROW 2 · Chart + Devis ─────────────────────────────────────────── */}
      <div style={{ display: "flex", gap: "2%", alignItems: "stretch" }}>

        {/* Chart — 60% */}
        <div style={{
          width: "60%", flexShrink: 0,
          background: t.surface, border: `1px solid ${t.line}`,
          borderRadius: "14px", padding: "20px 24px 16px",
        }}>
          <div style={{ marginBottom: "16px" }}>
            <p style={{ margin: 0, fontSize: "11px", color: t.muted, textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 600 }}>Nouveaux inscrits</p>
            <p style={{ margin: "2px 0 0", fontSize: "11px", color: t.muted }}>7 derniers jours</p>
          </div>
          <div style={{ height: "110px" }}>
            {loadingUsers ? (
              <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", color: t.muted }}>Chargement…</div>
            ) : weekData.length > 0 ? (
              <AreaChart data={weekData} t={t} />
            ) : (
              <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", color: t.muted }}>Aucune donnée disponible</div>
            )}
          </div>
        </div>

        {/* Devis — 38% */}
        <div style={{
          flex: 1,
          background: t.surface, border: `1px solid ${t.line}`,
          borderRadius: "14px", overflow: "hidden",
          display: "flex", flexDirection: "column", minWidth: 0,
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px 12px", borderBottom: `1px solid ${t.line}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
              <FileText size={13} color={t.muted} />
              <span style={{ fontSize: "12px", fontWeight: 700, color: t.text }}>Dernières demandes</span>
            </div>
            <button
              onClick={() => navigate("/devis")}
              style={{ display: "flex", alignItems: "center", gap: "3px", fontSize: "11px", fontWeight: 600, color: t.muted, background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", padding: "3px 7px", borderRadius: "6px", transition: "all .12s" }}
              onMouseEnter={e => { e.currentTarget.style.background = t.bg2; e.currentTarget.style.color = t.text; }}
              onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = t.muted; }}
            >
              Voir tout <ArrowUpRight size={11} />
            </button>
          </div>
          <div style={{ flex: 1, overflowY: "auto" }}>
            {loadingDevis ? (
              <div style={{ padding: "32px", textAlign: "center", fontSize: "12px", color: t.muted }}>Chargement…</div>
            ) : recentDevis.length === 0 ? (
              <div style={{ padding: "32px 16px", textAlign: "center" }}>
                <FileText size={24} color={t.muted} style={{ margin: "0 auto 8px", display: "block", opacity: 0.3 }} />
                <p style={{ margin: 0, fontSize: "12px", color: t.muted }}>Aucune demande</p>
              </div>
            ) : (
              <div style={{ padding: "4px 6px" }}>
                {recentDevis.map(d => (
                  <DevisRow key={d.id} d={d} t={t} onClick={() => navigate("/devis")} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── ROW 3 · Latest messages (full width) ──────────────────────────── */}
      <div style={{
        background: t.surface, border: `1px solid ${t.line}`,
        borderRadius: "14px", overflow: "hidden",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px 12px", borderBottom: `1px solid ${t.line}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Mail size={13} color={t.muted} />
            <span style={{ fontSize: "12px", fontWeight: 700, color: t.text }}>Derniers messages</span>

          </div>
          <button
            onClick={() => navigate("/contact")}
            style={{ display: "flex", alignItems: "center", gap: "3px", fontSize: "11px", fontWeight: 600, color: t.muted, background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", padding: "3px 7px", borderRadius: "6px", transition: "all .12s" }}
            onMouseEnter={e => { e.currentTarget.style.background = t.bg2; e.currentTarget.style.color = t.text; }}
            onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = t.muted; }}
          >
            Voir tout <ArrowUpRight size={11} />
          </button>
        </div>

        {loadingMsgs ? (
          <div style={{ padding: "32px", textAlign: "center", fontSize: "12px", color: t.muted }}>Chargement…</div>
        ) : messages.length === 0 ? (
          <div style={{ padding: "32px 16px", textAlign: "center" }}>
            <Mail size={24} color={t.muted} style={{ margin: "0 auto 8px", display: "block", opacity: 0.3 }} />
            <p style={{ margin: 0, fontSize: "12px", color: t.muted }}>Aucun message reçu</p>
          </div>
        ) : (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "0",
          }}>
            {messages.map((msg, i) => (
              <div
                key={msg.id}
                style={{
                  borderRight: (i + 1) % 3 !== 0 ? `1px solid ${t.line}` : "none",
                  borderBottom: i < messages.length - 3 ? `1px solid ${t.line}` : "none",
                }}
              >
                <MessageRow msg={msg} t={t} onClick={() => navigate("/contact")} />
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}