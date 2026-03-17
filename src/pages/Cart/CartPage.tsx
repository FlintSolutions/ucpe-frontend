import { useState, useRef, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";
import {
  ChevronLeft, Trash2, Minus, Plus, ArrowRight,
  Package, Check, Loader,
} from "lucide-react";

const c = {
  text: "#0f0f0f",
  muted: "#929292",
  surface: "#ffffff",
  bg: "#f7f7f7",
  bg2: "#eeeeee",
  line: "#e8e8e8",
  red: "#e53535",
  green: "#16a34a",
};

const BASE_WIDTH = 1440;
const MOBILE_BREAKPOINT = 768;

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

function CartItemRow({ item, onRemove, onUpdateQty }: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  item: any;
  onRemove: () => void;
  onUpdateQty: (qty: number) => void;
}) {
  return (
    <div style={{
      display: "flex", gap: "16px", padding: "16px 0", borderBottom: `1px solid ${c.line}`,
      alignItems: "flex-start"
    }}>
      <Link to={`/produit/${item.slug}`} style={{ textDecoration: "none", flexShrink: 0 }}>
        <div style={{
          width: "80px", height: "80px", borderRadius: "8px", overflow: "hidden",
          background: c.bg2, border: `1px solid ${c.line}`, display: "flex",
          alignItems: "center", justifyContent: "center"
        }}>
          {item.image ? (
            <img src={item.image} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <Package size={28} color={c.muted} />
          )}
        </div>
      </Link>

      <div style={{ flex: 1, minWidth: 0 }}>
        <Link to={`/produit/${item.slug}`} style={{ textDecoration: "none" }}>
          <div style={{
            fontSize: "13px", fontWeight: 600, color: c.text,
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
          }}>
            {item.title}
          </div>
        </Link>
        <div style={{ fontSize: "14px", fontWeight: 700, color: c.text, marginTop: "8px" }}>
          {fmtPrice(item.price)}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
        <button onClick={() => onUpdateQty(Math.max(1, item.quantity - 1))}
          style={{
            width: "32px", height: "32px", borderRadius: "6px", border: `1px solid ${c.line}`,
            background: "transparent", color: c.muted, display: "flex", alignItems: "center",
            justifyContent: "center", cursor: "pointer", transition: "all .15s"
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = c.text; (e.currentTarget as HTMLElement).style.color = c.text; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = c.line; (e.currentTarget as HTMLElement).style.color = c.muted; }}>
          <Minus size={14} />
        </button>
        <div style={{ width: "40px", textAlign: "center", fontSize: "13px", fontWeight: 600, color: c.text }}>
          {item.quantity}
        </div>
        <button onClick={() => onUpdateQty(item.quantity + 1)}
          style={{
            width: "32px", height: "32px", borderRadius: "6px", border: `1px solid ${c.line}`,
            background: "transparent", color: c.muted, display: "flex", alignItems: "center",
            justifyContent: "center", cursor: "pointer", transition: "all .15s"
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = c.text; (e.currentTarget as HTMLElement).style.color = c.text; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = c.line; (e.currentTarget as HTMLElement).style.color = c.muted; }}>
          <Plus size={14} />
        </button>
      </div>

      <button onClick={onRemove}
        style={{
          width: "36px", height: "36px", borderRadius: "8px", border: "none",
          background: c.bg2, color: c.red, display: "flex", alignItems: "center",
          justifyContent: "center", cursor: "pointer", flexShrink: 0, transition: "background .15s"
        }}
        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = c.line}
        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = c.bg2}>
        <Trash2 size={14} />
      </button>
    </div>
  );
}

export default function CartPage() {
  const { items, removeItem, updateQuantity, clearCart, total } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { zoom, isMobile: zoomIsMobile, innerRef, scaledHeight } = useZoom();
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const pageTopRef = useRef<HTMLDivElement>(null);

  const handleSubmitDevis = async () => {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent("/cart")}`);
      return;
    }

    if (items.length === 0) return;

    setSubmitting(true);
    try {
      const devisItems = items.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
      }));

      await api.post('/api/devis', { items: devisItems });
      setSubmitted(true);
      clearCart();

      setTimeout(() => {
        navigate('/dashboard/devis');
      }, 2000);
    } catch (error) {
      console.error('Failed to submit devis:', error);
      alert('Erreur lors de la soumission de la demande de devis');
    } finally {
      setSubmitting(false);
    }
  };

  if (isMobile) {
    return (
      <div style={{ fontFamily: "inherit", background: c.bg, minHeight: "100dvh", paddingBottom: "100px" }}>
        <div style={{
          position: "sticky", top: 0, zIndex: 200, background: c.surface,
          borderBottom: `1px solid ${c.line}`, display: "flex", alignItems: "center",
          gap: "10px", padding: "12px 16px"
        }}>
          <button onClick={() => navigate(-1)}
            style={{
              width: "38px", height: "38px", borderRadius: "50%", border: "none",
              background: c.bg, display: "flex", alignItems: "center", justifyContent: "center",
              cursor: "pointer", flexShrink: 0
            }}>
            <ChevronLeft size={20} color={c.text} />
          </button>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "16px", fontWeight: 700, color: c.text }}>
              Mon Panier
            </div>
          </div>
        </div>

        {items.length === 0 ? (
          <div style={{ padding: "80px 24px", textAlign: "center" }}>
            <div style={{
              width: "64px", height: "64px", borderRadius: "50%", background: c.bg2,
              display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px"
            }}>
              <Package size={28} color={c.muted} />
            </div>
            <p style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: 700, color: c.text }}>
              Votre panier est vide
            </p>
            <p style={{ margin: "0 0 20px", fontSize: "13px", color: c.muted }}>
              Commencez à explorer nos produits
            </p>
            <button onClick={() => navigate('/products')}
              style={{
                padding: "12px 28px", borderRadius: "12px", border: "none", background: c.text,
                color: c.surface, fontSize: "14px", fontWeight: 700, cursor: "pointer",
                fontFamily: "inherit"
              }}>
              Continuer vos achats
            </button>
          </div>
        ) : submitted ? (
          <div style={{ padding: "80px 24px", textAlign: "center" }}>
            <div style={{
              width: "80px", height: "80px", borderRadius: "50%", background: c.green,
              display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px"
            }}>
              <Check size={40} color="#fff" strokeWidth={2} />
            </div>
            <p style={{ margin: "0 0 6px", fontSize: "18px", fontWeight: 700, color: c.text }}>
              Demande envoyée !
            </p>
            <p style={{ margin: "0 0 20px", fontSize: "13px", color: c.muted }}>
              Redirection en cours...
            </p>
          </div>
        ) : (
          <>
            <div style={{ padding: "16px" }}>
              {items.map(item => (
                <CartItemRow
                  key={item.productId}
                  item={item}
                  onRemove={() => removeItem(item.productId)}
                  onUpdateQty={(qty) => updateQuantity(item.productId, qty)}
                />
              ))}
            </div>

            <div style={{
              padding: "20px 16px", borderTop: `1px solid ${c.line}`,
              borderBottom: `1px solid ${c.line}`, marginTop: "16px"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <span style={{ fontSize: "13px", color: c.muted }}>Sous-total</span>
                <span style={{ fontSize: "13px", fontWeight: 600, color: c.text }}>{fmtPrice(total)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "15px", fontWeight: 700, color: c.text }}>Total</span>
                <span style={{ fontSize: "18px", fontWeight: 800, color: c.text }}>{fmtPrice(total)}</span>
              </div>
            </div>

            <div style={{ padding: "20px 16px" }}>
              <button
                disabled={submitting}
                onClick={handleSubmitDevis}
                style={{
                  width: "100%", height: "52px", borderRadius: "14px", border: "none",
                  background: c.text, color: c.surface, fontSize: "15px", fontWeight: 700,
                  cursor: submitting ? "not-allowed" : "pointer", fontFamily: "inherit",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
                  opacity: submitting ? 0.6 : 1, transition: "opacity .2s"
                }}>
                {submitting ? (
                  <><Loader size={16} style={{ animation: "spin 1s linear infinite" }} /> Envoi...</>
                ) : (
                  <>{user ? "Demander un devis" : "Se connecter pour continuer"}</>
                )}
              </button>
              <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div
      ref={pageTopRef}
      style={{
        height: scaledHeight,
        overflowY: "hidden",
        overflowX: "hidden",
        maxWidth: "100vw",
        fontFamily: "inherit",
      }}
    >
      <div
        ref={innerRef}
        style={{
          width: zoomIsMobile ? "100%" : `${BASE_WIDTH}px`,
          zoom: zoomIsMobile ? 1 : zoom,
          transformOrigin: "top left",
        }}
      >
        <div style={{ width: "72.91%", margin: "0 auto", padding: "28px 0" }}>
          <button onClick={() => navigate(-1)}
            style={{
              display: "inline-flex", alignItems: "center", gap: "6px", marginBottom: "24px",
              background: "none", border: "none", cursor: "pointer", fontSize: "13px",
              color: c.muted, fontFamily: "inherit", padding: 0
            }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = c.text}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = c.muted}>
            <ChevronLeft size={14} /> Retour
          </button>

          <h1 style={{ margin: "0 0 28px", fontSize: "32px", fontWeight: 800, color: c.text, letterSpacing: "-0.02em" }}>
            Mon Panier
          </h1>

          {items.length === 0 ? (
            <div style={{ padding: "100px 0", textAlign: "center" }}>
              <Package size={48} color={c.muted} style={{ margin: "0 auto 20px" }} />
              <p style={{ margin: "0 0 8px", fontSize: "18px", fontWeight: 700, color: c.text }}>
                Votre panier est vide
              </p>
              <p style={{ margin: "0 0 28px", fontSize: "14px", color: c.muted }}>
                Commencez à explorer nos produits
              </p>
              <button onClick={() => navigate('/products')}
                style={{
                  padding: "12px 32px", borderRadius: "12px", border: "none", background: c.text,
                  color: c.surface, fontSize: "14px", fontWeight: 700, cursor: "pointer",
                  fontFamily: "inherit"
                }}>
                Continuer vos achats
              </button>
            </div>
          ) : submitted ? (
            <div style={{ padding: "120px 0", textAlign: "center" }}>
              <div style={{
                width: "100px", height: "100px", borderRadius: "50%", background: c.green,
                display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px"
              }}>
                <Check size={52} color="#fff" strokeWidth={2} />
              </div>
              <p style={{ margin: "0 0 8px", fontSize: "22px", fontWeight: 800, color: c.text }}>
                Demande envoyée !
              </p>
              <p style={{ margin: "0 0 20px", fontSize: "14px", color: c.muted }}>
                Redirection vers vos demandes en cours...
              </p>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "48px", alignItems: "start" }}>
              <div style={{ background: c.surface, border: `1px solid ${c.line}`, borderRadius: "12px", padding: "28px", minWidth: 0 }}>
                {items.map(item => (
                  <CartItemRow
                    key={item.productId}
                    item={item}
                    onRemove={() => removeItem(item.productId)}
                    onUpdateQty={(qty) => updateQuantity(item.productId, qty)}
                  />
                ))}
              </div>

              <div style={{ position: "sticky", top: "100px", background: c.surface, border: `1px solid ${c.line}`, borderRadius: "12px", padding: "24px" }}>
                <div style={{ marginBottom: "24px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                    <span style={{ fontSize: "12px", color: c.muted }}>Sous-total</span>
                    <span style={{ fontSize: "13px", fontWeight: 600, color: c.text }}>{fmtPrice(total)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "12px", borderTop: `1px solid ${c.line}` }}>
                    <span style={{ fontSize: "14px", fontWeight: 700, color: c.text }}>Total</span>
                    <span style={{ fontSize: "20px", fontWeight: 800, color: c.text }}>{fmtPrice(total)}</span>
                  </div>
                </div>

                <button
                  disabled={submitting}
                  onClick={handleSubmitDevis}
                  style={{
                    width: "100%", height: "48px", borderRadius: "12px", border: "none",
                    background: c.text, color: c.surface, fontSize: "14px", fontWeight: 700,
                    cursor: submitting ? "not-allowed" : "pointer", fontFamily: "inherit",
                    display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
                    opacity: submitting ? 0.7 : 1, transition: "opacity .2s"
                  }}>
                  {submitting ? (
                    <><Loader size={14} style={{ animation: "spin 1s linear infinite" }} /> Envoi...</>
                  ) : (
                    <>{user ? "Demander un devis" : "Se connecter"} <ArrowRight size={14} /></>
                  )}
                </button>
                <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>

                <p style={{ margin: "16px 0 0", fontSize: "11px", color: c.muted, textAlign: "center" }}>
                  {user ? "Vous serez redirigé après validation" : "Vous serez redirigé vers la connexion"}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}