/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from "react";
import { useTheme } from "../../../context/ThemeContext";
import { useAuth } from "../../../context/AuthContext";
import { api } from "../../../services/api";
import { Package, CheckCircle, XCircle, Layers2 } from "lucide-react";

interface DayStat { date: string; count: number }
interface ProductStats {
  total:           number;
  inStock:         number;
  outOfStock:      number;
  variantProducts: number;
  variantGroups:   number;
  noPriceCount:    number;
}

const DAYS_FR = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];

// ─── Smooth area chart ────────────────────────────────────────────────────────
function AreaChart({ data, t }: { data: DayStat[]; t: any }) {
  const W      = 600;
  const H      = 110;
  const PAD    = { top: 24, right: 16, bottom: 32, left: 28 };
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top  - PAD.bottom;

  const counts = data.map(d => d.count);
  const max    = Math.max(...counts, 1);

  const pts = data.map((d, i) => ({
    x: PAD.left + (i / (data.length - 1)) * innerW,
    y: PAD.top  + (1 - d.count / max)     * innerH,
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
  const bottom   = (PAD.top + innerH).toFixed(1);
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${bottom} L ${pts[0].x.toFixed(1)} ${bottom} Z`;
  const today    = pts[pts.length - 1];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none"
      style={{ width: "100%", height: "100%", overflow: "visible" }}>

      {/* Grid lines */}
      {[0, 0.5, 1].map((pct, i) => {
        const y   = PAD.top + pct * innerH;
        const val = Math.round(max * (1 - pct));
        return (
          <g key={i}>
            <line x1={PAD.left} y1={y} x2={PAD.left + innerW} y2={y}
              stroke={t.line} strokeWidth="0.5"
              strokeDasharray={pct === 0 ? "none" : "3 4"} />
            <text x={PAD.left - 6} y={y + 4} textAnchor="end"
              fontSize="9" fill={t.muted} fontFamily="inherit" opacity="0.7">
              {val}
            </text>
          </g>
        );
      })}

      {/* Today vertical guide */}
      <line x1={today.x} y1={PAD.top} x2={today.x} y2={PAD.top + innerH}
        stroke={t.text} strokeWidth="0.5" strokeDasharray="3 4" opacity="0.25" />

      {/* Area fill */}
      <path d={areaPath} fill={t.text} fillOpacity="0.05" />

      {/* Line */}
      <path d={linePath} fill="none" stroke={t.text} strokeWidth="1.5"
        strokeLinecap="round" strokeLinejoin="round" />

      {/* Dots + labels */}
      {pts.map((p, i) => {
        const isToday = i === pts.length - 1;
        const dayIdx  = new Date(p.date + "T00:00:00").getDay();
        const label   = isToday ? "Auj." : DAYS_FR[dayIdx];
        return (
          <g key={p.date}>
            {isToday && (
              <circle cx={p.x} cy={p.y} r="6"
                fill={t.text} fillOpacity="0.08" stroke="none" />
            )}
            <circle cx={p.x} cy={p.y} r={isToday ? 3.5 : 2.5}
              fill={isToday ? t.text : t.surface}
              stroke={t.text} strokeWidth="1.5" />
            {p.count > 0 && (
              <text x={p.x} y={p.y - 9} textAnchor="middle"
                fontSize="9" fontWeight={isToday ? "700" : "400"}
                fill={isToday ? t.text : t.muted} fontFamily="inherit">
                {p.count}
              </text>
            )}
            <text x={p.x} y={PAD.top + innerH + 16} textAnchor="middle"
              fontSize="9" fontWeight={isToday ? "700" : "400"}
              fill={isToday ? t.text : t.muted} fontFamily="inherit"
              letterSpacing="0.04em">
              {label.toUpperCase()}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ─── Stat card ────────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, sub, accent, t }: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  sub?: string;
  accent?: string;
  t: any;
}) {
  return (
    <div style={{
      background: t.surface,
      border: `1px solid ${t.line}`,
      borderRadius: "12px",
      padding: "16px 18px",
      display: "flex",
      alignItems: "flex-start",
      gap: "14px",
      flex: "1 1 140px",
      minWidth: 0,
    }}>
      <div style={{
        width: "34px", height: "34px", borderRadius: "9px",
        background: accent ? `${accent}14` : t.bg2,
        display: "flex", alignItems: "center", justifyContent: "center",
        flexShrink: 0,
        color: accent ?? t.muted,
      }}>
        {icon}
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{
          fontSize: "22px", fontWeight: 800, color: t.text,
          letterSpacing: "-0.03em", lineHeight: 1,
        }}>
          {typeof value === "number" ? value.toLocaleString("fr-FR") : value}
        </div>
        <div style={{ fontSize: "12px", color: t.muted, marginTop: "3px", fontWeight: 500 }}>
          {label}
        </div>
        {sub && (
          <div style={{ fontSize: "11px", color: accent ?? t.muted, marginTop: "2px", opacity: 0.8 }}>
            {sub}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Mini donut for stock ratio ───────────────────────────────────────────────
function StockDonut({ inStock, outOfStock, t }: { inStock: number; outOfStock: number; t: any }) {
  const total = inStock + outOfStock;
  if (total === 0) return null;

  const R            = 28;
  const STROKE       = 7;
  const circumference = 2 * Math.PI * R;
  const inStockPct   = inStock / total;
  const dash         = inStockPct * circumference;
  const gap          = circumference - dash;
  const pct          = Math.round(inStockPct * 100);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
      <svg width={70} height={70} viewBox="0 0 70 70">
        {/* Background track */}
        <circle cx="35" cy="35" r={R} fill="none"
          stroke={t.line} strokeWidth={STROKE} />
        {/* In-stock arc */}
        <circle cx="35" cy="35" r={R} fill="none"
          stroke="#22c55e" strokeWidth={STROKE}
          strokeDasharray={`${dash} ${gap}`}
          strokeLinecap="round"
          transform="rotate(-90 35 35)" />
        {/* Out-of-stock arc — start where in-stock ends */}
        <circle cx="35" cy="35" r={R} fill="none"
          stroke="#ef4444" strokeWidth={STROKE}
          strokeDasharray={`${gap} ${dash}`}
          strokeLinecap="round"
          transform={`rotate(${-90 + inStockPct * 360} 35 35)`} />
        <text x="35" y="39" textAnchor="middle"
          fontSize="12" fontWeight="700" fill={t.text} fontFamily="inherit">
          {pct}%
        </text>
      </svg>
      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#22c55e", flexShrink: 0 }} />
          <span style={{ fontSize: "12px", color: t.muted }}>En stock</span>
          <span style={{ fontSize: "12px", fontWeight: 700, color: t.text, marginLeft: "auto" }}>{inStock.toLocaleString("fr-FR")}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#ef4444", flexShrink: 0 }} />
          <span style={{ fontSize: "12px", color: t.muted }}>Épuisé</span>
          <span style={{ fontSize: "12px", fontWeight: 700, color: t.text, marginLeft: "auto" }}>{outOfStock.toLocaleString("fr-FR")}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function OverviewPage() {
  const { t } = useTheme();
  const { user } = useAuth();

  const [weekData,      setWeekData]      = useState<DayStat[]>([]);
  const [productStats,  setProductStats]  = useState<ProductStats | null>(null);
  const [loadingUsers,  setLoadingUsers]  = useState(true);
  const [loadingProds,  setLoadingProds]  = useState(true);

  useEffect(() => {
    if (user?.role !== "admin") return;

    // User signups chart
    api.get<any>("/api/users/stats/new")
      .then(res => setWeekData(res.data ?? []))
      .finally(() => setLoadingUsers(false));

    // Product stats
    api.get<any>("/api/products/stats")
      .then(res => setProductStats(res.data ?? null))
      .finally(() => setLoadingProds(false));
  }, [user]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", maxWidth: "860px" }}>

      {/* ── Product stats ──────────────────────────────────────────────────── */}
      <section>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: "12px" }}>
          <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: t.text }}>Catalogue</p>
          <p style={{ margin: 0, fontSize: "11px", color: t.muted }}>Vue d'ensemble</p>
        </div>

        {loadingProds ? (
          <div style={{ height: "80px", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontSize: "13px", color: t.muted }}>Chargement…</span>
          </div>
        ) : productStats ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {/* Top row: stat cards */}
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <StatCard
                icon={<Package size={16} />}
                label="Produits total"
                value={productStats.total}
                t={t}
              />
              <StatCard
                icon={<CheckCircle size={16} />}
                label="En stock"
                value={productStats.inStock}
                sub={`${Math.round((productStats.inStock / productStats.total) * 100)}% du catalogue`}
                accent="#22c55e"
                t={t}
              />
              <StatCard
                icon={<XCircle size={16} />}
                label="Épuisés"
                value={productStats.outOfStock}
                sub={`${Math.round((productStats.outOfStock / productStats.total) * 100)}% du catalogue`}
                accent="#ef4444"
                t={t}
              />
              <StatCard
                icon={<Layers2 size={16} />}
                label="Groupes variants"
                value={productStats.variantGroups}
                sub={`${productStats.variantProducts} produits liés`}
                accent="#8b5cf6"
                t={t}
              />

            </div>

            {/* Bottom row: donut + inline breakdown */}
            <div style={{
              background: t.surface,
              border: `1px solid ${t.line}`,
              borderRadius: "12px",
              padding: "16px 20px",
              display: "flex",
              alignItems: "center",
              gap: "32px",
              flexWrap: "wrap",
            }}>
              <StockDonut inStock={productStats.inStock} outOfStock={productStats.outOfStock} t={t} />

              <div style={{ width: "1px", height: "48px", background: t.line, flexShrink: 0 }} />

              <div style={{ display: "flex", gap: "28px", flexWrap: "wrap" }}>
                <div>
                  <div style={{ fontSize: "11px", color: t.muted, marginBottom: "2px" }}>Standalone</div>
                  <div style={{ fontSize: "18px", fontWeight: 700, color: t.text, letterSpacing: "-0.02em" }}>
                    {(productStats.total - productStats.variantProducts).toLocaleString("fr-FR")}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: "11px", color: t.muted, marginBottom: "2px" }}>En variante</div>
                  <div style={{ fontSize: "18px", fontWeight: 700, color: "#8b5cf6", letterSpacing: "-0.02em" }}>
                    {productStats.variantProducts.toLocaleString("fr-FR")}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: "11px", color: t.muted, marginBottom: "2px" }}>Groupes</div>
                  <div style={{ fontSize: "18px", fontWeight: 700, color: "#8b5cf6", letterSpacing: "-0.02em" }}>
                    {productStats.variantGroups.toLocaleString("fr-FR")}
                  </div>
                </div>

              </div>
            </div>
          </div>
        ) : (
          <div style={{ fontSize: "13px", color: t.muted }}>Impossible de charger les statistiques.</div>
        )}
      </section>

      {/* ── User signups chart ─────────────────────────────────────────────── */}
      <section>
        <div style={{
          background: t.surface,
          border: `1px solid ${t.line}`,
          borderRadius: "12px",
          padding: "18px 20px 16px",
        }}>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: "16px" }}>
            <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: t.text }}>
              Nouveaux inscrits
            </p>
            <p style={{ margin: 0, fontSize: "11px", color: t.muted }}>7 derniers jours</p>
          </div>

          <div style={{ height: "110px" }}>
            {loadingUsers ? (
              <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", color: t.muted }}>
                Chargement…
              </div>
            ) : weekData.length > 0 ? (
              <AreaChart data={weekData} t={t} />
            ) : (
              <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", color: t.muted }}>
                Aucune donnée disponible
              </div>
            )}
          </div>
        </div>
      </section>

    </div>
  );
}