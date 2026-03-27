/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useCallback } from "react";
import { useTheme } from "../../../context/ThemeContext";
import { api } from "../../../services/api";
import { SIDENAV } from "../Adminlayout";
import {
  UserCog, Plus, Trash2, Edit2, Check, X, Loader2,
  AlertCircle, ChevronDown, ChevronUp, Eye, EyeOff,
   ShieldOff,
} from "lucide-react";

interface Employee {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  permissions: string[];
  blocked: boolean;
  createdAt: string;
}

const PAGE_OPTIONS = SIDENAV.filter(n => n.key !== "team" && n.key !== "emails");

function PermissionBadge({ pageKey }: { pageKey: string }) {
  const { t } = useTheme();
  const item = SIDENAV.find(n => n.key === pageKey);
  if (!item) return null;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: "4px",
      padding: "2px 8px", borderRadius: "4px",
      background: t.bg2, border: `1px solid ${t.line}`,
      fontSize: "10px", fontWeight: 600, color: t.text,
      whiteSpace: "nowrap",
    }}>
      {item.icon}
      {item.title}
    </span>
  );
}

function PermissionCheckboxList({
  selected,
  onChange,
  t,
}: {
  selected: string[];
  onChange: (keys: string[]) => void;
  t: any;
}) {
  function toggle(key: string) {
    onChange(
      selected.includes(key) ? selected.filter(k => k !== key) : [...selected, key]
    );
  }

  function selectAll() { onChange(PAGE_OPTIONS.map(p => p.key)); }
  function clearAll()  { onChange([]); }

  return (
    <div>
      <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
        <button
          type="button"
          onClick={selectAll}
          style={{ height: "26px", padding: "0 10px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "10px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
        >
          Tout sélectionner
        </button>
        <button
          type="button"
          onClick={clearAll}
          style={{ height: "26px", padding: "0 10px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "10px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
        >
          Tout désélectionner
        </button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
        {PAGE_OPTIONS.map(page => {
          const checked = selected.includes(page.key);
          return (
            <label
              key={page.key}
              style={{
                display: "flex", alignItems: "center", gap: "10px",
                padding: "8px 10px", borderRadius: "6px", cursor: "pointer",
                border: `1px solid ${checked ? t.text : t.line}`,
                background: checked ? t.bg2 : "transparent",
                transition: "all 0.12s",
              }}
            >
              <div style={{
                width: "16px", height: "16px", borderRadius: "4px", flexShrink: 0,
                border: `1.5px solid ${checked ? t.text : t.line}`,
                background: checked ? t.text : "transparent",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.12s",
              }}>
                {checked && <Check size={10} color={t.bg} strokeWidth={3} />}
              </div>
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggle(page.key)}
                style={{ display: "none" }}
              />
              <span style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", color: t.text, fontWeight: checked ? 600 : 400 }}>
                <span style={{ opacity: 0.7 }}>{page.icon}</span>
                {page.title}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

function CreateEmployeeForm({ onCreated, t }: { onCreated: (emp: Employee) => void; t: any }) {
  const [open, setOpen] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName,  setLastName]  = useState("");
  const [email,     setEmail]     = useState("");
  const [password,  setPassword]  = useState("");
  const [showPass,  setShowPass]  = useState(false);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setFirstName(""); setLastName(""); setEmail("");
    setPassword(""); setPermissions([]); setError(null); setShowPass(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!firstName || !lastName || !email || !password) {
      setError("Tous les champs sont requis.");
      return;
    }
    if (password.length < 6) { setError("Mot de passe : 6 caractères minimum."); return; }
    setSubmitting(true); setError(null);
    try {
      const res = await api.post<{ success: boolean; data: Employee }>(
        "/api/employees", { firstName, lastName, email, password, permissions }
      );
      onCreated(res.data);
      reset();
      setOpen(false);
    } catch (err: any) {
      setError(err instanceof Error ? err.message : "Erreur lors de la création.");
    } finally {
      setSubmitting(false);
    }
  }

  const inputStyle = (focused: boolean): React.CSSProperties => ({
    width: "100%", height: "36px", padding: "0 10px",
    fontSize: "12px", border: `1px solid ${focused ? t.text : t.line}`,
    borderRadius: "6px", background: t.bg, color: t.text,
    outline: "none", boxSizing: "border-box", fontFamily: "inherit",
    transition: "border-color 0.15s",
  });

  const [focusedField, setFocusedField] = useState<string | null>(null);

  return (
    <div style={{ marginBottom: "24px" }}>
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          style={{
            display: "flex", alignItems: "center", gap: "8px",
            height: "38px", padding: "0 16px",
            borderRadius: "6px", border: `1px solid ${t.line}`,
            background: t.text, color: t.bg,
            fontSize: "12px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
          }}
        >
          <Plus size={14} />
          Ajouter un employé
        </button>
      ) : (
        <div style={{
          border: `1px solid ${t.line}`, borderRadius: "8px",
          background: t.surface, overflow: "hidden",
        }}>
          <div style={{
            padding: "14px 18px", borderBottom: `1px solid ${t.line}`,
            display: "flex", alignItems: "center", justifyContent: "space-between",
          }}>
            <div style={{ fontSize: "13px", fontWeight: 700, color: t.text, display: "flex", alignItems: "center", gap: "8px" }}>
              <UserCog size={15} />
              Nouvel employé
            </div>
            <button
              type="button" onClick={() => { setOpen(false); reset(); }}
              style={{ width: "26px", height: "26px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: t.muted }}
            >
              <X size={13} />
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ padding: "18px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "10px" }}>
              <div>
                <div style={{ fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "5px" }}>Prénom</div>
                <input
                  type="text" value={firstName} onChange={e => setFirstName(e.target.value)}
                  placeholder="Prénom"
                  style={inputStyle(focusedField === "firstName")}
                  onFocus={() => setFocusedField("firstName")} onBlur={() => setFocusedField(null)}
                />
              </div>
              <div>
                <div style={{ fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "5px" }}>Nom</div>
                <input
                  type="text" value={lastName} onChange={e => setLastName(e.target.value)}
                  placeholder="Nom"
                  style={inputStyle(focusedField === "lastName")}
                  onFocus={() => setFocusedField("lastName")} onBlur={() => setFocusedField(null)}
                />
              </div>
            </div>

            <div style={{ marginBottom: "10px" }}>
              <div style={{ fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "5px" }}>Email</div>
              <input
                type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="employe@email.com"
                style={inputStyle(focusedField === "email")}
                onFocus={() => setFocusedField("email")} onBlur={() => setFocusedField(null)}
              />
            </div>

            <div style={{ marginBottom: "18px" }}>
              <div style={{ fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "5px" }}>Mot de passe</div>
              <div style={{ position: "relative" }}>
                <input
                  type={showPass ? "text" : "password"} value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{ ...inputStyle(focusedField === "password"), paddingRight: "36px" }}
                  onFocus={() => setFocusedField("password")} onBlur={() => setFocusedField(null)}
                />
                <button
                  type="button" onClick={() => setShowPass(v => !v)}
                  style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: t.muted, display: "flex" }}
                >
                  {showPass ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              </div>
            </div>

            <div style={{ marginBottom: "18px" }}>
              <div style={{ fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "10px" }}>
                Pages accessibles
                <span style={{ marginLeft: "6px", fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>
                  ({permissions.length} sélectionnée{permissions.length !== 1 ? "s" : ""})
                </span>
              </div>
              <PermissionCheckboxList selected={permissions} onChange={setPermissions} t={t} />
            </div>

            {error && (
              <div style={{ marginBottom: "12px", padding: "8px 12px", borderRadius: "6px", border: "1px solid #fecaca", background: "rgba(220,38,38,0.05)", display: "flex", alignItems: "center", gap: "8px" }}>
                <AlertCircle size={13} color="#dc2626" />
                <span style={{ fontSize: "11px", color: "#dc2626" }}>{error}</span>
              </div>
            )}

            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button" onClick={() => { setOpen(false); reset(); }}
                style={{ flex: 1, height: "36px", borderRadius: "6px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}
              >
                Annuler
              </button>
              <button
                type="submit" disabled={submitting}
                style={{ flex: 2, height: "36px", borderRadius: "6px", border: "none", background: t.text, color: t.bg, fontSize: "12px", fontWeight: 700, cursor: submitting ? "not-allowed" : "pointer", fontFamily: "inherit", opacity: submitting ? 0.6 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "7px" }}
              >
                {submitting ? <><Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} /> Création…</> : <><Check size={12} /> Créer l'employé</>}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function EmployeeCard({ employee, onUpdated, onDeleted, t }: {
  employee: Employee;
  onUpdated: (emp: Employee) => void;
  onDeleted: (id: number) => void;
  t: any;
}) {
  const [expanded, setExpanded]   = useState(false);
  const [editing,  setEditing]    = useState(false);
  const [deleting, setDeleting]   = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [saving,   setSaving]     = useState(false);
  const [error,    setError]      = useState<string | null>(null);

  const [editPerms, setEditPerms] = useState<string[]>(employee.permissions);

  async function handleSavePermissions() {
    setSaving(true); setError(null);
    try {
      const res = await api.patch<{ success: boolean; data: Employee }>(
        `/api/employees/${employee.id}/permissions`, { permissions: editPerms }
      );
      onUpdated(res.data);
      setEditing(false);
    } catch (err: any) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await api.delete(`/api/employees/${employee.id}`);
      onDeleted(employee.id);
    } catch {
      setDeleting(false);
    }
  }

  const initials = `${employee.firstName[0]}${employee.lastName[0]}`.toUpperCase();

  return (
    <div style={{ border: `1px solid ${t.line}`, borderRadius: "8px", background: t.surface, overflow: "hidden", marginBottom: "8px" }}>
      <div style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: "12px" }}>
        <div style={{
          width: "38px", height: "38px", borderRadius: "8px", flexShrink: 0,
          background: t.text, color: t.bg,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "13px", fontWeight: 700,
        }}>
          {initials}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: "13px", fontWeight: 700, color: t.text }}>
            {employee.firstName} {employee.lastName}
          </div>
          <div style={{ fontSize: "11px", color: t.muted }}>{employee.email}</div>
        </div>

        <div style={{ display: "flex", gap: "4px", flexWrap: "wrap", flex: 1, minWidth: 0, justifyContent: "flex-end" }}>
          {employee.permissions.length === 0 ? (
            <span style={{ fontSize: "10px", color: t.muted, fontStyle: "italic" }}>Aucun accès</span>
          ) : employee.permissions.slice(0, 3).map(p => <PermissionBadge key={p} pageKey={p} />)}
          {employee.permissions.length > 3 && (
            <span style={{ fontSize: "10px", color: t.muted, alignSelf: "center" }}>
              +{employee.permissions.length - 3}
            </span>
          )}
        </div>

        <div style={{ display: "flex", gap: "4px", flexShrink: 0 }}>
          <button
            onClick={() => { setExpanded(v => !v); if (!expanded) setEditing(false); }}
            style={{ width: "30px", height: "30px", borderRadius: "6px", border: `1px solid ${t.line}`, background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: t.muted }}
          >
            {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
          <button
            onClick={() => setConfirmDel(true)}
            style={{ width: "30px", height: "30px", borderRadius: "6px", border: "1px solid #fecaca", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#dc2626" }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#fee2e2"}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
          >
            <Trash2 size={11} />
          </button>
        </div>
      </div>

      {confirmDel && (
        <div style={{ padding: "12px 16px", borderTop: `1px solid #fecaca`, background: "rgba(220,38,38,0.04)", display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ flex: 1, fontSize: "12px", color: "#dc2626", fontWeight: 600 }}>Supprimer cet employé ?</span>
          <button onClick={() => setConfirmDel(false)} style={{ height: "28px", padding: "0 10px", borderRadius: "4px", border: "1px solid #fecaca", background: "transparent", color: "#dc2626", fontSize: "11px", cursor: "pointer" }}>Annuler</button>
          <button onClick={handleDelete} disabled={deleting} style={{ height: "28px", padding: "0 10px", borderRadius: "4px", border: "none", background: "#dc2626", color: "#fff", fontSize: "11px", fontWeight: 700, cursor: deleting ? "not-allowed" : "pointer", opacity: deleting ? 0.6 : 1 }}>
            {deleting ? "…" : "Confirmer"}
          </button>
        </div>
      )}

      {expanded && (
        <div style={{ borderTop: `1px solid ${t.line}`, padding: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
            <div style={{ fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.07em" }}>
              Permissions ({editing ? editPerms.length : employee.permissions.length})
            </div>
            {!editing ? (
              <button
                onClick={() => { setEditPerms(employee.permissions); setEditing(true); }}
                style={{ display: "flex", alignItems: "center", gap: "5px", height: "26px", padding: "0 10px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "11px", cursor: "pointer", fontFamily: "inherit" }}
              >
                <Edit2 size={11} /> Modifier
              </button>
            ) : (
              <div style={{ display: "flex", gap: "6px" }}>
                <button
                  onClick={() => { setEditing(false); setError(null); }}
                  style={{ height: "26px", padding: "0 10px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "11px", cursor: "pointer" }}
                >
                  Annuler
                </button>
                <button
                  onClick={handleSavePermissions} disabled={saving}
                  style={{ display: "flex", alignItems: "center", gap: "5px", height: "26px", padding: "0 10px", borderRadius: "4px", border: "none", background: t.text, color: t.bg, fontSize: "11px", fontWeight: 700, cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.6 : 1 }}
                >
                  {saving ? <Loader2 size={11} style={{ animation: "spin 1s linear infinite" }} /> : <Check size={11} />}
                  Enregistrer
                </button>
              </div>
            )}
          </div>

          {editing ? (
            <>
              <PermissionCheckboxList selected={editPerms} onChange={setEditPerms} t={t} />
              {error && (
                <div style={{ marginTop: "10px", padding: "8px 12px", borderRadius: "6px", border: "1px solid #fecaca", background: "rgba(220,38,38,0.05)", fontSize: "11px", color: "#dc2626" }}>
                  {error}
                </div>
              )}
            </>
          ) : (
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {employee.permissions.length === 0 ? (
                <div style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${t.line}`, background: t.bg }}>
                  <ShieldOff size={13} color={t.muted} />
                  <span style={{ fontSize: "12px", color: t.muted }}>Aucune permission accordée</span>
                </div>
              ) : (
                employee.permissions.map(p => <PermissionBadge key={p} pageKey={p} />)
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function TeamPage() {
  const { t } = useTheme();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState<string | null>(null);

  const fetchEmployees = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const res = await api.get<{ success: boolean; data: Employee[] }>("/api/employees");
      setEmployees(res.data ?? []);
    } catch {
      setError("Impossible de charger les employés.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);

  return (
    <>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      <div style={{ display: "flex", flexDirection: "column", height: "100%", fontFamily: "inherit" }}>
        <div style={{ marginBottom: "20px", paddingBottom: "20px", borderBottom: `1px solid ${t.line}`, flexShrink: 0, display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div>
            <p style={{ margin: "0 0 2px", fontSize: "10px", fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: t.muted }}>Administration</p>
            <h1 style={{ margin: 0, fontSize: "26px", fontWeight: 800, color: t.text, letterSpacing: "-0.04em", lineHeight: 1, display: "flex", alignItems: "center", gap: "12px" }}>
              Équipe
              <span style={{ fontSize: "13px", fontWeight: 500, color: t.muted, letterSpacing: 0 }}>
                {!loading && `${employees.length} employé${employees.length !== 1 ? "s" : ""}`}
              </span>
            </h1>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              onClick={fetchEmployees}
              style={{ height: "30px", padding: "0 12px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "11px", cursor: "pointer", fontFamily: "inherit" }}
            >
              Actualiser
            </button>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: "auto" }}>
          <CreateEmployeeForm
            onCreated={emp => setEmployees(prev => [emp, ...prev])}
            t={t}
          />

          {loading ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "40px" }}>
              <Loader2 size={24} color={t.muted} style={{ animation: "spin 1s linear infinite" }} />
            </div>
          ) : error ? (
            <div style={{ padding: "14px", background: "rgba(220,38,38,0.05)", border: "1px solid #fecaca", borderRadius: "6px", display: "flex", gap: "10px", alignItems: "center" }}>
              <AlertCircle size={14} color="#dc2626" />
              <p style={{ margin: 0, fontSize: "12px", color: "#dc2626" }}>{error}</p>
            </div>
          ) : employees.length === 0 ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "60px 20px", gap: "12px" }}>
              <div style={{ width: "52px", height: "52px", borderRadius: "12px", border: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0.3 }}>
                <UserCog size={24} color={t.muted} />
              </div>
              <p style={{ margin: 0, fontSize: "13px", fontWeight: 700, color: t.text }}>Aucun employé</p>
              <p style={{ margin: 0, fontSize: "12px", color: t.muted }}>Ajoutez des membres d'équipe et configurez leurs accès.</p>
            </div>
          ) : (
            <div>
              {employees.map(emp => (
                <EmployeeCard
                  key={emp.id}
                  employee={emp}
                  onUpdated={updated => setEmployees(prev => prev.map(e => e.id === updated.id ? updated : e))}
                  onDeleted={id => setEmployees(prev => prev.filter(e => e.id !== id))}
                  t={t}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}