import { useEffect, useState } from "react";
import { useTheme } from "../../../context/ThemeContext";
import { api } from "../../../services/api";
import { Mail, MailOpen, Trash2, X, Check, Clock, AlertCircle, Loader2 } from "lucide-react";

interface ContactMessage {
  id:        number;
  name:      string;
  email:     string;
  sujet:     string;
  message:   string;
  read:      boolean | number;
  createdAt: string;
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ message, type, onDone }: {
  message: string; type: "success" | "error"; onDone: () => void;
}) {
  useEffect(() => { const id = setTimeout(onDone, 3000); return () => clearTimeout(id); }, [onDone]);
  const ok = type === "success";
  return (
    <>
      <style>{`@keyframes tIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}`}</style>
      <div style={{
        position: "fixed", bottom: "28px", right: "28px", zIndex: 9999,
        display: "flex", alignItems: "center", gap: "9px",
        padding: "11px 18px", borderRadius: "10px",
        background: ok ? "#052e16" : "#450a0a",
        border: `1px solid ${ok ? "#166534" : "#7f1d1d"}`,
        color: ok ? "#4ade80" : "#f87171",
        fontSize: "13px", fontWeight: 600,
        boxShadow: "0 12px 32px rgba(0,0,0,0.3)",
        animation: "tIn 0.2s ease", pointerEvents: "none",
      }}>
        {ok ? <Check size={14} /> : <AlertCircle size={14} />}
        {message}
      </div>
    </>
  );
}

// ─── Message detail panel ─────────────────────────────────────────────────────
function MessagePanel({ msg, t, onClose, onDelete, deleting }: {
  msg: ContactMessage;
  t: ReturnType<typeof useTheme>["t"];
  onClose: () => void;
  onDelete: (id: number) => void;
  deleting: boolean;
}) {
  const [askDelete, setAskDelete] = useState(false);
  const date = new Date(msg.createdAt).toLocaleDateString("fr-FR", {
    day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
  });

  return (
    <div style={{
      background: t.surface, border: `1px solid ${t.line}`,
      borderRadius: "14px", overflow: "hidden",
      display: "flex", flexDirection: "column",
    }}>
      {/* Header */}
      <div style={{
        display: "flex", alignItems: "flex-start", justifyContent: "space-between",
        padding: "18px 20px 14px", borderBottom: `1px solid ${t.line}`, gap: "12px",
      }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <span style={{ fontSize: "15px", fontWeight: 800, color: t.text, letterSpacing: "-0.02em" }}>
              {msg.sujet}
            </span>
          </div>
          <div style={{ fontSize: "12px", color: t.muted, display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <span style={{ fontWeight: 600, color: t.text }}>{msg.name}</span>
            <a href={`mailto:${msg.email}`} style={{ color: t.muted, textDecoration: "none" }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = t.text}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = t.muted}>
              {msg.email}
            </a>
            <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <Clock size={10} /> {date}
            </span>
          </div>
        </div>
        <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
          {/* Delete */}
          {!askDelete ? (
            <button
              onClick={() => setAskDelete(true)}
              style={{
                width: "30px", height: "30px", borderRadius: "8px",
                border: `1px solid ${t.line}`, background: "transparent",
                color: t.muted, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.12s",
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = "#fecaca"; (e.currentTarget as HTMLElement).style.color = "#dc2626"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = t.line; (e.currentTarget as HTMLElement).style.color = t.muted; }}
            >
              <Trash2 size={12} />
            </button>
          ) : (
            <div style={{ display: "flex", gap: "4px" }}>
              <button onClick={() => setAskDelete(false)} style={{ width: "30px", height: "30px", borderRadius: "8px", border: `1px solid ${t.line}`, background: t.surface, color: t.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <X size={12} />
              </button>
              <button
                onClick={() => { setAskDelete(false); onDelete(msg.id); }}
                disabled={deleting}
                style={{ width: "30px", height: "30px", borderRadius: "8px", border: "none", background: "#dc2626", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", opacity: deleting ? 0.6 : 1 }}
              >
                {deleting ? <Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} /> : <Check size={12} />}
              </button>
            </div>
          )}
          <button
            onClick={onClose}
            style={{ width: "30px", height: "30px", borderRadius: "8px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: "20px 22px", flex: 1, overflowY: "auto" }}>
        <p style={{
          margin: 0, fontSize: "14px", color: t.text,
          lineHeight: 1.75, whiteSpace: "pre-wrap",
        }}>
          {msg.message}
        </p>
      </div>

      {/* Reply shortcut */}
      <div style={{ padding: "14px 22px", borderTop: `1px solid ${t.line}`, background: t.bg }}>
        <a
          href={`mailto:${msg.email}?subject=Re: ${encodeURIComponent(msg.sujet)}`}
          style={{
            display: "inline-flex", alignItems: "center", gap: "7px",
            height: "36px", padding: "0 16px", borderRadius: "9px",
            background: t.text, color: t.surface,
            fontSize: "12px", fontWeight: 700, textDecoration: "none",
            transition: "opacity 0.15s",
          }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = "0.8"}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = "1"}
        >
          <Mail size={12} /> Répondre par email
        </a>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ─── Row ──────────────────────────────────────────────────────────────────────
function MessageRow({ msg, t, active, onClick }: {
  msg: ContactMessage; t: ReturnType<typeof useTheme>["t"];
  active: boolean; onClick: () => void;
}) {
  const isRead = Boolean(msg.read);
  const date   = new Date(msg.createdAt);
  const today  = new Date();
  const sameDay = date.toDateString() === today.toDateString();
  const dateLabel = sameDay
    ? date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

  return (
    <div
      onClick={onClick}
      style={{
        display: "flex", alignItems: "flex-start", gap: "12px",
        padding: "12px 16px", cursor: "pointer",
        background: active ? t.bg2 : "transparent",
        borderBottom: `1px solid ${t.line}`,
        transition: "background 0.1s",
        position: "relative",
      }}
      onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.background = t.bg; }}
      onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.background = "transparent"; }}
    >
      {/* Unread dot */}
      <div style={{
        width: "7px", height: "7px", borderRadius: "50%",
        background: isRead ? "transparent" : t.text,
        flexShrink: 0, marginTop: "5px",
        transition: "background 0.2s",
      }} />

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "8px", marginBottom: "2px" }}>
          <span style={{ fontSize: "13px", fontWeight: isRead ? 500 : 700, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {msg.name}
          </span>
          <span style={{ fontSize: "10px", color: t.muted, flexShrink: 0 }}>{dateLabel}</span>
        </div>
        <div style={{ fontSize: "12px", fontWeight: isRead ? 400 : 600, color: isRead ? t.muted : t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginBottom: "2px" }}>
          {msg.sujet}
        </div>
        <div style={{ fontSize: "11px", color: t.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {msg.message}
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function ContactAdminPage() {
  const { t } = useTheme();
  const [messages,   setMessages]   = useState<ContactMessage[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [active,     setActive]     = useState<ContactMessage | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [toast,      setToast]      = useState<{ message: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    api.get<{ success: boolean; data: ContactMessage[] }>("/api/contact")
      .then(res => setMessages(res.data ?? []))
      .finally(() => setLoading(false));
  }, []);

  async function openMessage(msg: ContactMessage) {
    setActive(msg);
    if (!msg.read) {
      await api.patch(`/api/contact/${msg.id}/read`, {}).catch(() => {});
      setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, read: true } : m));
    }
  }

  async function handleDelete(id: number) {
    setDeletingId(id);
    try {
      await api.delete(`/api/contact/${id}`);
      setMessages(prev => prev.filter(m => m.id !== id));
      if (active?.id === id) setActive(null);
      setToast({ message: "Message supprimé", type: "success" });
    } catch {
      setToast({ message: "Erreur lors de la suppression", type: "error" });
    } finally {
      setDeletingId(null);
    }
  }

  const unread = messages.filter(m => !m.read).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 700, color: t.text, letterSpacing: "-0.03em" }}>
            Contact
          </h1>
          <p style={{ margin: "3px 0 0", fontSize: "13px", color: t.muted }}>
            {loading ? "Chargement…" : `${messages.length} message${messages.length !== 1 ? "s" : ""}${unread > 0 ? ` · ${unread} non lu${unread > 1 ? "s" : ""}` : ""}`}
          </p>
        </div>
        {unread > 0 && (
          <div style={{
            display: "flex", alignItems: "center", gap: "6px",
            padding: "5px 12px", borderRadius: "8px",
            background: t.surface, border: `1px solid ${t.line}`,
          }}>
            <Mail size={13} color={t.muted} />
            <span style={{ fontSize: "12px", color: t.text, fontWeight: 700 }}>{unread}</span>
            <span style={{ fontSize: "12px", color: t.muted }}>non lu{unread > 1 ? "s" : ""}</span>
          </div>
        )}
      </div>

      {/* Body */}
      {loading ? (
        <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: "12px", padding: "80px 20px", textAlign: "center", fontSize: "13px", color: t.muted }}>
          Chargement…
        </div>
      ) : messages.length === 0 ? (
        <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: "12px", padding: "80px 20px", textAlign: "center" }}>
          <MailOpen size={32} color={t.muted} style={{ margin: "0 auto 12px", display: "block", opacity: 0.3 }} />
          <p style={{ margin: 0, fontSize: "14px", fontWeight: 500, color: t.text }}>Aucun message</p>
          <p style={{ margin: "4px 0 0", fontSize: "12px", color: t.muted }}>Les messages reçus apparaîtront ici</p>
        </div>
      ) : (
        <div style={{
          display: "grid",
          gridTemplateColumns: active ? "340px 1fr" : "1fr",
          gap: "16px", alignItems: "start",
        }}>
          {/* List */}
          <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: "14px", overflow: "hidden" }}>
            {messages.map(msg => (
              <MessageRow
                key={msg.id} msg={msg} t={t}
                active={active?.id === msg.id}
                onClick={() => openMessage(msg)}
              />
            ))}
          </div>

          {/* Detail panel */}
          {active && (
            <MessagePanel
              msg={active} t={t}
              onClose={() => setActive(null)}
              onDelete={handleDelete}
              deleting={deletingId === active.id}
            />
          )}
        </div>
      )}

      {toast && <Toast message={toast.message} type={toast.type} onDone={() => setToast(null)} />}
    </div>
  );
}
