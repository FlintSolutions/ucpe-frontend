import { useState, useEffect } from "react";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";
import DashboardLayout from "./DashboardLayout";

type ThemeTokens = ReturnType<typeof useTheme>["t"];

// ─── Field row — view mode ────────────────────────────────────────────────────

function FieldRow({ label, value, t }: { label: string; value: string; t: ThemeTokens }) {
  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      gap: "3px",
      padding: "10px 0",
      borderBottom: `1px solid ${t.line}`,
    }}>
      <span style={{
        fontSize: "11px",
        fontWeight: 600,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color: t.muted,
      }}>
        {label}
      </span>
      <span style={{
        fontSize: "14px",
        color: t.text,
        fontWeight: 400,
        marginTop: "1px",
      }}>
        {value || <span style={{ color: t.muted, fontStyle: "italic" }}>Non renseigné</span>}
      </span>
    </div>
  );
}

// ─── Edit input ───────────────────────────────────────────────────────────────

function EditInput({
  label, name, type = "text", value, onChange, t, hint,
}: {
  label: string; name: string; type?: string;
  value: string; onChange: (v: string) => void;
  t: ThemeTokens; hint?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ marginBottom: "16px" }}>
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "baseline",
        marginBottom: "6px",
      }}>
        <label style={{
          fontSize: "12px",
          fontWeight: 600,
          letterSpacing: "0.07em",
          textTransform: "uppercase",
          color: t.muted,
        }}>
          {label}
        </label>
        {hint && (
          <span style={{ fontSize: "11px", color: t.muted }}>
            {hint}
          </span>
        )}
      </div>
      <input
        name={name}
        type={type}
        value={value}
        autoComplete="off"
        onChange={e => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          width: "100%",
          boxSizing: "border-box",
          height: "40px",
          padding: "0 12px",
          fontSize: "14px",
          border: `1px solid ${focused ? t.text : t.line}`,
          borderRadius: "6px",
          background: "transparent",
          color: t.text,
          outline: "none",
          transition: "border-color 0.15s",
        }}
      />
    </div>
  );
}

// ─── Inline message — plain text next to button, no border/box ───────────────

function InlineMsg({ message, type }: {
  message: string;
  type: "success" | "error";
}) {
  return (
    <span style={{
      fontSize: "13px",
      color: type === "success" ? "#1d9e75" : "#e24b4a",
      display: "inline-flex",
      alignItems: "center",
      gap: "5px",
    }}>
      {type === "success" ? (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#1d9e75" strokeWidth="2.5" strokeLinecap="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      ) : (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#e24b4a" strokeWidth="2.5" strokeLinecap="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      )}
      {message}
    </span>
  );
}

// ─── Section ──────────────────────────────────────────────────────────────────

function Section({
  title, description, children, t,
}: {
  title: string; description?: string;
  children: React.ReactNode; t: ThemeTokens;
}) {
  return (
    <div style={{ padding: "0px 0", marginBottom: "80px" }}>
      <div style={{ marginBottom: "5px" }}>
        <h2 style={{
          margin: "0 0 4px",
          fontSize: "15px",
          fontWeight: 500,
          color: t.text,
          letterSpacing: "-0.01em",
        }}>
          {title}
        </h2>
        {description && (
          <p style={{
            margin: 0,
            fontSize: "13px",
            color: t.muted,
            lineHeight: 1.6,
          }}>
            {description}
          </p>
        )}
      </div>
      <div>{children}</div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProfilePage() {
  const { t } = useTheme();
  const { user } = useAuth();

  const [editingInfo, setEditingInfo] = useState(false);
  const [infoForm, setInfoForm] = useState({
    firstName: "", lastName: "", country: "", address: "", phone: "",
  });
  const [infoSaving, setInfoSaving] = useState(false);
  const [infoMsg, setInfoMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (user) {
      setInfoForm({
        firstName: user.firstName ?? "",
        lastName:  user.lastName  ?? "",
        country:   user.country   ?? "",
        address:   user.address   ?? "",
        phone:     user.phone     ?? "",
      });
    }
  }, [user]);

  async function saveInfo() {
    setInfoMsg(null);
    if (!infoForm.firstName.trim() || !infoForm.lastName.trim()) {
      setInfoMsg({ type: "error", text: "Le prénom et le nom sont obligatoires." });
      return;
    }
    setInfoSaving(true);
    try {
      await api.put("/api/users/me", {
        firstName: infoForm.firstName.trim(),
        lastName:  infoForm.lastName.trim(),
        country:   infoForm.country.trim()  || undefined,
        address:   infoForm.address.trim()  || undefined,
        phone:     infoForm.phone.trim()    || undefined,
      });
      setInfoMsg({ type: "success", text: "Informations mises à jour." });
      setEditingInfo(false);
      setTimeout(() => {
        setInfoMsg(null);
        window.location.reload();
      }, 1200);
    } catch (err: unknown) {
      setInfoMsg({ type: "error", text: err instanceof Error ? err.message : "Erreur lors de la mise à jour." });
    } finally {
      setInfoSaving(false);
    }
  }

  async function savePassword() {
    setPwMsg(null);
    if (!pwForm.current || !pwForm.next || !pwForm.confirm) {
      setPwMsg({ type: "error", text: "Tous les champs sont obligatoires." });
      return;
    }
    if (pwForm.next.length < 8) {
      setPwMsg({ type: "error", text: "Au moins 8 caractères requis." });
      return;
    }
    if (pwForm.next !== pwForm.confirm) {
      setPwMsg({ type: "error", text: "Les mots de passe ne correspondent pas." });
      return;
    }
    setPwSaving(true);
    try {
      await api.put("/api/users/me", {
        currentPassword: pwForm.current,
        newPassword:     pwForm.next,
      });
      setPwMsg({ type: "success", text: "Mot de passe mis à jour." });
      setPwForm({ current: "", next: "", confirm: "" });
      setTimeout(() => {
        setPwMsg(null);
        window.location.reload();
      }, 1200);
    } catch (err: unknown) {
      setPwMsg({ type: "error", text: err instanceof Error ? err.message : "Erreur lors du changement." });
    } finally {
      setPwSaving(false);
    }
  }

  async function deleteAccount() {
    setDeleting(true);
    try {
      await api.delete("/api/users/me");
      // Clear session cookie by calling logout endpoint, then redirect
      try { await api.post("/api/auth/logout", {}); } catch { /* ignore */ }
      window.location.href = "/";
    } catch {
      setDeleting(false);
      setDeleteConfirm(false);
    }
  }

  if (!user) return null;

  const initials = `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();

  const btnPrimary: React.CSSProperties = {
    height: "36px",
    padding: "0 18px",
    background: t.text,
    color: t.bg,
    border: "none",
    borderRadius: "6px",
    fontSize: "13px",
    fontWeight: 500,
    cursor: "pointer",
    fontFamily: "inherit",
    transition: "opacity 0.15s",
    letterSpacing: "0.01em",
    flexShrink: 0,
  };

  const btnGhost: React.CSSProperties = {
    height: "36px",
    padding: "0 18px",
    background: "transparent",
    color: t.muted,
    border: `1px solid ${t.line}`,
    borderRadius: "6px",
    fontSize: "13px",
    fontWeight: 400,
    cursor: "pointer",
    fontFamily: "inherit",
    transition: "color 0.15s, border-color 0.15s",
    letterSpacing: "0.01em",
    flexShrink: 0,
  };

  return (
    <DashboardLayout>
      <div style={{
        maxWidth: "640px",
        margin: "0 auto",
        padding: "10px 24px 80px",
      }}>

        {/* ── Identity header ── */}
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "16px",
          marginBottom: "48px",
          paddingBottom: "15px",
          borderBottom: `1px solid ${t.line}`,
        }}>
          <div style={{
            width: "52px",
            height: "52px",
            borderRadius: "50%",
            background: t.surface,
            border: `1px solid ${t.line}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "17px",
            fontWeight: 600,
            color: t.text,
            flexShrink: 0,
            letterSpacing: "0.02em",
          }}>
            {initials}
          </div>
          <div style={{ minWidth: 0 }}>
            <h1 style={{
              margin: "0 0 2px",
              fontSize: "18px",
              fontWeight: 500,
              color: t.text,
              letterSpacing: "-0.02em",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}>
              {user.firstName} {user.lastName}
            </h1>
            <p style={{
              margin: 0,
              fontSize: "13px",
              color: t.muted,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}>
              {user.email}
            </p>
          </div>
        </div>

        {/* ── Section: Informations personnelles ── */}
        <Section
          title="Informations personnelles"
          description="Votre nom et vos coordonnées de contact."
          t={t}
        >
          {!editingInfo ? (
            <>
              <FieldRow label="Prénom"    value={user.firstName}     t={t} />
              <FieldRow label="Nom"       value={user.lastName}      t={t} />
              <FieldRow label="Email"     value={user.email}         t={t} />
              <FieldRow label="Pays"      value={user.country ?? ""} t={t} />
              <FieldRow label="Téléphone" value={user.phone   ?? ""} t={t} />
              <FieldRow label="Adresse"   value={user.address ?? ""} t={t} />

              <div style={{ display: "flex", alignItems: "center", gap: "12px", marginTop: "20px" }}>
                <button
                  style={btnPrimary}
                  onClick={() => setEditingInfo(true)}
                  onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = "0.8")}
                  onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = "1")}
                >
                  Modifier
                </button>
                {infoMsg && <InlineMsg message={infoMsg.text} type={infoMsg.type} />}
              </div>
            </>
          ) : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
                <EditInput
                  label="Prénom" name="firstName"
                  value={infoForm.firstName}
                  onChange={v => setInfoForm(f => ({ ...f, firstName: v }))}
                  t={t}
                />
                <EditInput
                  label="Nom" name="lastName"
                  value={infoForm.lastName}
                  onChange={v => setInfoForm(f => ({ ...f, lastName: v }))}
                  t={t}
                />
              </div>
              <EditInput
                label="Pays" name="country"
                value={infoForm.country}
                onChange={v => setInfoForm(f => ({ ...f, country: v }))}
                t={t}
              />
              <EditInput
                label="Téléphone" name="phone" type="tel"
                value={infoForm.phone}
                onChange={v => setInfoForm(f => ({ ...f, phone: v }))}
                t={t}
              />
              <EditInput
                label="Adresse" name="address"
                value={infoForm.address}
                onChange={v => setInfoForm(f => ({ ...f, address: v }))}
                t={t}
              />

              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "8px", flexWrap: "wrap" }}>
                <button
                  style={{ ...btnPrimary, opacity: infoSaving ? 0.5 : 1, cursor: infoSaving ? "not-allowed" : "pointer" }}
                  onClick={saveInfo}
                  disabled={infoSaving}
                  onMouseEnter={e => { if (!infoSaving) (e.currentTarget as HTMLElement).style.opacity = "0.8"; }}
                  onMouseLeave={e => { if (!infoSaving) (e.currentTarget as HTMLElement).style.opacity = "1"; }}
                >
                  {infoSaving ? "Enregistrement…" : "Enregistrer"}
                </button>
                <button
                  style={btnGhost}
                  onClick={() => { setEditingInfo(false); setInfoMsg(null); }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.color = t.text;
                    (e.currentTarget as HTMLElement).style.borderColor = t.muted;
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.color = t.muted;
                    (e.currentTarget as HTMLElement).style.borderColor = t.line;
                  }}
                >
                  Annuler
                </button>
                {infoMsg && <InlineMsg message={infoMsg.text} type={infoMsg.type} />}
              </div>
            </>
          )}
        </Section>

        {/* ── Section: Mot de passe ── */}
        <Section
          title="Mot de passe"
          description="Utilisez un mot de passe fort d'au moins 8 caractères."
          t={t}
        >
          <EditInput
            label="Mot de passe actuel" name="current" type="password"
            value={pwForm.current}
            onChange={v => setPwForm(f => ({ ...f, current: v }))}
            t={t}
          />
          <EditInput
            label="Nouveau mot de passe" name="next" type="password"
            value={pwForm.next}
            onChange={v => setPwForm(f => ({ ...f, next: v }))}
            t={t}
            hint="8 caractères minimum"
          />
          <EditInput
            label="Confirmer le mot de passe" name="confirm" type="password"
            value={pwForm.confirm}
            onChange={v => setPwForm(f => ({ ...f, confirm: v }))}
            t={t}
          />

          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginTop: "8px", flexWrap: "wrap" }}>
            <button
              style={{ ...btnPrimary, opacity: pwSaving ? 0.5 : 1, cursor: pwSaving ? "not-allowed" : "pointer" }}
              onClick={savePassword}
              disabled={pwSaving}
              onMouseEnter={e => { if (!pwSaving) (e.currentTarget as HTMLElement).style.opacity = "0.8"; }}
              onMouseLeave={e => { if (!pwSaving) (e.currentTarget as HTMLElement).style.opacity = "1"; }}
            >
              {pwSaving ? "Mise à jour…" : "Mettre à jour"}
            </button>
            {pwMsg && <InlineMsg message={pwMsg.text} type={pwMsg.type} />}
          </div>
        </Section>

        {/* ── Section: Danger zone ── */}
        <Section
          title="Zone de danger"
          description="Actions irréversibles sur votre compte."
          t={t}
        >
          <div style={{
            border: `1px solid ${deleteConfirm ? "rgba(226,75,74,0.4)" : "rgba(226,75,74,0.3)"}`,
            borderRadius: "8px",
            padding: "18px 20px",
            transition: "border-color 0.2s",
          }}>
            {!deleteConfirm ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px" }}>
                <div>
                  <p style={{ margin: "0 0 3px", fontSize: "14px", fontWeight: 500, color: t.text }}>
                    Supprimer le compte
                  </p>
                  <p style={{ margin: 0, fontSize: "12px", color: t.muted, lineHeight: 1.5 }}>
                    Cette action est permanente et ne peut pas être annulée.
                  </p>
                </div>
                <button
                  onClick={() => setDeleteConfirm(true)}
                  style={{
                    height: "36px", padding: "0 16px",
                    background: "transparent", color: "#e24b4a",
                    border: "1px solid rgba(226,75,74,0.4)",
                    borderRadius: "6px", fontSize: "13px", fontWeight: 500,
                    cursor: "pointer", flexShrink: 0,
                    transition: "background 0.15s", letterSpacing: "0.01em",
                  }}
                  onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = "rgba(226,75,74,0.06)")}
                  onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = "transparent")}
                >
                  Supprimer
                </button>
              </div>
            ) : (
              <div>
                <p style={{ margin: "0 0 4px", fontSize: "14px", fontWeight: 500, color: t.text }}>
                  Êtes-vous sûr de vouloir supprimer votre compte ?
                </p>
                <p style={{ margin: "0 0 16px", fontSize: "12px", color: t.muted, lineHeight: 1.5 }}>
                  Toutes vos données seront définitivement effacées.
                </p>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <button
                    onClick={deleteAccount}
                    disabled={deleting}
                    style={{
                      height: "34px", padding: "0 16px",
                      background: "#e24b4a", color: "#fff",
                      border: "none", borderRadius: "6px",
                      fontSize: "13px", fontWeight: 500,
                      cursor: deleting ? "not-allowed" : "pointer",
                      opacity: deleting ? 0.6 : 1,
                      transition: "opacity 0.15s", letterSpacing: "0.01em",
                    }}
                  >
                    {deleting ? "Suppression…" : "Oui, supprimer"}
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(false)}
                    disabled={deleting}
                    style={{
                      height: "34px", padding: "0 16px",
                      background: "transparent", color: t.muted,
                      border: `1px solid ${t.line}`, borderRadius: "6px",
                      fontSize: "13px", fontWeight: 400,
                      cursor: "pointer",
                    }}
                  >
                    Annuler
                  </button>
                </div>
              </div>
            )}
          </div>
        </Section>

      </div>
    </DashboardLayout>
  );
}