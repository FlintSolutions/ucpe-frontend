/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useState } from "react";
import { useTheme } from "../../../context/ThemeContext";
import { api } from "../../../services/api";
import {
  Loader2, AlertCircle, RefreshCw, Plus, Mail,
  Check, Pencil, Trash2, X, ToggleLeft, ToggleRight,
  ChevronDown, ChevronUp,
} from "lucide-react";

interface NotifEmail {
  id: number;
  email: string;
  active: boolean;
  createdAt: string;
}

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

function fmtDate(s: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit", month: "short", year: "numeric",
  }).format(new Date(s));
}

function isValidEmail(e: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
}

export default function DevisNotifEmailsPage() {
  const { t } = useTheme();
  const isMobile = useIsMobile();

  const [list, setList] = useState<NotifEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add form
  const [formOpen, setFormOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formOk, setFormOk] = useState(false);

  // Inline edit
  const [editId, setEditId] = useState<number | null>(null);
  const [editEmail, setEditEmail] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Actions
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // ── Load ─────────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ success: boolean; data: NotifEmail[] }>(
        "/api/admin/devis-notif-emails"
      );
      setList(res.data ?? []);
    } catch {
      setError("Impossible de charger les destinataires.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Add ──────────────────────────────────────────────────────────────────
  const handleAdd = async () => {
    setFormError(null); setFormOk(false);
    if (!newEmail.trim()) { setFormError("Email requis."); return; }
    if (!isValidEmail(newEmail)) { setFormError("Adresse email invalide."); return; }
    setSaving(true);
    try {
      await api.post("/api/admin/devis-notif-emails", {
        email: newEmail.trim().toLowerCase(),
      });
      setFormOk(true);
      setNewEmail("");
      await load();
      if (isMobile) setFormOpen(false);
    } catch (e: any) {
      setFormError(e?.response?.data?.message ?? "Erreur lors de l'ajout.");
    } finally {
      setSaving(false);
    }
  };

  // ── Toggle active ─────────────────────────────────────────────────────────
  const handleToggle = async (n: NotifEmail) => {
    setTogglingId(n.id);
    try {
      await api.put(`/api/admin/devis-notif-emails/${n.id}`, { active: !n.active });
      setList(prev => prev.map(x => x.id === n.id ? { ...x, active: !n.active } : x));
    } catch {
      setError("Impossible de modifier le statut.");
    } finally {
      setTogglingId(null);
    }
  };

  // ── Edit ─────────────────────────────────────────────────────────────────
  const startEdit = (n: NotifEmail) => {
    setEditId(n.id);
    setEditEmail(n.email);
    setEditError(null);
  };

  const cancelEdit = () => { setEditId(null); setEditError(null); };

  const handleSaveEdit = async () => {
    if (!editId) return;
    setEditError(null);
    if (!isValidEmail(editEmail)) { setEditError("Email invalide."); return; }
    setEditSaving(true);
    try {
      const res = await api.put<{ success: boolean; data: NotifEmail }>(
        `/api/admin/devis-notif-emails/${editId}`,
        { email: editEmail.trim().toLowerCase() }
      );
      setList(prev => prev.map(x => x.id === editId ? res.data : x));
      setEditId(null);
    } catch (e: any) {
      setEditError(e?.response?.data?.message ?? "Erreur lors de la modification.");
    } finally {
      setEditSaving(false);
    }
  };

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      await api.delete(`/api/admin/devis-notif-emails/${id}`);
      setList(prev => prev.filter(x => x.id !== id));
      setConfirmDeleteId(null);
    } catch {
      setError("Impossible de supprimer.");
    } finally {
      setDeletingId(null);
    }
  };

  // ── Shared styles ─────────────────────────────────────────────────────────
  const inp: React.CSSProperties = {
    width: "100%", height: "38px", padding: "0 12px",
    border: `1px solid ${t.line}`, borderRadius: "4px",
    background: t.bg, color: t.text, fontSize: "13px",
    outline: "none", fontFamily: "inherit", boxSizing: "border-box",
  };

  const label10: React.CSSProperties = {
    fontSize: "10px", fontWeight: 700, color: t.muted,
    textTransform: "uppercase", letterSpacing: "0.07em",
    display: "block", marginBottom: "6px",
  };

  const btn = (
    bg: string, color: string,
    border = "none",
    extra: React.CSSProperties = {}
  ): React.CSSProperties => ({
    height: "28px", padding: "0 10px", borderRadius: "4px",
    border, background: bg, color, fontSize: "10px", fontWeight: 700,
    cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap",
    display: "inline-flex", alignItems: "center", gap: "5px",
    ...extra,
  });

  // ── Add form content (shared desktop / mobile) ────────────────────────────
  const AddFormContent = (
    <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "12px", background: t.surface }}>
      <div>
        <label style={label10}>Email</label>
        <input
          type="email" value={newEmail} placeholder="contact@exemple.com"
          onChange={e => setNewEmail(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleAdd()}
          style={inp}
          onFocus={e => (e.currentTarget.style.borderColor = t.text)}
          onBlur={e => (e.currentTarget.style.borderColor = t.line)}
        />
      </div>

      {formError && (
        <div style={{ display: "flex", alignItems: "center", gap: "7px", padding: "9px 11px", borderRadius: "4px", background: "rgba(220,38,38,0.06)", border: "1px solid #fecaca" }}>
          <AlertCircle size={12} color="#dc2626" style={{ flexShrink: 0 }} />
          <span style={{ fontSize: "11px", color: "#dc2626", fontWeight: 700 }}>{formError}</span>
        </div>
      )}
      {formOk && (
        <div style={{ display: "flex", alignItems: "center", gap: "7px", padding: "9px 11px", borderRadius: "4px", background: "rgba(22,163,74,0.07)", border: "1px solid rgba(22,163,74,0.25)" }}>
          <Check size={12} color="#16a34a" style={{ flexShrink: 0 }} />
          <span style={{ fontSize: "11px", color: "#16a34a", fontWeight: 700 }}>Destinataire ajouté.</span>
        </div>
      )}

      <button
        onClick={handleAdd} disabled={saving}
        style={{
          height: "40px", borderRadius: "4px", border: "none",
          background: t.text, color: t.surface, fontSize: "12px",
          fontWeight: 800, cursor: saving ? "not-allowed" : "pointer",
          fontFamily: "inherit", opacity: saving ? 0.7 : 1,
          display: "flex", alignItems: "center", justifyContent: "center", gap: "7px",
        }}
      >
        {saving
          ? <><Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} /> Ajout…</>
          : <><Plus size={13} /> Ajouter</>
        }
      </button>
    </div>
  );

  // ── Rows ──────────────────────────────────────────────────────────────────
  const Rows = list.map(n => {
    const isToggling   = togglingId === n.id;
    const isConfirming = confirmDeleteId === n.id;
    const isDeleting   = deletingId === n.id;
    const isEditing    = editId === n.id;

    if (isMobile) {
      return (
        <div key={n.id} style={{
          padding: "14px 16px", borderBottom: `1px solid ${t.line}`,
          background: isConfirming ? "rgba(220,38,38,0.03)" : t.surface,
          opacity: !isConfirming && !n.active ? 0.55 : 1,
          transition: "opacity .2s, background .2s",
        }}>
          {isConfirming ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <p style={{ margin: "0 0 2px", fontSize: "12px", fontWeight: 700, color: t.text }}>
                  Supprimer <span style={{ fontFamily: "monospace" }}>{n.email}</span> ?
                </p>
                <p style={{ margin: 0, fontSize: "11px", color: t.muted }}>Cette action est irréversible.</p>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button onClick={() => setConfirmDeleteId(null)}
                  style={{ flex: 1, height: "36px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "12px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                  Annuler
                </button>
                <button onClick={() => handleDelete(n.id)} disabled={isDeleting}
                  style={{ flex: 1, height: "36px", borderRadius: "4px", border: "1px solid rgba(220,38,38,0.4)", background: "rgba(220,38,38,0.06)", color: "#dc2626", fontSize: "12px", fontWeight: 700, cursor: isDeleting ? "not-allowed" : "pointer", fontFamily: "inherit", opacity: isDeleting ? 0.5 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                  {isDeleting ? <Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} /> : "Supprimer"}
                </button>
              </div>
            </div>
          ) : isEditing ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <input type="email" value={editEmail}
                onChange={e => setEditEmail(e.target.value)}
                style={{ ...inp, fontSize: "12px" }}
                onFocus={e => (e.currentTarget.style.borderColor = t.text)}
                onBlur={e => (e.currentTarget.style.borderColor = t.line)}
              />
              {editError && (
                <span style={{ fontSize: "11px", color: "#dc2626", fontWeight: 700 }}>{editError}</span>
              )}
              <div style={{ display: "flex", gap: "8px" }}>
                <button onClick={handleSaveEdit} disabled={editSaving}
                  style={{ flex: 1, height: "36px", borderRadius: "4px", border: "none", background: t.text, color: t.surface, fontSize: "12px", fontWeight: 700, cursor: editSaving ? "not-allowed" : "pointer", fontFamily: "inherit", opacity: editSaving ? 0.5 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                  {editSaving ? <Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} /> : <><Check size={12} /> Sauvegarder</>}
                </button>
                <button onClick={cancelEdit}
                  style={{ height: "36px", padding: "0 14px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "12px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                  <X size={12} />
                </button>
              </div>
            </div>
          ) : (
            <>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "10px", marginBottom: "10px" }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: t.text, fontFamily: "monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{n.email}</div>
                  <div style={{ fontSize: "11px", color: t.muted, marginTop: "2px" }}>
                    {fmtDate(n.createdAt)}
                  </div>
                </div>
                <span style={{ flexShrink: 0, display: "inline-flex", padding: "3px 8px", borderRadius: "4px", fontSize: "10px", fontWeight: 700, background: n.active ? "rgba(22,163,74,0.1)" : "rgba(107,114,128,0.12)", color: n.active ? "#16a34a" : "#6b7280" }}>
                  {n.active ? "Actif" : "Inactif"}
                </span>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button onClick={() => startEdit(n)}
                  style={{ flex: 1, height: "34px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "11px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: "5px" }}>
                  <Pencil size={11} /> Modifier
                </button>
                <button onClick={() => handleToggle(n)} disabled={isToggling}
                  style={{ flex: 1, height: "34px", borderRadius: "4px", border: `1px solid ${n.active ? "rgba(220,38,38,0.3)" : "rgba(22,163,74,0.3)"}`, background: n.active ? "rgba(220,38,38,0.05)" : "rgba(22,163,74,0.06)", color: n.active ? "#dc2626" : "#16a34a", fontSize: "11px", fontWeight: 700, cursor: isToggling ? "not-allowed" : "pointer", fontFamily: "inherit", opacity: isToggling ? 0.5 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "5px" }}>
                  {isToggling
                    ? <Loader2 size={11} style={{ animation: "spin 1s linear infinite" }} />
                    : n.active ? <><ToggleLeft size={12} /> Désactiver</> : <><ToggleRight size={12} /> Activer</>
                  }
                </button>
                <button onClick={() => setConfirmDeleteId(n.id)}
                  style={{ height: "34px", padding: "0 12px", borderRadius: "4px", border: `1px solid rgba(107,114,128,0.3)`, background: "transparent", color: t.muted, fontSize: "11px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                  <Trash2 size={11} />
                </button>
              </div>
            </>
          )}
        </div>
      );
    }

    // Desktop row
    return (
      <div key={n.id} className="ne-row"
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 60px 80px 130px",
          gap: "0", padding: "9px 14px", borderRadius: "4px",
          border: `1px solid ${isConfirming ? "rgba(220,38,38,0.25)" : t.line}`,
          background: isConfirming ? "rgba(220,38,38,0.03)" : t.surface,
          alignItems: "center",
          opacity: !isConfirming && !n.active ? 0.55 : 1,
          transition: "opacity .2s, background .2s, border-color .2s",
        }}
      >
        {isConfirming ? (
          <>
            <div style={{ gridColumn: "1 / 4", display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "12px", color: t.text, fontWeight: 700 }}>
                Supprimer <span style={{ fontFamily: "monospace" }}>{n.email}</span> ?
              </span>
              <span style={{ fontSize: "11px", color: t.muted }}>Cette action est irréversible.</span>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "6px" }}>
              <button onClick={() => setConfirmDeleteId(null)}
                style={btn("transparent", t.muted, `1px solid ${t.line}`)}>
                Annuler
              </button>
              <button onClick={() => handleDelete(n.id)} disabled={isDeleting}
                style={btn("rgba(220,38,38,0.06)", "#dc2626", "1px solid rgba(220,38,38,0.4)", { opacity: isDeleting ? 0.5 : 1, cursor: isDeleting ? "not-allowed" : "pointer" })}>
                {isDeleting ? <Loader2 size={10} style={{ animation: "spin 1s linear infinite" }} /> : "Supprimer"}
              </button>
            </div>
          </>
        ) : isEditing ? (
          <>
            <div style={{ display: "flex", gap: "6px", paddingRight: "8px" }}>
              <input type="email" value={editEmail}
                onChange={e => setEditEmail(e.target.value)}
                style={{ ...inp, height: "30px", fontSize: "12px", flex: 1 }}
                onFocus={e => (e.currentTarget.style.borderColor = t.text)}
                onBlur={e => (e.currentTarget.style.borderColor = t.line)}
              />
            </div>
            {editError
              ? <span style={{ fontSize: "10px", color: "#dc2626", fontWeight: 700, gridColumn: "2/3" }}>{editError}</span>
              : <div />
            }
            <div />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "6px" }}>
              <button onClick={handleSaveEdit} disabled={editSaving}
                style={btn(t.text, t.surface, "none", { opacity: editSaving ? 0.6 : 1, cursor: editSaving ? "not-allowed" : "pointer" })}>
                {editSaving ? <Loader2 size={10} style={{ animation: "spin 1s linear infinite" }} /> : <><Check size={10} /> Sauvegarder</>}
              </button>
              <button onClick={cancelEdit}
                style={btn("transparent", t.muted, `1px solid ${t.line}`)}>
                <X size={10} />
              </button>
            </div>
          </>
        ) : (
          <>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: "12px", fontWeight: 700, color: t.text, fontFamily: "monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{n.email}</div>
            </div>
            <div>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: n.active ? "#16a34a" : t.line, display: "inline-block" }} />
            </div>
            <div style={{ fontSize: "10px", color: t.muted }}>{fmtDate(n.createdAt)}</div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "5px" }}>
              <button onClick={() => startEdit(n)} title="Modifier"
                style={btn("transparent", t.muted, `1px solid ${t.line}`)}>
                <Pencil size={10} />
              </button>
              <button onClick={() => handleToggle(n)} disabled={isToggling} title={n.active ? "Désactiver" : "Activer"}
                style={btn(
                  n.active ? "rgba(220,38,38,0.05)" : "rgba(22,163,74,0.06)",
                  n.active ? "#dc2626" : "#16a34a",
                  n.active ? "1px solid rgba(220,38,38,0.3)" : "1px solid rgba(22,163,74,0.3)",
                  { opacity: isToggling ? 0.5 : 1, cursor: isToggling ? "not-allowed" : "pointer" }
                )}>
                {isToggling
                  ? <Loader2 size={10} style={{ animation: "spin 1s linear infinite" }} />
                  : n.active ? <ToggleLeft size={11} /> : <ToggleRight size={11} />
                }
              </button>
              <button onClick={() => setConfirmDeleteId(n.id)} title="Supprimer"
                style={btn("transparent", t.muted, `1px solid rgba(107,114,128,0.3)`)}>
                <Trash2 size={10} />
              </button>
            </div>
          </>
        )}
      </div>
    );
  });

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      <style>{`
        .ne-row:hover { background: ${t.bg} !important; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from{opacity:0;transform:translateY(3px)} to{opacity:1;transform:translateY(0)} }
      `}</style>

      <div style={{ display: "flex", flexDirection: "column", height: "100%", fontFamily: "inherit" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: "24px", paddingBottom: "20px", borderBottom: `1px solid ${t.line}` }}>
          <div>
            <p style={{ margin: "0 0 2px", fontSize: "10px", fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: t.muted }}>Gestion</p>
            <h1 style={{ margin: 0, fontSize: "26px", fontWeight: 800, color: t.text, letterSpacing: "-0.04em", lineHeight: 1 }}>Notifications devis</h1>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {!loading && (
              <span style={{ fontSize: "12px", color: t.muted }}>
                {list.filter(x => x.active).length} actif{list.filter(x => x.active).length !== 1 ? "s" : ""} · {list.length} total
              </span>
            )}
            <button onClick={load}
              style={{ height: "30px", padding: "0 12px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "11px", cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: "6px" }}>
              <RefreshCw size={11} /> {!isMobile && "Actualiser"}
            </button>
          </div>
        </div>


        {/* Error */}
        {error && (
          <div style={{ marginBottom: "16px", padding: "10px 14px", background: "rgba(220,38,38,0.05)", border: "1px solid #fecaca", borderRadius: "4px", display: "flex", gap: "9px", alignItems: "center" }}>
            <AlertCircle size={13} color="#dc2626" />
            <span style={{ fontSize: "12px", color: "#dc2626" }}>{error}</span>
          </div>
        )}

        {/* ── Mobile layout ── */}
        {isMobile ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {/* Collapsible add form */}
            <div style={{ border: `1px solid ${t.line}`, borderRadius: "4px", overflow: "hidden" }}>
              <button
                onClick={() => setFormOpen(v => !v)}
                style={{ width: "100%", padding: "13px 16px", background: t.bg, border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: formOpen ? `1px solid ${t.line}` : "none" }}
              >
                <span style={{ fontSize: "11px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.07em" }}>
                  Ajouter un destinataire
                </span>
                {formOpen ? <ChevronUp size={14} color={t.muted} /> : <ChevronDown size={14} color={t.muted} />}
              </button>
              {formOpen && AddFormContent}
            </div>

            {/* List */}
            {loading ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "40px" }}>
                <Loader2 size={22} color={t.muted} style={{ animation: "spin 1s linear infinite" }} />
              </div>
            ) : list.length === 0 ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: "10px", opacity: 0.4, padding: "40px" }}>
                <Mail size={28} color={t.muted} />
                <p style={{ margin: 0, fontSize: "13px", fontWeight: 700, color: t.text }}>Aucun destinataire configuré</p>
              </div>
            ) : (
              <div style={{ border: `1px solid ${t.line}`, borderRadius: "4px", overflow: "hidden" }}>
                <div style={{ padding: "8px 16px", background: t.bg, borderBottom: `1px solid ${t.line}` }}>
                  <span style={{ fontSize: "9px", fontWeight: 800, color: t.muted, textTransform: "uppercase", letterSpacing: "0.09em" }}>
                    {list.length} destinataire{list.length !== 1 ? "s" : ""}
                  </span>
                </div>
                {Rows}
              </div>
            )}
          </div>
        ) : (
          /* ── Desktop layout ── */
          <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: "24px", flex: 1, minHeight: 0 }}>
            {/* Left: add form */}
            <div>
              <div style={{ border: `1px solid ${t.line}`, borderRadius: "4px", overflow: "hidden" }}>
                <div style={{ padding: "13px 16px", background: t.bg, borderBottom: `1px solid ${t.line}` }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.07em" }}>
                    Nouveau destinataire
                  </span>
                </div>
                {AddFormContent}
              </div>
            </div>

            {/* Right: list */}
            <div style={{ minHeight: 0, display: "flex", flexDirection: "column" }}>
              {loading ? (
                <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Loader2 size={22} color={t.muted} style={{ animation: "spin 1s linear infinite" }} />
                </div>
              ) : list.length === 0 ? (
                <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: "10px", opacity: 0.4 }}>
                  <Mail size={28} color={t.muted} />
                  <p style={{ margin: 0, fontSize: "13px", fontWeight: 700, color: t.text }}>Aucun destinataire configuré</p>
                </div>
              ) : (
                <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
                  {/* Column headers */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 60px 80px 130px", gap: "0", padding: "0 14px", marginBottom: "4px" }}>
                    {["Email", "Statut", "Ajouté le", ""].map((h, i) => (
                      <div key={i} style={{ fontSize: "9px", fontWeight: 800, color: t.muted, textTransform: "uppercase", letterSpacing: "0.09em", padding: "6px 0" }}>{h}</div>
                    ))}
                  </div>
                  {/* Rows */}
                  <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "2px" }}>
                    {Rows}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}