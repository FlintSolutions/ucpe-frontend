import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { api } from "../../services/api";
import {
  ChevronRight, Package, Eye, Loader,
  AlertCircle, ChevronDown,
} from "lucide-react";
import DashboardLayout from "./DashboardLayout";

type ThemeTokens = ReturnType<typeof useTheme>["t"];

interface DevisItem {
  productId: number;
  title: string;
  price: number;
  quantity: number;
}

interface Devis {
  id: number;
  userId: number;
  items: DevisItem[];
  message: string | null;
  status: "pending" | "processing" | "sent" | "rejected";
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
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

function fmtDate(dateStr: string) {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat("fr-FR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getStatusBadge(status: string) {
  const styles = {
    pending: { bg: "#fef3c7", text: "#92400e", label: "En attente" },
    processing: { bg: "#dbeafe", text: "#1e40af", label: "En cours" },
    sent: { bg: "#dcfce7", text: "#166534", label: "Envoyé" },
    rejected: { bg: "#fee2e2", text: "#991b1b", label: "Rejeté" },
  };
  const style = styles[status as keyof typeof styles] || styles.pending;
  return { ...style };
}

function DevisCard({ 
  devis, 
  isExpanded,
  onToggle, 
  t 
}: { 
  devis: Devis;
  isExpanded: boolean;
  onToggle: () => void; 
  t: ThemeTokens 
}) {
  const statusInfo = getStatusBadge(devis.status);
  const total = devis.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div style={{
      background: t.surface,
      border: `1px solid ${t.line}`,
      borderRadius: "12px",
      overflow: "hidden",
      transition: "all .15s",
    }}>
      {/* Card Header - Always visible */}
      <div style={{
        padding: "20px",
        display: "grid",
        gridTemplateColumns: "1fr auto",
        gap: "16px",
        alignItems: "center",
        transition: "all .15s",
      }}
        onMouseEnter={e => {
          if (!isExpanded) {
            (e.currentTarget as HTMLElement).style.boxShadow = "0 4px 12px rgba(0,0,0,0.08)";
            (e.currentTarget as HTMLElement).style.backgroundColor = t.bg2;
          }
        }}
        onMouseLeave={e => {
          (e.currentTarget as HTMLElement).style.boxShadow = "none";
          (e.currentTarget as HTMLElement).style.backgroundColor = t.surface;
        }}>
        {/* Info */}
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
            <h3 style={{ margin: "0", fontSize: "16px", fontWeight: 700, color: t.text }}>
              Demande #{devis.id}
            </h3>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: "6px",
                backgroundColor: statusInfo.bg,
                color: statusInfo.text,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              {statusInfo.label}
            </span>
          </div>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: t.muted }}>
            {devis.items.length} article{devis.items.length > 1 ? "s" : ""} • {fmtDate(devis.createdAt)}
          </p>
          <p style={{ margin: "0", fontSize: "14px", fontWeight: 700, color: t.text }}>
            Total: <span style={{ color: t.text }}>{fmtPrice(total)}</span>
          </p>
        </div>

        {/* Action Button */}
        <button
          onClick={onToggle}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "10px 16px",
            borderRadius: "8px",
            border: `1px solid ${t.line}`,
            background: t.surface,
            color: t.text,
            fontSize: "13px",
            fontWeight: 600,
            cursor: "pointer",
            fontFamily: "inherit",
            transition: "all .15s",
            whiteSpace: "nowrap",
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.borderColor = t.text;
            (e.currentTarget as HTMLElement).style.background = t.bg2;
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.borderColor = t.line;
            (e.currentTarget as HTMLElement).style.background = t.surface;
          }}>
          {isExpanded ? (
            <>
              <ChevronDown size={14} style={{ transform: "rotate(180deg)" }} />
              Masquer détails
            </>
          ) : (
            <>
              <Eye size={14} />
              Voir détails
            </>
          )}
        </button>
      </div>

      {/* Expanded Details Section */}
      {isExpanded && (
        <div style={{
          padding: "20px",
          borderTop: `1px solid ${t.line}`,
          backgroundColor: t.bg,
        }}>
          {/* Items list */}
          <div style={{ marginBottom: "24px" }}>
            <h3 style={{ fontSize: "13px", fontWeight: 700, color: t.muted, marginBottom: "12px", textTransform: "uppercase", letterSpacing: "0.08em" }}>
              Articles
            </h3>
            {devis.items.map((item, idx) => (
              <div key={idx} style={{
                display: "grid",
                gridTemplateColumns: "1fr auto auto",
                gap: "12px",
                padding: "12px 0",
                borderBottom: `1px solid ${t.line}`,
                alignItems: "center",
              }}>
                <div>
                  <p style={{ margin: "0", fontSize: "13px", fontWeight: 600, color: t.text }}>
                    {item.title}
                  </p>
                  <p style={{ margin: "4px 0 0", fontSize: "12px", color: t.muted }}>
                    {item.quantity}x @ {fmtPrice(item.price)}
                  </p>
                </div>
                <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: t.text }}>
                  {fmtPrice(item.price * item.quantity)}
                </p>
              </div>
            ))}
          </div>

          {/* Total */}
          <div style={{
            padding: "16px 0",
            borderTop: `2px solid ${t.line}`,
            marginBottom: "24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}>
            <span style={{ fontSize: "14px", fontWeight: 700, color: t.text }}>Total</span>
            <span style={{ fontSize: "18px", fontWeight: 800, color: t.text }}>
              {fmtPrice(total)}
            </span>
          </div>

          {/* Admin note */}
          {devis.adminNote && (
            <div style={{
              padding: "12px 16px",
              backgroundColor: t.surface,
              borderRadius: "8px",
              marginBottom: "24px",
              borderLeft: `4px solid #f59e0b`,
            }}>
              <p style={{ margin: "0 0 6px", fontSize: "12px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                message
              </p>
              <p style={{ margin: "0", fontSize: "13px", color: t.text, lineHeight: 1.6 }}>
                {devis.adminNote}
              </p>
            </div>
          )}

          {/* Message */}
          {devis.message && (
            <div style={{
              padding: "12px 16px",
              backgroundColor: t.surface,
              borderRadius: "8px",
              borderLeft: `4px solid #16a34a`,
            }}>
              <p style={{ margin: "0 0 6px", fontSize: "12px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Votre message
              </p>
              <p style={{ margin: "0", fontSize: "13px", color: t.text, lineHeight: 1.6 }}>
                {devis.message}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function DevisMobileCard({ 
  devis, 
  isExpanded,
  onToggle, 
  t 
}: { 
  devis: Devis;
  isExpanded: boolean;
  onToggle: () => void; 
  t: ThemeTokens 
}) {
  const statusInfo = getStatusBadge(devis.status);
  const total = devis.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div style={{
      background: t.surface,
      border: `1px solid ${t.line}`,
      borderRadius: "12px",
      overflow: "hidden",
    }}>
      {/* Card Header - Always visible */}
      <div style={{
        padding: "16px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "12px" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
              <h3 style={{ margin: "0", fontSize: "14px", fontWeight: 700, color: t.text }}>
                Demande #{devis.id}
              </h3>
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  padding: "3px 8px",
                  borderRadius: "4px",
                  backgroundColor: statusInfo.bg,
                  color: statusInfo.text,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                {statusInfo.label}
              </span>
            </div>
            <p style={{ margin: "0", fontSize: "12px", color: t.muted }}>
              {devis.items.length} article{devis.items.length > 1 ? "s" : ""} • {fmtDate(devis.createdAt)}
            </p>
          </div>
          <p style={{ margin: "0", fontSize: "14px", fontWeight: 700, color: t.text, whiteSpace: "nowrap" }}>
            {fmtPrice(total)}
          </p>
        </div>

        <button
          onClick={onToggle}
          style={{
            width: "100%",
            padding: "10px 12px",
            borderRadius: "8px",
            border: `1px solid ${t.line}`,
            background: t.bg,
            color: t.text,
            fontSize: "13px",
            fontWeight: 600,
            cursor: "pointer",
            fontFamily: "inherit",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "6px",
          }}>
          {isExpanded ? (
            <>
              <ChevronDown size={14} style={{ transform: "rotate(180deg)" }} />
              Masquer détails
            </>
          ) : (
            <>
              <Eye size={14} />
              Voir détails
            </>
          )}
        </button>
      </div>

      {/* Expanded Details Section */}
      {isExpanded && (
        <div style={{
          padding: "16px",
          borderTop: `1px solid ${t.line}`,
          backgroundColor: t.bg,
        }}>
          {/* Items list */}
          <div style={{ marginBottom: "20px" }}>
            <h3 style={{ fontSize: "12px", fontWeight: 700, color: t.muted, marginBottom: "10px", textTransform: "uppercase", letterSpacing: "0.08em" }}>
              Articles
            </h3>
            {devis.items.map((item, idx) => (
              <div key={idx} style={{
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                padding: "10px 0",
                borderBottom: `1px solid ${t.line}`,
              }}>
                <div>
                  <p style={{ margin: "0", fontSize: "12px", fontWeight: 600, color: t.text }}>
                    {item.title}
                  </p>
                  <p style={{ margin: "4px 0 0", fontSize: "11px", color: t.muted }}>
                    {item.quantity}x @ {fmtPrice(item.price)}
                  </p>
                </div>
                <p style={{ margin: 0, fontSize: "12px", fontWeight: 600, color: t.text, textAlign: "right" }}>
                  {fmtPrice(item.price * item.quantity)}
                </p>
              </div>
            ))}
          </div>

          {/* Total */}
          <div style={{
            padding: "12px 0",
            borderTop: `2px solid ${t.line}`,
            marginBottom: "20px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}>
            <span style={{ fontSize: "13px", fontWeight: 700, color: t.text }}>Total</span>
            <span style={{ fontSize: "16px", fontWeight: 800, color: t.text }}>
              {fmtPrice(total)}
            </span>
          </div>

          {/* Admin note */}
          {devis.adminNote && (
            <div style={{
              padding: "10px 12px",
              backgroundColor: t.surface,
              borderRadius: "6px",
              marginBottom: "12px",
              borderLeft: `3px solid #f59e0b`,
            }}>
              <p style={{ margin: "0 0 4px", fontSize: "11px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Note
              </p>
              <p style={{ margin: "0", fontSize: "12px", color: t.text, lineHeight: 1.5 }}>
                {devis.adminNote}
              </p>
            </div>
          )}

          {/* Message */}
          {devis.message && (
            <div style={{
              padding: "10px 12px",
              backgroundColor: t.surface,
              borderRadius: "6px",
              borderLeft: `3px solid #16a34a`,
            }}>
              <p style={{ margin: "0 0 4px", fontSize: "11px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Message
              </p>
              <p style={{ margin: "0", fontSize: "12px", color: t.text, lineHeight: 1.5 }}>
                {devis.message}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function DevisPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { t } = useTheme();

  const [devisList, setDevisList] = useState<Devis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }

    const fetchDevis = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<{ success: boolean; data: Devis[] }>("/api/devis/me");
        setDevisList(res.data ?? []);
      } catch (err) {
        console.error("Failed to fetch devis:", err);
        setError("Impossible de charger vos demandes de devis");
      } finally {
        setLoading(false);
      }
    };

    fetchDevis();
  }, [user, navigate]);

  const content = (
    <div style={{ padding: "32px 24px 80px" }}>
      {/* Header */}
      <div style={{ marginBottom: "28px" }}>
        <h1 style={{ margin: "0 0 8px", fontSize: "22px", fontWeight: 700, color: t.text, letterSpacing: "-0.03em" }}>
          Mes demandes de devis
        </h1>
        <p style={{ margin: "0", fontSize: "13px", color: t.muted }}>
          Consultez et suivez l'état de vos demandes de devis
        </p>
      </div>

      <div style={{ maxWidth: "640px" }}>
        {loading ? (
        <div style={{ padding: "60px 0", textAlign: "center" }}>
          <Loader size={40} color={t.muted} style={{ margin: "0 auto 20px", animation: "spin 1s linear infinite" }} />
          <p style={{ fontSize: "14px", color: t.muted }}>Chargement de vos demandes...</p>
          <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
        </div>
      ) : error ? (
        <div style={{
          padding: "32px",
          background: t.surface,
          border: `1px solid #e53535`,
          borderRadius: "12px",
          display: "flex",
          alignItems: "center",
          gap: "16px",
        }}>
          <AlertCircle size={24} color="#e53535" style={{ flexShrink: 0 }} />
          <p style={{ margin: "0", fontSize: "14px", color: "#e53535" }}>{error}</p>
        </div>
      ) : devisList.length === 0 ? (
        <div style={{
          padding: "80px 0",
          textAlign: "center",
          background: t.surface,
          border: `1px solid ${t.line}`,
          borderRadius: "12px",
        }}>
          <Package size={48} color={t.muted} style={{ margin: "0 auto 20px" }} />
          <p style={{ margin: "0 0 8px", fontSize: "16px", fontWeight: 700, color: t.text }}>
            Aucune demande de devis
          </p>
          <p style={{ margin: "0 0 20px", fontSize: "13px", color: t.muted }}>
            Vous n'avez pas encore soumis de demande de devis
          </p>
          <button
            onClick={() => navigate("/products")}
            style={{
              padding: "10px 24px",
              borderRadius: "8px",
              border: "none",
              background: t.text,
              color: t.surface,
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: "inherit",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            Explorer les produits
            <ChevronRight size={14} />
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {devisList.map(devis => 
            isMobile ? (
              <DevisMobileCard
                key={devis.id}
                devis={devis}
                isExpanded={expandedId === devis.id}
                onToggle={() => setExpandedId(expandedId === devis.id ? null : devis.id)}
                t={t}
              />
            ) : (
              <DevisCard
                key={devis.id}
                devis={devis}
                isExpanded={expandedId === devis.id}
                onToggle={() => setExpandedId(expandedId === devis.id ? null : devis.id)}
                t={t}
              />
            )
          )}
        </div>
      )}
      </div>
    </div>
  );

  return (
    <DashboardLayout>
      {content}
    </DashboardLayout>
  );
}