/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState, useCallback, useRef } from "react";
import { useTheme } from "../../../context/ThemeContext";
import { api } from "../../../services/api";
import {
  Mail, MailOpen, Trash2, X, Check, Clock,
  AlertCircle, Loader2, Send, MessageSquare, ChevronLeft,
} from "lucide-react";

interface ContactMessage {
  id:        number;
  name:      string;
  email:     string;
  sujet:     string;
  message:   string;
  read:      boolean | number;
  replied:   boolean;
  createdAt: string;
}

interface ContactReply {
  id:         number;
  contact_id: number;
  subject:    string;
  body:       string;
  sentAt:     string;
}

// ─── Hook: detect mobile ──────────────────────────────────────────────────────
function useIsMobile(breakpoint = 768) {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < breakpoint : false
  );
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < breakpoint);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, [breakpoint]);
  return isMobile;
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ message, type, onDone }: {
  message: string; type: "success" | "error"; onDone: () => void;
}) {
  useEffect(() => {
    const id = setTimeout(onDone, 3000);
    return () => clearTimeout(id);
  }, [onDone]);
  const ok = type === "success";
  return (
    <>
      <style>{`@keyframes toastSlide{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}`}</style>
      <div style={{
        position: "fixed", bottom: "24px", left: "50%",
        transform: "translateX(-50%)",
        zIndex: 9999,
        display: "flex", alignItems: "center", gap: "8px",
        padding: "12px 20px", borderRadius: "4px",
        background: ok ? "#052e16" : "#450a0a",
        border: `1px solid ${ok ? "#166534" : "#7f1d1d"}`,
        color: ok ? "#4ade80" : "#f87171",
        fontSize: "12px", fontWeight: 700, letterSpacing: "0.04em",
        boxShadow: "0 8px 32px rgba(0,0,0,0.35)",
        animation: "toastSlide 0.25s ease",
        whiteSpace: "nowrap",
      }}>
        {ok ? <Check size={13} /> : <AlertCircle size={13} />}
        {message}
      </div>
    </>
  );
}

// ─── Reply History ─────────────────────────────────────────────────────────────
function ReplyHistory({ replies, t }: {
  replies: ContactReply[];
  t: ReturnType<typeof useTheme>["t"];
}) {
  if (replies.length === 0) return null;

  return (
    <div style={{ borderTop: `1px solid ${t.line}` }}>
      <div style={{ padding: "10px 16px", borderBottom: `1px solid ${t.line}` }}>
        <span style={{
          fontSize: "9px", fontWeight: 800, letterSpacing: "0.14em",
          textTransform: "uppercase", color: t.muted,
        }}>
          {replies.length} réponse{replies.length > 1 ? "s" : ""} envoyée{replies.length > 1 ? "s" : ""}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        {replies.map((r, i) => {
          const date = new Date(r.sentAt).toLocaleDateString("fr-FR", {
            day: "numeric", month: "long", year: "numeric",
            hour: "2-digit", minute: "2-digit",
          });
          return (
            <div key={r.id} style={{
              padding: "12px 16px",
              borderBottom: i < replies.length - 1 ? `1px solid ${t.line}` : "none",
              background: `${t.text}03`,
            }}>
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                marginBottom: "6px",
              }}>
                <span style={{
                  fontSize: "11px", fontWeight: 700, color: t.text,
                  whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                  maxWidth: "60%",
                }}>
                  {r.subject}
                </span>
                <span style={{
                  fontSize: "9px", color: t.muted, fontWeight: 600,
                  display: "flex", alignItems: "center", gap: "4px", flexShrink: 0,
                }}>
                  <Clock size={8} /> {date}
                </span>
              </div>
              <p style={{
                margin: 0, fontSize: "11px", color: t.muted, lineHeight: 1.6,
                whiteSpace: "pre-wrap",
                display: "-webkit-box",
                WebkitLineClamp: 3,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}>
                {r.body}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Reply Form ───────────────────────────────────────────────────────────────
function ReplyForm({ msg, t, onSent }: {
  msg: ContactMessage;
  t: ReturnType<typeof useTheme>["t"];
  onSent: (replies: ContactReply[]) => void;
}) {
  const [subject, setSubject] = useState(`Re: ${msg.sujet}`);
  const [body,    setBody]    = useState("");
  const [sending, setSending] = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  async function handleSend() {
    if (!subject.trim() || !body.trim()) { setError("Sujet et message requis."); return; }
    setSending(true); setError(null);
    try {
      const res = await api.post<{ success: boolean; data: { replyId: number; replies: ContactReply[] } }>(
        `/api/contact/${msg.id}/reply`, { subject, body }
      );
      setBody("");
      setSubject(`Re: ${msg.sujet}`);
      onSent(res.data.replies);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur lors de l'envoi");
    } finally {
      setSending(false);
    }
  }

  return (
    <div style={{ borderTop: `1px solid ${t.line}` }}>
      <div style={{ padding: "10px 16px", borderBottom: `1px solid ${t.line}` }}>
        <span style={{
          fontSize: "9px", fontWeight: 800, letterSpacing: "0.14em",
          textTransform: "uppercase", color: t.muted,
        }}>
          Répondre à {msg.email}
        </span>
      </div>

      <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: "14px" }}>
        <div>
          <label style={{
            display: "block", fontSize: "9px", fontWeight: 800,
            letterSpacing: "0.14em", textTransform: "uppercase",
            color: t.muted, marginBottom: "5px",
          }}>Sujet</label>
          <input
            type="text"
            value={subject}
            onChange={e => setSubject(e.target.value)}
            style={{
              width: "100%", boxSizing: "border-box",
              background: "transparent", border: "none",
              borderBottom: `1px solid ${t.line}`,
              color: t.text, fontSize: "13px",
              fontFamily: "inherit", outline: "none",
              padding: "4px 0 8px",
            }}
          />
        </div>

        <div>
          <label style={{
            display: "block", fontSize: "9px", fontWeight: 800,
            letterSpacing: "0.14em", textTransform: "uppercase",
            color: t.muted, marginBottom: "5px",
          }}>Message</label>
          <textarea
            value={body}
            onChange={e => setBody(e.target.value)}
            placeholder="Votre réponse…"
            rows={5}
            style={{
              width: "100%", boxSizing: "border-box",
              background: "transparent", border: "none",
              borderBottom: `1px solid ${t.line}`,
              color: t.text, fontSize: "13px",
              fontFamily: "inherit", outline: "none",
              padding: "4px 0 8px",
              resize: "vertical", lineHeight: 1.65,
            }}
          />
        </div>

        {error && (
          <p style={{ margin: 0, fontSize: "11px", color: "#ef4444", fontWeight: 700 }}>{error}</p>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button
            onClick={handleSend}
            disabled={sending}
            style={{
              height: "36px", padding: "0 20px", borderRadius: "4px",
              border: "none", background: t.text, color: t.surface,
              fontSize: "11px", fontWeight: 800,
              letterSpacing: "0.06em", textTransform: "uppercase",
              cursor: sending ? "not-allowed" : "pointer",
              opacity: sending ? 0.6 : 1,
              fontFamily: "inherit",
              display: "flex", alignItems: "center", gap: "7px",
              transition: "opacity 0.15s",
            }}
          >
            {sending
              ? <><Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} /> Envoi…</>
              : <><Send size={12} /> Envoyer</>
            }
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Mobile detail screen (full-screen push, not overlay) ────────────────────
function MobileDetailScreen({ msg, t, onBack, onDelete, deleting, onReplySent }: {
  msg: ContactMessage;
  t: ReturnType<typeof useTheme>["t"];
  onBack: () => void;
  onDelete: (id: number) => void;
  deleting: boolean;
  onReplySent: (replies: ContactReply[]) => void;
}) {
  const [askDelete,     setAskDelete]     = useState(false);
  const [replies,       setReplies]       = useState<ContactReply[]>([]);
  const [loadingReplies, setLoadingReplies] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLoadingReplies(true);
    api.get<{ success: boolean; data: ContactReply[] }>(`/api/contact/${msg.id}/replies`)
      .then(res => setReplies(res.data ?? []))
      .catch(() => setReplies([]))
      .finally(() => setLoadingReplies(false));
  }, [msg.id]);

  const handleReplySent = useCallback((newReplies: ContactReply[]) => {
    setReplies(newReplies);
    onReplySent(newReplies);
    // Scroll to bottom after reply
    setTimeout(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    }, 100);
  }, [onReplySent]);

  const date = new Date(msg.createdAt).toLocaleDateString("fr-FR", {
    day: "numeric", month: "long", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });

  return (
    <>
      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to   { transform: translateX(0);    opacity: 1; }
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
      <div style={{
        position: "fixed", inset: 0, zIndex: 200,
        background: t.surface,
        display: "flex", flexDirection: "column",
        animation: "slideInRight 0.22s cubic-bezier(0.25,0.46,0.45,0.94)",
        overflowY: "hidden",
      }}>
        {/* Top nav bar */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "0 8px 0 4px",
          height: "52px", flexShrink: 0,
          borderBottom: `1px solid ${t.line}`,
          background: t.surface,
        }}>
          <button
            onClick={onBack}
            style={{
              display: "flex", alignItems: "center", gap: "2px",
              padding: "8px 10px", borderRadius: "4px",
              border: "none", background: "transparent",
              color: t.text, cursor: "pointer",
              fontSize: "13px", fontWeight: 600, fontFamily: "inherit",
              minWidth: "44px", minHeight: "44px",
              WebkitTapHighlightColor: "transparent",
            }}
          >
            <ChevronLeft size={18} />
            Retour
          </button>

          {/* Delete button */}
          {!askDelete ? (
            <button
              onClick={() => setAskDelete(true)}
              style={{
                width: "40px", height: "40px", borderRadius: "4px",
                border: `1px solid ${t.line}`, background: "transparent",
                color: t.muted, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                WebkitTapHighlightColor: "transparent",
              }}
            >
              <Trash2 size={14} />
            </button>
          ) : (
            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              <span style={{ fontSize: "12px", color: t.muted, fontWeight: 600 }}>
                Supprimer&nbsp;?
              </span>
              <button
                onClick={() => setAskDelete(false)}
                style={{
                  width: "36px", height: "36px", borderRadius: "4px",
                  border: `1px solid ${t.line}`, background: "transparent",
                  color: t.muted, cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}
              ><X size={13} /></button>
              <button
                onClick={() => { setAskDelete(false); onDelete(msg.id); }}
                disabled={deleting}
                style={{
                  width: "36px", height: "36px", borderRadius: "4px",
                  border: "none", background: "#dc2626",
                  color: "#fff", cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  opacity: deleting ? 0.6 : 1,
                }}
              >
                {deleting
                  ? <Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} />
                  : <Check size={13} />
                }
              </button>
            </div>
          )}
        </div>

        {/* Scrollable body */}
        <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", WebkitOverflowScrolling: "touch" as any }}>
          {/* Message header */}
          <div style={{ padding: "20px 16px 16px", borderBottom: `1px solid ${t.line}` }}>
            <h2 style={{
              margin: "0 0 10px", fontSize: "18px", fontWeight: 800,
              color: t.text, letterSpacing: "-0.03em", lineHeight: 1.2,
            }}>
              {msg.sujet}
            </h2>

            {/* Sender chip */}
            <div style={{
              display: "inline-flex", alignItems: "center", gap: "8px",
              padding: "8px 12px", borderRadius: "4px",
              background: `${t.text}08`, border: `1px solid ${t.line}`,
              marginBottom: "12px",
            }}>
              <div style={{
                width: "28px", height: "28px", borderRadius: "4px",
                background: t.text, color: t.surface,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "10px", fontWeight: 800, flexShrink: 0,
              }}>
                {msg.name.charAt(0).toUpperCase()}
              </div>
              <div style={{ minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: "13px", fontWeight: 800, color: t.text, lineHeight: 1.1 }}>
                  {msg.name}
                </p>
                <p style={{ margin: 0, fontSize: "11px", color: t.muted, lineHeight: 1.1 }}>
                  {msg.email}
                </p>
              </div>
            </div>

            <div style={{
              display: "flex", alignItems: "center", gap: "5px",
              fontSize: "11px", color: t.muted,
            }}>
              <Clock size={10} />
              {date}
            </div>
          </div>

          {/* Message body */}
          <div style={{ padding: "20px 16px", borderBottom: `1px solid ${t.line}` }}>
            <p style={{
              margin: 0, fontSize: "14px", color: t.text,
              lineHeight: 1.75, whiteSpace: "pre-wrap",
            }}>
              {msg.message}
            </p>
          </div>

          {/* Reply history */}
          {!loadingReplies && <ReplyHistory replies={replies} t={t} />}

          {/* Reply form */}
          <ReplyForm msg={msg} t={t} onSent={handleReplySent} />

          {/* Bottom padding for safe area */}
          <div style={{ height: "env(safe-area-inset-bottom, 16px)" }} />
        </div>
      </div>
    </>
  );
}

// ─── Desktop detail panel ─────────────────────────────────────────────────────
function DesktopPanel({ msg, t, onClose, onDelete, deleting, onReplySent }: {
  msg: ContactMessage;
  t: ReturnType<typeof useTheme>["t"];
  onClose: () => void;
  onDelete: (id: number) => void;
  deleting: boolean;
  onReplySent: (replies: ContactReply[]) => void;
}) {
  const [askDelete,      setAskDelete]      = useState(false);
  const [replies,        setReplies]        = useState<ContactReply[]>([]);
  const [loadingReplies, setLoadingReplies] = useState(true);

  useEffect(() => {
    setLoadingReplies(true);
    api.get<{ success: boolean; data: ContactReply[] }>(`/api/contact/${msg.id}/replies`)
      .then(res => setReplies(res.data ?? []))
      .catch(() => setReplies([]))
      .finally(() => setLoadingReplies(false));
  }, [msg.id]);

  const handleReplySent = useCallback((newReplies: ContactReply[]) => {
    setReplies(newReplies);
    onReplySent(newReplies);
  }, [onReplySent]);

  const date = new Date(msg.createdAt).toLocaleDateString("fr-FR", {
    day: "numeric", month: "long", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });

  return (
    <div style={{
      background: t.surface,
      border: `1px solid ${t.line}`,
      borderRadius: "4px",
      overflow: "hidden",
      display: "flex",
      flexDirection: "column",
    }}>
      {/* Panel header */}
      <div style={{
        display: "flex", alignItems: "flex-start", justifyContent: "space-between",
        padding: "12px 16px", borderBottom: `1px solid ${t.line}`, gap: "12px",
      }}>
        <div style={{ minWidth: 0 }}>
          <p style={{
            margin: "0 0 3px", fontSize: "13px", fontWeight: 800,
            color: t.text, letterSpacing: "-0.02em", lineHeight: 1.2,
          }}>
            {msg.sujet}
          </p>
          <div style={{
            fontSize: "11px", color: t.muted,
            display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap",
          }}>
            <span style={{ fontWeight: 700, color: t.text }}>{msg.name}</span>
            <span>{msg.email}</span>
            <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <Clock size={9} /> {date}
            </span>
          </div>
        </div>

        <div style={{ display: "flex", gap: "5px", flexShrink: 0 }}>
          {!askDelete ? (
            <button
              onClick={() => setAskDelete(true)}
              style={{
                width: "28px", height: "28px", borderRadius: "4px",
                border: `1px solid ${t.line}`, background: "transparent",
                color: t.muted, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.12s",
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "#fecaca"; e.currentTarget.style.color = "#dc2626"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = t.line; e.currentTarget.style.color = t.muted; }}
            >
              <Trash2 size={11} />
            </button>
          ) : (
            <div style={{ display: "flex", gap: "4px" }}>
              <button
                onClick={() => setAskDelete(false)}
                style={{
                  width: "28px", height: "28px", borderRadius: "4px",
                  border: `1px solid ${t.line}`, background: "transparent",
                  color: t.muted, cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}
              ><X size={11} /></button>
              <button
                onClick={() => { setAskDelete(false); onDelete(msg.id); }}
                disabled={deleting}
                style={{
                  width: "28px", height: "28px", borderRadius: "4px",
                  border: "none", background: "#dc2626",
                  color: "#fff", cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  opacity: deleting ? 0.6 : 1,
                }}
              >
                {deleting
                  ? <Loader2 size={11} style={{ animation: "spin 1s linear infinite" }} />
                  : <Check size={11} />
                }
              </button>
            </div>
          )}
          <button
            onClick={onClose}
            style={{
              width: "28px", height: "28px", borderRadius: "4px",
              border: `1px solid ${t.line}`, background: "transparent",
              color: t.muted, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}
          ><X size={12} /></button>
        </div>
      </div>

      {/* Message body */}
      <div style={{ padding: "16px", overflowY: "auto", maxHeight: "220px" }}>
        <p style={{ margin: 0, fontSize: "13px", color: t.text, lineHeight: 1.75, whiteSpace: "pre-wrap" }}>
          {msg.message}
        </p>
      </div>

      {!loadingReplies && <ReplyHistory replies={replies} t={t} />}
      <ReplyForm msg={msg} t={t} onSent={handleReplySent} />

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ─── Row ──────────────────────────────────────────────────────────────────────
function MessageRow({ msg, t, active, onClick, isMobile }: {
  msg: ContactMessage;
  t: ReturnType<typeof useTheme>["t"];
  active: boolean;
  onClick: () => void;
  isMobile?: boolean;
}) {
  const isRead  = Boolean(msg.read);
  const replied = Boolean(msg.replied);
  const date    = new Date(msg.createdAt);
  const today   = new Date();
  const sameDay = date.toDateString() === today.toDateString();
  const dateLabel = sameDay
    ? date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

  return (
    <div
      onClick={onClick}
      style={{
        display: "flex", alignItems: "flex-start", gap: "10px",
        padding: isMobile ? "14px 16px" : "11px 14px",
        cursor: "pointer",
        background: active ? `${t.text}08` : "transparent",
        borderBottom: `1px solid ${t.line}`,
        transition: "background 0.1s",
        WebkitTapHighlightColor: "transparent",
        minHeight: isMobile ? "68px" : undefined,
      }}
      onMouseEnter={e => { if (!active && !isMobile) e.currentTarget.style.background = `${t.text}04`; }}
      onMouseLeave={e => { if (!active && !isMobile) e.currentTarget.style.background = "transparent"; }}
    >
      {/* Unread dot */}
      <div style={{
        width: "7px", height: "7px", borderRadius: "4px",
        background: isRead ? "transparent" : t.text,
        flexShrink: 0, marginTop: isMobile ? "7px" : "6px",
        transition: "background 0.2s",
      }} />

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          display: "flex", alignItems: "baseline",
          justifyContent: "space-between", gap: "8px", marginBottom: "3px",
        }}>
          <span style={{
            fontSize: isMobile ? "14px" : "12px",
            fontWeight: isRead ? 500 : 800,
            color: t.text,
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          }}>
            {msg.name}
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
            {replied && (
              <span style={{
                display: "inline-flex", alignItems: "center", gap: "3px",
                padding: "0 6px", height: "18px", borderRadius: "4px",
                background: `${t.text}10`, border: `1px solid ${t.line}`,
                fontSize: "8px", fontWeight: 800,
                letterSpacing: "0.08em", textTransform: "uppercase",
                color: t.muted,
              }}>
                <MessageSquare size={7} strokeWidth={2.5} />
                Répondu
              </span>
            )}
            <span style={{
              fontSize: "10px", color: t.muted, fontWeight: 700, letterSpacing: "0.04em",
            }}>
              {dateLabel}
            </span>
          </div>
        </div>
        <div style={{
          fontSize: isMobile ? "12px" : "11px",
          fontWeight: isRead ? 400 : 700,
          color: isRead ? t.muted : t.text,
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          marginBottom: "2px",
        }}>
          {msg.sujet}
        </div>
        <div style={{
          fontSize: isMobile ? "11px" : "10px",
          color: t.muted,
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
        }}>
          {msg.message}
        </div>
      </div>

      {/* Mobile chevron hint */}
      {isMobile && (
        <div style={{
          color: t.muted, flexShrink: 0, marginTop: "2px", opacity: 0.4,
        }}>
          <ChevronLeft size={14} style={{ transform: "rotate(180deg)" }} />
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function ContactAdminPage() {
  const { t } = useTheme();
  const isMobile = useIsMobile();

  const [messages,   setMessages]   = useState<ContactMessage[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [active,     setActive]     = useState<ContactMessage | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [toast,      setToast]      = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Lock body scroll when detail screen is open on mobile
  useEffect(() => {
    if (isMobile && active) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [isMobile, active]);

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

  const handleReplySent = useCallback(() => {
    if (!active) return;
    setMessages(prev =>
      prev.map(m => m.id === active.id ? { ...m, replied: true } : m)
    );
    setActive(prev => prev ? { ...prev, replied: true } : prev);
    setToast({ message: "Réponse envoyée", type: "success" });
  }, [active]);

  const unread = messages.filter(m => !m.read).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <style>{`
        @keyframes spin   { to{transform:rotate(360deg)} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
        @keyframes pulse  { 0%,100%{opacity:.3} 50%{opacity:.65} }
      `}</style>

      {/* ── Page header ── */}
      <div style={{
        display: "flex", alignItems: "flex-end", justifyContent: "space-between",
        paddingBottom: "20px", borderBottom: `1px solid ${t.line}`,
      }}>
        <div>
          <p style={{
            margin: "0 0 2px", fontSize: "10px", fontWeight: 800,
            letterSpacing: "0.14em", textTransform: "uppercase", color: t.muted,
          }}>
            Gestion
          </p>
          <h1 style={{
            margin: 0, fontSize: "26px", fontWeight: 800,
            color: t.text, letterSpacing: "-0.04em", lineHeight: 1,
          }}>
            Contact
          </h1>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
          <Mail size={13} color={t.muted} />
          <span style={{ fontSize: "12px", color: t.muted, fontWeight: 600 }}>
            {loading
              ? "…"
              : `${messages.length} message${messages.length !== 1 ? "s" : ""}${unread > 0 ? ` · ${unread} non lu${unread > 1 ? "s" : ""}` : ""}`
            }
          </span>
        </div>
      </div>

      {/* ── Body ── */}
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} style={{
              height: isMobile ? "72px" : "60px",
              borderRadius: "4px",
              background: `${t.text}06`, border: `1px solid ${t.line}`,
              animation: "pulse 1.4s ease-in-out infinite",
              animationDelay: `${i * 0.08}s`,
            }} />
          ))}
        </div>
      ) : messages.length === 0 ? (
        <div style={{
          border: `1px dashed ${t.line}`, borderRadius: "4px",
          padding: "60px 20px", textAlign: "center",
        }}>
          <MailOpen size={28} color={t.muted} style={{ margin: "0 auto 10px", display: "block", opacity: 0.2 }} />
          <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: t.text }}>Aucun message</p>
          <p style={{ margin: "4px 0 0", fontSize: "12px", color: t.muted }}>
            Les messages reçus apparaîtront ici
          </p>
        </div>
      ) : isMobile ? (
        /* ── Mobile: list + full-screen push navigation ── */
        <>
          <div style={{
            background: t.surface, border: `1px solid ${t.line}`,
            borderRadius: "4px", overflow: "hidden",
            animation: "fadeUp 0.2s ease",
          }}>
            {/* List header */}
            <div style={{
              padding: "10px 16px", borderBottom: `1px solid ${t.line}`,
              display: "flex", alignItems: "center", gap: "10px",
            }}>
              <span style={{
                fontSize: "9px", fontWeight: 800, letterSpacing: "0.14em",
                textTransform: "uppercase", color: t.muted,
              }}>
                Messages
              </span>
              {unread > 0 && (
                <span style={{
                  padding: "2px 8px", borderRadius: "4px",
                  background: t.text, color: t.surface,
                  fontSize: "9px", fontWeight: 800, letterSpacing: "0.06em",
                }}>
                  {unread} non lu{unread > 1 ? "s" : ""}
                </span>
              )}
            </div>

            {messages.map(msg => (
              <MessageRow
                key={msg.id} msg={msg} t={t}
                active={active?.id === msg.id}
                onClick={() => openMessage(msg)}
                isMobile
              />
            ))}
          </div>

          {/* Full-screen detail (slide-in from right) */}
          {active && (
            <MobileDetailScreen
              msg={active} t={t}
              onBack={() => setActive(null)}
              onDelete={handleDelete}
              deleting={deletingId === active.id}
              onReplySent={handleReplySent}
            />
          )}
        </>
      ) : (
        /* ── Desktop: side-by-side ── */
        <div style={{
          display: "grid",
          gridTemplateColumns: active ? "300px 1fr" : "1fr",
          gap: "12px", alignItems: "start",
          animation: "fadeUp 0.2s ease",
        }}>
          <div style={{
            background: t.surface, border: `1px solid ${t.line}`,
            borderRadius: "4px", overflow: "hidden",
          }}>
            <div style={{
              padding: "8px 14px", borderBottom: `1px solid ${t.line}`,
              display: "flex", alignItems: "center", gap: "10px",
            }}>
              <span style={{
                fontSize: "9px", fontWeight: 800, letterSpacing: "0.14em",
                textTransform: "uppercase", color: t.muted,
              }}>
                Messages
              </span>
              {unread > 0 && (
                <span style={{
                  padding: "1px 7px", borderRadius: "4px",
                  background: t.text, color: t.surface,
                  fontSize: "9px", fontWeight: 800, letterSpacing: "0.06em",
                }}>
                  {unread} non lu{unread > 1 ? "s" : ""}
                </span>
              )}
            </div>

            {messages.map(msg => (
              <MessageRow
                key={msg.id} msg={msg} t={t}
                active={active?.id === msg.id}
                onClick={() => openMessage(msg)}
              />
            ))}
          </div>

          {active && (
            <div style={{ animation: "fadeUp 0.18s ease" }}>
              <DesktopPanel
                msg={active} t={t}
                onClose={() => setActive(null)}
                onDelete={handleDelete}
                deleting={deletingId === active.id}
                onReplySent={handleReplySent}
              />
            </div>
          )}
        </div>
      )}

      {toast && <Toast message={toast.message} type={toast.type} onDone={() => setToast(null)} />}
    </div>
  );
}