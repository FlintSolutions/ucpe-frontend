import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { api } from "../../services/api";
import {
  ChevronRight, Package, Loader, AlertCircle,
  ShoppingBag, X, Calendar, MapPin, RotateCcw,
} from "lucide-react";
import DashboardLayout from "./DashboardLayout";

type ThemeTokens = ReturnType<typeof useTheme>["t"];

interface DevisItem {
  productId: number;
  title: string;
  price: number;
  quantity: number;
  images?: string[];
}

interface DevisDelivery {
  zone: string;
  autreDept?: string;
  date: string;
  type: "ECO" | "PREMIUM";
  ecoSlot?: "am" | "pm";
  heurePremium?: string;
  lieuNom?: string;
  lieuAdresse1?: string;
  lieuCP?: string;
  lieuVille?: string;
  lieuContact?: string;
  lieuTelPortable?: string;
  installationPar?: string;
}

interface DevisPickup {
  date: string;
  type: "ECO" | "PREMIUM";
  ecoSlot?: "am" | "pm";
  heurePremium?: string;
}

interface Devis {
  id: number;
  items: DevisItem[];
  message: string | null;
  status: "pending" | "processing" | "sent" | "rejected";
  adminNote: string | null;
  dateEvenement: string | null;
  nombreJours: number | null;
  delivery: DevisDelivery | null;
  pickup: DevisPickup | null;
  codePromo: string | null;
  totalFinal: number | null;
  createdAt: string;
}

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

function fmtPrice(p: number | null) {
  return p == null || isNaN(p) ? "—" : `${p.toFixed(2)} €`;
}

function fmtDate(s: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  }).format(new Date(s));
}

function fmtDay(s: string | null) {
  if (!s) return "—";
  try {
    return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(s));
  } catch { return s; }
}

function zoneLabel(d: DevisDelivery | null) {
  if (!d) return "—";
  if (d.zone === "paris") return "Paris-RP";
  if (d.zone === "oise") return "Oise";
  if (d.zone === "enlevement") return "Enlèvement (95)";
  return d.autreDept ? `Dépt. ${d.autreDept}` : "Autre dépt.";
}

function slotLabel(type: "ECO" | "PREMIUM", slot?: string, heure?: string) {
  if (type === "ECO") return `Économique — ${slot === "am" ? "09h–13h" : "13h–18h"}`;
  return `Premium — ${heure ? `${heure}h00` : "—"}`;
}

function DRow({ label, value, t }: { label: string; value: string; t: ThemeTokens }) {
  return (
    <div style={{ display: "flex", gap: "6px", marginBottom: "5px" }}>
      <span style={{ fontSize: "12px", color: t.muted, flexShrink: 0, minWidth: "80px" }}>{label}</span>
      <span style={{ fontSize: "12px", color: t.text, fontWeight: 500, lineHeight: 1.4 }}>{value}</span>
    </div>
  );
}

function DSection({ title, children, t }: { title: string; children: React.ReactNode; t: ThemeTokens }) {
  return (
    <div style={{ marginBottom: "14px" }}>
      <div style={{
        fontSize: "10px", fontWeight: 700, color: t.muted,
        textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "7px",
      }}>{title}</div>
      <div style={{ background: t.bg, borderRadius: "7px", padding: "10px 12px" }}>
        {children}
      </div>
    </div>
  );
}

// ── Detail panel ──────────────────────────────────────────────────────────────
function DevisDetail({ devis, onClose, t }: { devis: Devis; onClose: () => void; t: ThemeTokens }) {
  const API = import.meta.env.VITE_API_URL ?? "";
  const totalProduits = devis.items.reduce((s, i) => s + i.price * i.quantity, 0);
  const [promoPercent, setPromoPercent] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPromoPercent(null);
    if (!devis.codePromo) return;
    api.get<{ success: boolean; data: { value: number } }>(
      `/api/codepromo/validate?code=${encodeURIComponent(devis.codePromo)}`
    )
      .then(res => setPromoPercent(res.data?.value ?? null))
      .catch(() => setPromoPercent(null));
  }, [devis.codePromo]);

  const discountAmount = promoPercent != null ? (totalProduits * promoPercent) / 100 : null;
  const totalApresPromo = discountAmount != null ? totalProduits - discountAmount : null;
  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div style={{
        padding: "10px 14px", borderBottom: `1px solid ${t.line}`,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexShrink: 0, background: t.bg,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ fontSize: "14px", fontWeight: 700, color: t.text }}>Demande #{devis.id}</span>
          <span style={{ fontSize: "11px", color: t.muted }}>{fmtDate(devis.createdAt)}</span>
        </div>
        <button onClick={onClose} style={{
          width: "26px", height: "26px", borderRadius: "6px",
          border: `1px solid ${t.line}`, background: "transparent",
          cursor: "pointer", display: "flex", alignItems: "center",
          justifyContent: "center", color: t.muted, transition: "all .12s",
        }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = t.text; (e.currentTarget as HTMLElement).style.color = t.text; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = t.line; (e.currentTarget as HTMLElement).style.color = t.muted; }}
        >
          <X size={13} />
        </button>
      </div>

      {/* Scrollable body */}
      <div className="devis-scroll" style={{ flex: 1, overflowY: "auto", padding: "14px" }}>

        {/* Articles */}
        <DSection title="Articles" t={t}>
          {devis.items.map((item, idx) => (
            <div key={idx} style={{
              display: "flex", alignItems: "center", gap: "10px",
              paddingBottom: idx < devis.items.length - 1 ? "8px" : 0,
              marginBottom: idx < devis.items.length - 1 ? "8px" : 0,
              borderBottom: idx < devis.items.length - 1 ? `1px solid ${t.line}` : "none",
            }}>
              <div style={{
                width: "40px", height: "40px", borderRadius: "6px", flexShrink: 0,
                overflow: "hidden", background: t.bg2, border: `1px solid ${t.line}`,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                {item.images?.[0]
                  ? <img src={`${API}${item.images[0]}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt={item.title} />
                  : <Package size={16} color={t.muted} />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: "12px", fontWeight: 600, color: t.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</div>
                <div style={{ fontSize: "11px", color: t.muted }}>{item.quantity} × {fmtPrice(item.price)}</div>
              </div>
              <div style={{ fontSize: "12px", fontWeight: 700, color: t.text, flexShrink: 0 }}>{fmtPrice(item.price * item.quantity)}</div>
            </div>
          ))}

          {/* Total estimé produits */}
          <div style={{
            display: "flex", justifyContent: "space-between",
            paddingTop: "10px", marginTop: "4px", borderTop: `1px solid ${t.line}`,
          }}>
            <span style={{ fontSize: "12px", fontWeight: 600, color: t.muted }}>Total estimé des produits</span>
            <span style={{
              fontSize: "13px", fontWeight: 700,
              color: discountAmount != null ? t.muted : t.text,
              textDecoration: discountAmount != null ? "line-through" : "none",
            }}>
              {fmtPrice(totalProduits)}
            </span>
          </div>

          {/* Promo code */}
          {devis.codePromo && (
            <div style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "8px 10px", margin: "6px 0 0",
              background: "rgba(22,163,74,0.06)",
              border: "1px solid rgba(22,163,74,0.18)",
              borderRadius: "8px",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ fontSize: "11px", fontWeight: 800, color: "#16a34a", fontFamily: "monospace", letterSpacing: "0.04em" }}>
                  {devis.codePromo}
                </span>
                {promoPercent != null
                  ? <span style={{ fontSize: "10px", color: "#16a34a", fontWeight: 600 }}>−{promoPercent}%</span>
                  : <span style={{ fontSize: "10px", color: "#16a34a", opacity: 0.5, fontStyle: "italic" }}>chargement…</span>
                }
              </div>
              {discountAmount != null && (
                <span style={{ fontSize: "12px", fontWeight: 800, color: "#16a34a" }}>
                  −{discountAmount.toFixed(2)} €
                </span>
              )}
            </div>
          )}

          {/* After promo subtotal */}
          {totalApresPromo != null && (
            <div style={{
              display: "flex", justifyContent: "space-between",
              paddingTop: "8px", marginTop: "4px",
            }}>
              <span style={{ fontSize: "12px", fontWeight: 700, color: t.text }}>Après remise</span>
              <span style={{ fontSize: "13px", fontWeight: 800, color: t.text }}>{fmtPrice(totalApresPromo)}</span>
            </div>
          )}

          {/* Total final */}
          {devis.totalFinal != null && (
            <div style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              paddingTop: "10px", marginTop: "8px", borderTop: `2px solid ${t.text}`,
            }}>
              <div>
                <span style={{ fontSize: "13px", fontWeight: 800, color: t.text }}>Total final</span>
                <span style={{ fontSize: "10px", color: t.muted, marginLeft: "6px" }}>(établi par notre équipe)</span>
              </div>
              <span style={{ fontSize: "16px", fontWeight: 800, color: t.text }}>{fmtPrice(devis.totalFinal)}</span>
            </div>
          )}
        </DSection>

        {/* Événement */}
        {(devis.dateEvenement || devis.nombreJours) && (
          <DSection title="Événement" t={t}>
            {devis.dateEvenement && <DRow label="Date" value={fmtDay(devis.dateEvenement)} t={t} />}
            {devis.nombreJours != null && <DRow label="Durée" value={`${devis.nombreJours} jour${devis.nombreJours > 1 ? "s" : ""}`} t={t} />}
          </DSection>
        )}

        {/* Livraison */}
        {devis.delivery && (
          <DSection title={`Livraison — ${zoneLabel(devis.delivery)}`} t={t}>
            <DRow label="Date" value={fmtDay(devis.delivery.date)} t={t} />
            <DRow label="Type" value={slotLabel(devis.delivery.type, devis.delivery.ecoSlot, devis.delivery.heurePremium)} t={t} />
            {devis.delivery.lieuNom && (
              <DRow label="Lieu" value={[devis.delivery.lieuNom, devis.delivery.lieuAdresse1, `${devis.delivery.lieuCP || ""} ${devis.delivery.lieuVille || ""}`.trim()].filter(Boolean).join(", ")} t={t} />
            )}
            {devis.delivery.lieuContact && (
              <DRow label="Contact" value={[devis.delivery.lieuContact, devis.delivery.lieuTelPortable].filter(Boolean).join(" — ")} t={t} />
            )}
            {devis.delivery.installationPar && devis.delivery.installationPar !== "none" && (
              <DRow label="Installation" value={devis.delivery.installationPar === "pro" ? "Par Solutions-Événements" : "Par vos soins"} t={t} />
            )}
          </DSection>
        )}

        {/* Reprise */}
        {devis.pickup && (
          <DSection title="Reprise" t={t}>
            <DRow label="Date" value={fmtDay(devis.pickup.date)} t={t} />
            <DRow label="Type" value={slotLabel(devis.pickup.type, devis.pickup.ecoSlot, devis.pickup.heurePremium)} t={t} />
          </DSection>
        )}

      </div>
    </div>
  );
}

// ── List row ──────────────────────────────────────────────────────────────────
function DevisRow({ devis, isSelected, onClick, t }: {
  devis: Devis; isSelected: boolean; onClick: () => void; t: ThemeTokens;
}) {
  const total = devis.items.reduce((s, i) => s + i.price * i.quantity, 0);
  const API = import.meta.env.VITE_API_URL ?? "";
  const firstImage = devis.items.find(i => i.images?.[0])?.images?.[0];
  const [promoPercent, setPromoPercent] = useState<number | null>(null);
  useEffect(() => {
    if (!devis.codePromo) return;
    api.get<{ success: boolean; data: { value: number } }>(
      `/api/codepromo/validate?code=${encodeURIComponent(devis.codePromo)}`
    )
      .then(res => setPromoPercent(res.data?.value ?? null))
      .catch(() => setPromoPercent(null));
  }, [devis.codePromo]);

  const discountAmount = promoPercent != null ? (total * promoPercent) / 100 : null;
  const totalApresPromo = discountAmount != null ? total - discountAmount : null;
  return (
    <div
      onClick={onClick}
      style={{
        display: "flex", alignItems: "center", gap: "12px",
        padding: "12px 16px", cursor: "pointer",
        borderBottom: `1px solid ${t.line}`,
        background: isSelected ? t.bg2 : t.surface,
        borderLeft: `3px solid ${isSelected ? t.text : "transparent"}`,
        transition: "background .12s",
      }}
      onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = t.bg; }}
      onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = t.surface; }}
    >
      <div style={{
        width: "48px", height: "48px", borderRadius: "8px", flexShrink: 0,
        overflow: "hidden", background: t.bg2, border: `1px solid ${t.line}`,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        {firstImage
          ? <img src={`${API}${firstImage}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" />
          : <Package size={20} color={t.muted} />}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginBottom: "3px" }}>
          <span style={{ fontSize: "13px", fontWeight: 700, color: t.text }}>Demande #{devis.id}</span>
          <span style={{ fontSize: "11px", color: t.muted }}>
            {devis.items.length} article{devis.items.length > 1 ? "s" : ""}
          </span>
        </div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          {devis.dateEvenement && (
            <span style={{ fontSize: "11px", color: t.muted, display: "flex", alignItems: "center", gap: "3px" }}>
              <Calendar size={10} /> {fmtDay(devis.dateEvenement)}
            </span>
          )}
          {devis.delivery && (
            <span style={{ fontSize: "11px", color: t.muted, display: "flex", alignItems: "center", gap: "3px" }}>
              <MapPin size={10} /> {zoneLabel(devis.delivery)}
            </span>
          )}
          {devis.pickup && (
            <span style={{ fontSize: "11px", color: t.muted, display: "flex", alignItems: "center", gap: "3px" }}>
              <RotateCcw size={10} /> {fmtDay(devis.pickup.date)}
            </span>
          )}
        </div>
        <div style={{ fontSize: "10px", color: t.muted, marginTop: "3px" }}>{fmtDate(devis.createdAt)}</div>
      </div>

      <div style={{ flexShrink: 0, textAlign: "right" }}>
        {devis.totalFinal != null ? (
          <>
            <div style={{ fontSize: "14px", fontWeight: 800, color: t.text }}>{fmtPrice(devis.totalFinal)}</div>
            <div style={{ fontSize: "9px", color: t.muted, marginTop: "1px" }}>total final</div>
          </>
        ) : totalApresPromo != null ? (
          <>
            <div style={{ fontSize: "11px", color: t.muted, textDecoration: "line-through" }}>{fmtPrice(total)}</div>
            <div style={{ fontSize: "14px", fontWeight: 800, color: "#16a34a" }}>{fmtPrice(totalApresPromo)}</div>
            <div style={{ fontSize: "9px", color: "#16a34a" }}>après remise</div>
          </>
        ) : (
          <div style={{ fontSize: "14px", fontWeight: 800, color: t.text }}>{fmtPrice(total)}</div>
        )}
        <div style={{ fontSize: "10px", color: t.muted, marginTop: "2px" }}>
          {isSelected ? "Ouvert" : "Voir →"}
        </div>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function DevisPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { t } = useTheme();

  const [devisList, setDevisList] = useState<Devis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    (async () => {
      setLoading(true); setError(null);
      try {
        const res = await api.get<{ success: boolean; data: Devis[] }>("/api/devis/me");
        setDevisList(res.data ?? []);
      } catch {
        setError("Impossible de charger vos demandes de devis");
      } finally {
        setLoading(false);
      }
    })();
  }, [user, navigate]);

  const selectedDevis = devisList.find(d => d.id === selectedId) ?? null;
  const isOpen = selectedDevis !== null;

  const content = (
    <div style={{ padding: "14px 16px 0", display: "flex", flexDirection: "column", height: "650px", overflow: "hidden" }}>

      <div style={{ marginBottom: "10px", flexShrink: 0 }}>
        <h1 style={{ margin: 0, fontSize: "17px", fontWeight: 700, color: t.text, letterSpacing: "-0.02em" }}>
          Mes demandes de devis
          {!loading && devisList.length > 0 && (
            <span style={{ fontSize: "12px", fontWeight: 400, color: t.muted, marginLeft: "10px" }}>
              {devisList.length} demande{devisList.length > 1 ? "s" : ""}
            </span>
          )}
        </h1>
      </div>

      {loading ? (
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ textAlign: "center" }}>
            <Loader size={28} color={t.muted} style={{ margin: "0 auto 10px", animation: "spin 1s linear infinite", display: "block" }} />
            <p style={{ fontSize: "12px", color: t.muted, margin: 0 }}>Chargement…</p>
            <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
          </div>
        </div>
      ) : error ? (
        <div style={{ padding: "12px 14px", background: t.surface, border: `1px solid #e53535`, borderRadius: "8px", display: "flex", gap: "10px", alignItems: "center" }}>
          <AlertCircle size={16} color="#e53535" style={{ flexShrink: 0 }} />
          <p style={{ margin: 0, fontSize: "12px", color: "#e53535" }}>{error}</p>
        </div>
      ) : devisList.length === 0 ? (
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ textAlign: "center" }}>
            <ShoppingBag size={36} color={t.muted} style={{ margin: "0 auto 12px", display: "block", opacity: 0.4 }} />
            <p style={{ margin: "0 0 4px", fontSize: "14px", fontWeight: 700, color: t.text }}>Aucune demande</p>
            <p style={{ margin: "0 0 16px", fontSize: "12px", color: t.muted }}>Vous n'avez pas encore soumis de demande de devis</p>
            <button onClick={() => navigate("/products")} style={{
              padding: "8px 18px", borderRadius: "7px", border: "none", background: t.text,
              color: t.surface, fontSize: "12px", fontWeight: 700, cursor: "pointer",
              fontFamily: "inherit", display: "inline-flex", alignItems: "center", gap: "5px",
            }}>
              Explorer les produits <ChevronRight size={12} />
            </button>
          </div>
        </div>
      ) : isMobile ? (
        <div style={{ flex: 1, overflowY: "auto", paddingBottom: "24px" }}>
          <div style={{ border: `1px solid ${t.line}`, borderRadius: "10px", overflow: "hidden", background: t.surface }}>
            {devisList.map((d, idx) => {
              const isLast = idx === devisList.length - 1;
              const isExp = selectedId === d.id;
              const total = d.items.reduce((s, i) => s + i.price * i.quantity, 0);
              const API = import.meta.env.VITE_API_URL ?? "";
              const firstImage = d.items.find(i => i.images?.[0])?.images?.[0];
              return (
                <div key={d.id} style={{ borderBottom: isLast ? "none" : `1px solid ${t.line}` }}>
                  <div onClick={() => setSelectedId(isExp ? null : d.id)} style={{
                    display: "flex", alignItems: "center", gap: "10px",
                    padding: "11px 13px", cursor: "pointer",
                    background: isExp ? t.bg2 : t.surface,
                    borderLeft: `3px solid ${isExp ? t.text : "transparent"}`,
                  }}>
                    <div style={{
                      width: "40px", height: "40px", borderRadius: "7px", flexShrink: 0,
                      overflow: "hidden", background: t.bg2, border: `1px solid ${t.line}`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      {firstImage
                        ? <img src={`${API}${firstImage}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" />
                        : <Package size={16} color={t.muted} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: "13px", fontWeight: 700, color: t.text }}>Demande #{d.id}</div>
                      <div style={{ fontSize: "11px", color: t.muted }}>
                        {d.items.length} article{d.items.length > 1 ? "s" : ""}
                        {d.dateEvenement ? ` · ${fmtDay(d.dateEvenement)}` : ""}
                      </div>
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div style={{ fontSize: "13px", fontWeight: 800, color: t.text }}>
                        {d.totalFinal != null ? fmtPrice(d.totalFinal) : fmtPrice(total)}
                      </div>
                      <div style={{ fontSize: "10px", color: t.muted, marginTop: "2px" }}>{isExp ? "▲" : "▼"}</div>
                    </div>
                  </div>
                  {isExp && (
                    <div style={{ borderTop: `1px solid ${t.line}` }}>
                      <DevisDetail devis={d} onClose={() => setSelectedId(null)} t={t} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div style={{ flex: 1, display: "flex", gap: "4%", minHeight: 0, overflow: "hidden" }}>
          {/* List panel */}
          <div style={{
            flex: isOpen ? "0 0 48%" : "0 0 100%",
            transition: "flex .25s ease",
            overflow: "hidden",
            display: "flex", flexDirection: "column",
            border: `1px solid ${t.line}`, borderRadius: "10px",
            background: t.surface, minHeight: 0,
          }}>
            <div style={{
              padding: "8px 16px", borderBottom: `1px solid ${t.line}`,
              fontSize: "10px", fontWeight: 700, color: t.muted,
              textTransform: "uppercase", letterSpacing: "0.07em",
              background: t.bg, flexShrink: 0,
            }}>
              {devisList.length} demande{devisList.length > 1 ? "s" : ""}
            </div>
            <div className="devis-scroll" style={{ flex: 1, overflowY: "auto" }}>
              {devisList.map(d => (
                <DevisRow
                  key={d.id} devis={d}
                  isSelected={selectedId === d.id}
                  onClick={() => setSelectedId(selectedId === d.id ? null : d.id)}
                  t={t}
                />
              ))}
            </div>
          </div>

          {/* Detail panel */}
          <div style={{
            flex: isOpen ? "0 0 48%" : "0 0 0%",
            transition: "flex .25s ease",
            overflow: "hidden",
            border: isOpen ? `1px solid ${t.line}` : "none",
            borderRadius: "10px",
            background: t.surface,
            minHeight: 0,
            opacity: isOpen ? 1 : 0,
          }}>
            {selectedDevis && (
              <DevisDetail devis={selectedDevis} onClose={() => setSelectedId(null)} t={t} />
            )}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <style>{`
        .devis-scroll::-webkit-scrollbar { display: none; }
        .devis-scroll { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
      <DashboardLayout>{content}</DashboardLayout>
    </>
  );
}