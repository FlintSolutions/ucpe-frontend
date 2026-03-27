/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useState } from "react";
import { useTheme } from "../../../context/ThemeContext";
import { api } from "../../../services/api";
import { Loader2, AlertCircle, RefreshCw, Check, Tag, Plus, ChevronDown, ChevronUp } from "lucide-react";

interface CodePromo {
  id: number;
  code: string;
  value: number;
  maxUses: number | null;
  usedCount: number;
  active: boolean;
  createdAt: string;
  visibilityStatus: boolean;
}

interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

const PAGE_SIZE = 50;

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

function randomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 8; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function fmtDate(s: string) {
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(s));
}

export default function CodePromoAdminPage() {
  const { t } = useTheme();
  const isMobile = useIsMobile();

  const [list, setList] = useState<CodePromo[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [code, setCode] = useState("");
  const [value, setValue] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formOk, setFormOk] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [hidingId, setHidingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("pagination[page]", String(page));
      params.set("pagination[pageSize]", String(PAGE_SIZE));
      const res = await api.get<{ success: boolean; data: CodePromo[]; pagination: Pagination }>(
        `/api/codepromo?${params}`
      );
      setList(res.data ?? []);
      setPagination(res.pagination ?? null);
    } catch {
      setError("Impossible de charger les codes promo.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const resetForm = () => {
    setCode(""); setValue(""); setMaxUses("");
    setFormError(null); setFormOk(false);
  };

  const handleCreate = async () => {
    setFormError(null); setFormOk(false);
    if (!code.trim()) { setFormError("Code requis."); return; }
    const numVal = parseFloat(value);
    if (isNaN(numVal) || numVal <= 0 || numVal > 100) { setFormError("Valeur entre 0.01 et 100 %."); return; }
    setSaving(true);
    try {
      await api.post("/api/codepromo", {
        code: code.trim().toUpperCase(),
        value: numVal,
        maxUses: maxUses.trim() === "" ? null : parseInt(maxUses, 10),
        active: true,
      });
      setFormOk(true);
      await load();
      resetForm();
      if (isMobile) setFormOpen(false);
    } catch (e: any) {
      setFormError(e?.response?.data?.message || "Erreur lors de la création.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (c: CodePromo) => {
    setTogglingId(c.id);
    try {
      await api.patch(`/api/codepromo/${c.id}`, { active: !c.active });
      setList(prev => prev.map(x => x.id === c.id ? { ...x, active: !c.active } : x));
    } catch {
      setError("Impossible de modifier le statut.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleHide = async (c: CodePromo) => {
    setHidingId(c.id);
    try {
      await api.delete(`/api/codepromo/${c.id}`);
      setList(prev => prev.filter(x => x.id !== c.id));
    } catch {
      setError("Impossible de masquer le code.");
    } finally {
      setHidingId(null);
      setConfirmDeleteId(null);
    }
  };

  const totalPages = pagination?.totalPages ?? 1;
  const total = pagination?.total ?? 0;

  const inp: React.CSSProperties = {
    width: "100%", height: "38px", padding: "0 12px",
    border: `1px solid ${t.line}`, borderRadius: "4px",
    background: t.bg, color: t.text, fontSize: "13px",
    outline: "none", fontFamily: "inherit", boxSizing: "border-box",
  };

  const CreateFormContent = (
    <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "12px", background: t.surface }}>
      <div>
        <label style={{ fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: "6px" }}>Code</label>
        <div style={{ display: "flex", gap: "6px" }}>
          <input value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="SUMMER20" maxLength={20}
            style={{ ...inp, flex: 1, fontWeight: 700, letterSpacing: "0.05em" }}
            onFocus={e => (e.currentTarget.style.borderColor = t.text)}
            onBlur={e => (e.currentTarget.style.borderColor = t.line)} />
          <button onClick={() => setCode(randomCode())}
            title="Générer un code aléatoire"
            style={{ height: "38px", padding: "0 10px", borderRadius: "4px", border: `1px solid ${t.line}`, background: t.bg2, color: t.text, fontSize: "14px", cursor: "pointer", fontFamily: "inherit" }}>
            ✦
          </button>
        </div>
      </div>

      <div>
        <label style={{ fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: "6px" }}>Remise (%)</label>
        <div style={{ position: "relative" }}>
          <input type="number" min={0.01} max={100} step="0.01" value={value} onChange={e => setValue(e.target.value)} placeholder="10"
            style={{ ...inp, paddingRight: "32px" }}
            onFocus={e => (e.currentTarget.style.borderColor = t.text)}
            onBlur={e => (e.currentTarget.style.borderColor = t.line)} />
          <span style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", fontSize: "13px", color: t.muted, pointerEvents: "none", fontWeight: 700 }}>%</span>
        </div>
        {value && !isNaN(parseFloat(value)) && parseFloat(value) > 0 && (
          <div style={{ marginTop: "5px", fontSize: "11px", color: t.muted }}>
            Sur 1 000 € HT → <strong style={{ color: t.text }}>−{(parseFloat(value) * 10).toFixed(0)} € HT</strong>
          </div>
        )}
      </div>

      <div>
        <label style={{ fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: "6px" }}>
          Limite d'usages <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>(vide = illimité)</span>
        </label>
        <input type="number" min={1} value={maxUses} onChange={e => setMaxUses(e.target.value)} placeholder="100"
          style={inp}
          onFocus={e => (e.currentTarget.style.borderColor = t.text)}
          onBlur={e => (e.currentTarget.style.borderColor = t.line)} />
      </div>

      {formError && (
        <div style={{ display: "flex", alignItems: "center", gap: "7px", padding: "9px 11px", borderRadius: "4px", background: "rgba(220,38,38,0.06)", border: "1px solid #fecaca" }}>
          <AlertCircle size={12} color="#dc2626" style={{ flexShrink: 0 }} />
          <span style={{ fontSize: "11px", color: "#dc2626", fontWeight: 700 }}>{formError}</span>
        </div>
      )}
      {formOk && (
        <div style={{ display: "flex", alignItems: "center", gap: "7px", padding: "9px 11px", borderRadius: "4px", background: "rgba(22,163,74,0.07)", border: "1px solid rgba(22,163,74,0.25)", animation: "fadeIn .15s ease" }}>
          <Check size={12} color="#16a34a" style={{ flexShrink: 0 }} />
          <span style={{ fontSize: "11px", color: "#16a34a", fontWeight: 700 }}>Code créé.</span>
        </div>
      )}

      <button onClick={handleCreate} disabled={saving}
        style={{ height: "40px", borderRadius: "4px", border: "none", background: t.text, color: t.surface, fontSize: "12px", fontWeight: 800, cursor: saving ? "not-allowed" : "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: "7px", opacity: saving ? 0.7 : 1 }}>
        {saving
          ? <><Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} /> Création…</>
          : <><Plus size={13} /> Créer le code</>}
      </button>
    </div>
  );

  const TableRows = list.map(c => {
    const isLimitReached = c.maxUses != null && c.usedCount >= c.maxUses;
    const isToggling = togglingId === c.id;
    const isHiding = hidingId === c.id;
    const isConfirming = confirmDeleteId === c.id;

    if (isMobile) {
      return (
        <div key={c.id} style={{
          padding: "14px 16px",
          borderBottom: `1px solid ${t.line}`,
          background: isConfirming ? "rgba(220,38,38,0.03)" : t.surface,
          opacity: (!isConfirming && !c.active) ? 0.55 : 1,
          transition: "opacity .2s, background .2s",
        }}>
          {isConfirming ? (
            // ── Confirmation mode (mobile) ──────────────────────────────────
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <p style={{ margin: "0 0 2px", fontSize: "12px", fontWeight: 700, color: t.text }}>
                  Supprimer <span style={{ fontFamily: "monospace" }}>{c.code}</span> ?
                </p>
                <p style={{ margin: 0, fontSize: "11px", color: t.muted }}>
                  Cette action est irréversible.
                </p>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  onClick={() => setConfirmDeleteId(null)}
                  style={{
                    flex: 1, height: "36px", borderRadius: "4px",
                    border: `1px solid ${t.line}`,
                    background: "transparent",
                    color: t.muted,
                    fontSize: "12px", fontWeight: 700, cursor: "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  Annuler
                </button>
                <button
                  onClick={() => handleHide(c)}
                  disabled={isHiding}
                  style={{
                    flex: 1, height: "36px", borderRadius: "4px",
                    border: "1px solid rgba(220,38,38,0.4)",
                    background: "rgba(220,38,38,0.06)",
                    color: "#dc2626",
                    fontSize: "12px", fontWeight: 700, cursor: isHiding ? "not-allowed" : "pointer",
                    fontFamily: "inherit", opacity: isHiding ? 0.5 : 1,
                    display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
                  }}
                >
                  {isHiding
                    ? <Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} />
                    : "Supprimer"
                  }
                </button>
              </div>
            </div>
          ) : (
            // ── Normal mode (mobile) ────────────────────────────────────────
            <>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "10px", marginBottom: "10px" }}>
                <div>
                  <div style={{ fontSize: "14px", fontWeight: 700, color: t.text, letterSpacing: "0.03em", fontFamily: "monospace" }}>{c.code}</div>
                  <div style={{ fontSize: "11px", color: t.muted, marginTop: "2px" }}>{fmtDate(c.createdAt)}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ fontSize: "16px", fontWeight: 800, color: t.text }}>{Number(c.value)}%</span>
                  <span style={{ display: "inline-flex", padding: "3px 8px", borderRadius: "4px", fontSize: "10px", fontWeight: 700, background: c.active ? "rgba(22,163,74,0.1)" : "rgba(107,114,128,0.12)", color: c.active ? "#16a34a" : "#6b7280" }}>
                    {c.active ? "Actif" : "Inactif"}
                  </span>
                </div>
              </div>

              <div style={{ marginBottom: "10px" }}>
                {c.maxUses != null ? (
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{ flex: 1, height: "4px", borderRadius: "4px", background: t.line, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${Math.min(100, (c.usedCount / c.maxUses) * 100)}%`, background: isLimitReached ? "#dc2626" : t.text, borderRadius: "4px", transition: "width .3s" }} />
                    </div>
                    <span style={{ fontSize: "11px", color: isLimitReached ? "#dc2626" : t.muted, fontWeight: 600, flexShrink: 0 }}>
                      {c.usedCount}/{c.maxUses} utilisations
                    </span>
                  </div>
                ) : (
                  <span style={{ fontSize: "11px", color: t.muted }}>{c.usedCount} utilisation{c.usedCount !== 1 ? "s" : ""} · illimité</span>
                )}
              </div>

              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  onClick={() => handleToggleActive(c)}
                  disabled={isToggling}
                  style={{
                    flex: 1, height: "36px", borderRadius: "4px",
                    border: `1px solid ${c.active ? "rgba(220,38,38,0.3)" : "rgba(22,163,74,0.3)"}`,
                    background: c.active ? "rgba(220,38,38,0.05)" : "rgba(22,163,74,0.06)",
                    color: c.active ? "#dc2626" : "#16a34a",
                    fontSize: "12px", fontWeight: 700, cursor: isToggling ? "not-allowed" : "pointer",
                    fontFamily: "inherit", opacity: isToggling ? 0.5 : 1,
                    display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
                  }}
                >
                  {isToggling
                    ? <Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} />
                    : c.active ? "Désactiver" : "Activer"
                  }
                </button>

                <button
                  onClick={() => setConfirmDeleteId(c.id)}
                  style={{
                    flex: 1, height: "36px", borderRadius: "4px",
                    border: `1px solid rgba(107,114,128,0.3)`,
                    background: "transparent",
                    color: t.muted,
                    fontSize: "12px", fontWeight: 700, cursor: "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  Supprimer
                </button>
              </div>
            </>
          )}
        </div>
      );
    }

    // ── Desktop row ───────────────────────────────────────────────────────────
    return (
      <div key={c.id} className="cp-row"
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 70px 100px 80px 90px 160px",
          gap: "0", padding: "10px 14px", borderRadius: "4px",
          border: `1px solid ${isConfirming ? "rgba(220,38,38,0.25)" : t.line}`,
          background: isConfirming ? "rgba(220,38,38,0.03)" : t.surface,
          alignItems: "center",
          opacity: (!isConfirming && !c.active) ? 0.55 : 1,
          transition: "opacity .2s, background .2s, border-color .2s",
        }}>

        {isConfirming ? (
          // ── Confirmation mode (desktop) ─────────────────────────────────
          <>
            {/* Spans all data columns, leaves action column for buttons */}
            <div style={{ gridColumn: "1 / 6", display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "12px", color: t.text, fontWeight: 700 }}>
                Supprimer <span style={{ fontFamily: "monospace" }}>{c.code}</span> ?
              </span>
              <span style={{ fontSize: "11px", color: t.muted }}>Cette action est irréversible.</span>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "6px" }}>
              <button
                onClick={() => setConfirmDeleteId(null)}
                style={{
                  height: "28px", padding: "0 10px", borderRadius: "4px",
                  border: `1px solid ${t.line}`,
                  background: "transparent",
                  color: t.muted,
                  fontSize: "10px", fontWeight: 700, cursor: "pointer",
                  fontFamily: "inherit", whiteSpace: "nowrap",
                }}
              >
                Annuler
              </button>
              <button
                onClick={() => handleHide(c)}
                disabled={isHiding}
                style={{
                  height: "28px", padding: "0 10px", borderRadius: "4px",
                  border: "1px solid rgba(220,38,38,0.4)",
                  background: "rgba(220,38,38,0.06)",
                  color: "#dc2626",
                  fontSize: "10px", fontWeight: 700, cursor: isHiding ? "not-allowed" : "pointer",
                  fontFamily: "inherit", opacity: isHiding ? 0.5 : 1,
                  whiteSpace: "nowrap",
                  display: "flex", alignItems: "center", gap: "5px",
                }}
              >
                {isHiding
                  ? <Loader2 size={11} style={{ animation: "spin 1s linear infinite" }} />
                  : "Supprimer"
                }
              </button>
            </div>
          </>
        ) : (
          // ── Normal mode (desktop) ───────────────────────────────────────
          <>
            <div style={{ fontSize: "13px", fontWeight: 700, color: t.text, letterSpacing: "0.03em", fontFamily: "monospace" }}>{c.code}</div>
            <div style={{ fontSize: "13px", fontWeight: 800, color: t.text }}>{Number(c.value)}%</div>
            <div>
              {c.maxUses != null ? (
                <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                  <div style={{ width: "40px", height: "4px", borderRadius: "4px", background: t.line, overflow: "hidden", flexShrink: 0 }}>
                    <div style={{ height: "100%", width: `${Math.min(100, (c.usedCount / c.maxUses) * 100)}%`, background: isLimitReached ? "#dc2626" : t.text, borderRadius: "4px", transition: "width .3s" }} />
                  </div>
                  <span style={{ fontSize: "10px", color: isLimitReached ? "#dc2626" : t.muted, fontWeight: 600 }}>{c.usedCount}/{c.maxUses}</span>
                </div>
              ) : (
                <span style={{ fontSize: "10px", color: t.muted }}>{c.usedCount} utilisé{c.usedCount > 1 ? "s" : ""}</span>
              )}
            </div>
            <div>
              <span style={{ display: "inline-flex", padding: "3px 8px", borderRadius: "4px", fontSize: "10px", fontWeight: 700, background: c.active ? "rgba(22,163,74,0.1)" : "rgba(107,114,128,0.12)", color: c.active ? "#16a34a" : "#6b7280" }}>
                {c.active ? "Actif" : "Inactif"}
              </span>
            </div>
            <div style={{ fontSize: "10px", color: t.muted }}>{fmtDate(c.createdAt)}</div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "6px" }}>
              <button
                onClick={() => handleToggleActive(c)}
                disabled={isToggling}
                title={c.active ? "Désactiver" : "Activer"}
                style={{
                  height: "28px", padding: "0 10px", borderRadius: "4px",
                  border: `1px solid ${c.active ? "rgba(220,38,38,0.3)" : "rgba(22,163,74,0.3)"}`,
                  background: c.active ? "rgba(220,38,38,0.05)" : "rgba(22,163,74,0.06)",
                  color: c.active ? "#dc2626" : "#16a34a",
                  fontSize: "10px", fontWeight: 700, cursor: isToggling ? "not-allowed" : "pointer",
                  fontFamily: "inherit", opacity: isToggling ? 0.5 : 1,
                  whiteSpace: "nowrap",
                }}
              >
                {isToggling
                  ? <Loader2 size={11} style={{ animation: "spin 1s linear infinite" }} />
                  : c.active ? "Désactiver" : "Activer"
                }
              </button>

              <button
                onClick={() => setConfirmDeleteId(c.id)}
                title="Supprimer"
                style={{
                  height: "28px", padding: "0 10px", borderRadius: "4px",
                  border: `1px solid rgba(107,114,128,0.3)`,
                  background: "transparent",
                  color: t.muted,
                  fontSize: "10px", fontWeight: 700, cursor: "pointer",
                  fontFamily: "inherit",
                  whiteSpace: "nowrap",
                }}
              >
                Supprimer
              </button>
            </div>
          </>
        )}
      </div>
    );
  });

  return (
    <>
      <style>{`
        .cp-row:hover { background: ${t.bg} !important; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from{opacity:0;transform:translateY(3px)} to{opacity:1;transform:translateY(0)} }
      `}</style>

      <div style={{ display: "flex", flexDirection: "column", height: "100%", fontFamily: "inherit" }}>

        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: "24px", paddingBottom: "20px", borderBottom: `1px solid ${t.line}` }}>
          <div>
            <p style={{ margin: "0 0 2px", fontSize: "10px", fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: t.muted }}>Gestion</p>
            <h1 style={{ margin: 0, fontSize: "26px", fontWeight: 800, color: t.text, letterSpacing: "-0.04em", lineHeight: 1 }}>Codes promo</h1>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {!loading && <span style={{ fontSize: "12px", color: t.muted }}>{total} code{total !== 1 ? "s" : ""}</span>}
            <button onClick={load} style={{ height: "30px", padding: "0 12px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "11px", cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: "6px" }}>
              <RefreshCw size={11} /> {!isMobile && "Actualiser"}
            </button>
          </div>
        </div>

        {isMobile ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ border: `1px solid ${t.line}`, borderRadius: "4px", overflow: "hidden" }}>
              <button
                onClick={() => setFormOpen(v => !v)}
                style={{
                  width: "100%", padding: "13px 16px",
                  background: t.bg, border: "none", cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  borderBottom: formOpen ? `1px solid ${t.line}` : "none",
                }}
              >
                <span style={{ fontSize: "11px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.07em" }}>
                  Nouveau code
                </span>
                {formOpen ? <ChevronUp size={14} color={t.muted} /> : <ChevronDown size={14} color={t.muted} />}
              </button>
              {formOpen && CreateFormContent}
            </div>

            {loading ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "40px" }}>
                <Loader2 size={22} color={t.muted} style={{ animation: "spin 1s linear infinite" }} />
              </div>
            ) : error ? (
              <div style={{ padding: "12px 14px", background: "rgba(220,38,38,0.05)", border: "1px solid #fecaca", borderRadius: "4px", display: "flex", gap: "9px", alignItems: "center" }}>
                <AlertCircle size={13} color="#dc2626" />
                <span style={{ fontSize: "12px", color: "#dc2626" }}>{error}</span>
              </div>
            ) : list.length === 0 ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: "10px", opacity: 0.4, padding: "40px" }}>
                <Tag size={28} color={t.muted} />
                <p style={{ margin: 0, fontSize: "13px", fontWeight: 700, color: t.text }}>Aucun code promo</p>
              </div>
            ) : (
              <div style={{ border: `1px solid ${t.line}`, borderRadius: "4px", overflow: "hidden" }}>
                <div style={{ padding: "8px 16px", background: t.bg, borderBottom: `1px solid ${t.line}` }}>
                  <span style={{ fontSize: "9px", fontWeight: 800, color: t.muted, textTransform: "uppercase", letterSpacing: "0.09em" }}>
                    {total} code{total !== 1 ? "s" : ""}
                  </span>
                </div>
                {TableRows}
                {totalPages > 1 && (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", padding: "12px", borderTop: `1px solid ${t.line}`, background: t.bg }}>
                    <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
                      style={{ height: "32px", padding: "0 14px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: page === 1 ? t.muted : t.text, cursor: page === 1 ? "not-allowed" : "pointer", fontSize: "12px", fontFamily: "inherit" }}>←</button>
                    <span style={{ fontSize: "12px", color: t.muted }}>{page} / {totalPages}</span>
                    <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)}
                      style={{ height: "32px", padding: "0 14px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: page === totalPages ? t.muted : t.text, cursor: page === totalPages ? "not-allowed" : "pointer", fontSize: "12px", fontFamily: "inherit" }}>→</button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: "24px", flex: 1, minHeight: 0 }}>
            <div>
              <div style={{ border: `1px solid ${t.line}`, borderRadius: "4px", overflow: "hidden" }}>
                <div style={{ padding: "13px 16px", background: t.bg, borderBottom: `1px solid ${t.line}` }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.07em" }}>
                    Nouveau code
                  </span>
                </div>
                {CreateFormContent}
              </div>
            </div>

            <div style={{ minHeight: 0, display: "flex", flexDirection: "column" }}>
              {loading ? (
                <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Loader2 size={22} color={t.muted} style={{ animation: "spin 1s linear infinite" }} />
                </div>
              ) : error ? (
                <div style={{ padding: "12px 14px", background: "rgba(220,38,38,0.05)", border: "1px solid #fecaca", borderRadius: "4px", display: "flex", gap: "9px", alignItems: "center" }}>
                  <AlertCircle size={13} color="#dc2626" />
                  <span style={{ fontSize: "12px", color: "#dc2626" }}>{error}</span>
                </div>
              ) : list.length === 0 ? (
                <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: "10px", opacity: 0.4 }}>
                  <Tag size={28} color={t.muted} />
                  <p style={{ margin: 0, fontSize: "13px", fontWeight: 700, color: t.text }}>Aucun code promo</p>
                </div>
              ) : (
                <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 70px 100px 80px 90px 160px", gap: "0", padding: "0 14px", marginBottom: "4px" }}>
                    {["Code", "Remise", "Usages", "Statut", "Créé le", ""].map((h, i) => (
                      <div key={i} style={{ fontSize: "9px", fontWeight: 800, color: t.muted, textTransform: "uppercase", letterSpacing: "0.09em", padding: "6px 0" }}>{h}</div>
                    ))}
                  </div>
                  <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "2px" }}>
                    {TableRows}
                  </div>
                  {totalPages > 1 && (
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", paddingTop: "12px", flexShrink: 0 }}>
                      <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
                        style={{ height: "28px", padding: "0 10px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: page === 1 ? t.muted : t.text, cursor: page === 1 ? "not-allowed" : "pointer", fontSize: "11px", fontFamily: "inherit" }}>←</button>
                      <span style={{ fontSize: "11px", color: t.muted }}>{page} / {totalPages}</span>
                      <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)}
                        style={{ height: "28px", padding: "0 10px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: page === totalPages ? t.muted : t.text, cursor: page === totalPages ? "not-allowed" : "pointer", fontSize: "11px", fontFamily: "inherit" }}>→</button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}