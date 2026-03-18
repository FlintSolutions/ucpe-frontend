import { useState, useEffect } from "react";
import { ShoppingCart } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

// ─── Toast component ──────────────────────────────────────────────────────────
export function CartToast({ message, onDone }: { message: string; onDone: () => void }) {
  const { t } = useTheme();

  useEffect(() => {
    const id = setTimeout(onDone, 3000);
    return () => clearTimeout(id);
  }, [onDone]);

  return (
    <>
      <style>{`@keyframes cartToastIn { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }`}</style>
      <div style={{
        position: "fixed", bottom: "28px", right: "28px", zIndex: 9999,
        display: "flex", alignItems: "center", gap: "9px",
        padding: "11px 18px", borderRadius: "10px",
        background: t.text,
        border: `1px solid ${t.line}`,
        color: t.surface,
        fontSize: "13px", fontWeight: 600,
        boxShadow: "0 12px 32px rgba(0,0,0,0.2)",
        animation: "cartToastIn 0.2s ease",
        pointerEvents: "none",
      }}>
        <ShoppingCart size={14} />
        {message}
      </div>
    </>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
// eslint-disable-next-line react-refresh/only-export-components
export function useCartToast() {
  const [toast, setToast] = useState<string | null>(null);

  function showCartToast(productTitle?: string) {
    setToast(productTitle ? `"${productTitle}" ajouté au devis` : "Produit ajouté au devis");
  }

  function clearToast() {
    setToast(null);
  }

  return { toast, showCartToast, clearToast };
}