import { useState, useEffect, useRef, useCallback } from "react";
import { useTheme } from "../../../context/ThemeContext";
import { api } from "../../../services/api";
import { Search, Trash2, ShieldOff, ShieldCheck, X, Check } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface User {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
    country: string | null;
    role: "admin" | "client";
    blocked: boolean;
    createdAt: string;
}

interface Pagination {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
}

type ConfirmAction = "delete" | "block" | "unblock";

// ─── Grid columns definition (single source of truth) ────────────────────────
//   avatar | name | email | phone | country | status | actions
const COLS = "36px 1fr 1fr 120px 90px 70px 72px";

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

// ─── Badge ────────────────────────────────────────────────────────────────────
function Badge({ role, blocked }: { role: string; blocked: boolean }) {
    const { theme, t } = useTheme();
    const isAdmin = role === "admin";
    const dark = theme === "dark";

    const styles = isAdmin
        ? { bg: t.bg2, color: t.muted, border: t.line }
        : blocked
            ? { bg: dark ? "#1f1010" : "#fef2f2", color: dark ? "#f87171" : "#dc2626", border: dark ? "#3d1515" : "#fecaca" }
            : { bg: dark ? "#0d1a12" : "#f0fdf4", color: dark ? "#6ee7a0" : "#16a34a", border: dark ? "#1a3326" : "#bbf7d0" };

    return (
        <span style={{
            display: "inline-flex", alignItems: "center",
            height: "20px", padding: "0 8px", borderRadius: "4px",
            fontSize: "10px", fontWeight: 600, letterSpacing: "0.04em",
            textTransform: "uppercase", whiteSpace: "nowrap",
            background: styles.bg, color: styles.color, border: `1px solid ${styles.border}`,
        }}>
            {isAdmin ? "Admin" : blocked ? "Bloqué" : "Actif"}
        </span>
    );
}

// ─── Avatar ───────────────────────────────────────────────────────────────────
function Avatar({ firstName, lastName }: { firstName: string; lastName: string }) {
    const { t } = useTheme();
    const initials = `${firstName?.[0] ?? ""}${lastName?.[0] ?? ""}`.toUpperCase();
    return (
        <div style={{
            width: "30px", height: "30px", borderRadius: "4px",
            background: t.bg2, border: `1px solid ${t.line}`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "10px", fontWeight: 700, color: t.muted,
            letterSpacing: "0.04em", flexShrink: 0,
        }}>
            {initials}
        </div>
    );
}

// ─── Confirm row ──────────────────────────────────────────────────────────────
function ConfirmRow({ action, user, onConfirm, onCancel, busy, t }: {
    action: ConfirmAction; user: User;
    onConfirm: () => void; onCancel: () => void;
    busy: boolean; t: ReturnType<typeof useTheme>["t"];
}) {
    const isDanger  = action === "delete";
    const accentBg  = isDanger ? "#fef2f2" : "#fffbeb";
    const accentClr = isDanger ? "#dc2626" : "#b45309";
    const accentBdr = isDanger ? "#fecaca" : "#fde68a";

    const message =
        action === "delete"   ? `Supprimer ${user.firstName} ${user.lastName} ? Cette action est irréversible.`
        : action === "block"  ? `Bloquer ${user.firstName} ${user.lastName} ? Il ne pourra plus se connecter.`
        :                       `Débloquer ${user.firstName} ${user.lastName} ?`;

    return (
        <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "0 20px", minHeight: "52px", flexWrap: "wrap", gap: "8px",
            background: accentBg, borderLeft: `3px solid ${accentClr}`,
        }}>
            <span style={{ fontSize: "12px", color: accentClr, fontWeight: 500, flex: 1, minWidth: "160px", padding: "8px 0" }}>{message}</span>
            <div style={{ display: "flex", gap: "6px", flexShrink: 0, padding: "8px 0" }}>
                <button onClick={onCancel} disabled={busy} style={{ display: "flex", alignItems: "center", gap: "5px", height: "28px", padding: "0 12px", borderRadius: "4px", border: `1px solid ${t.line}`, background: t.surface, color: t.muted, fontSize: "12px", fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = t.bg2}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = t.surface}
                >
                    <X size={12} /> Annuler
                </button>
                <button onClick={onConfirm} disabled={busy} style={{ display: "flex", alignItems: "center", gap: "5px", height: "28px", padding: "0 12px", borderRadius: "4px", border: `1px solid ${accentBdr}`, background: accentClr, color: "#fff", fontSize: "12px", fontWeight: 600, cursor: busy ? "not-allowed" : "pointer",  opacity: busy ? 0.6 : 1 }}>
                    <Check size={12} />
                    {action === "delete" ? "Supprimer" : action === "block" ? "Bloquer" : "Débloquer"}
                </button>
            </div>
        </div>
    );
}

// ─── ActionBtn ────────────────────────────────────────────────────────────────
function ActionBtn({ children, title, onClick, disabled, t, variant }: {
    children: React.ReactNode; title: string; onClick: () => void;
    disabled: boolean; t: ReturnType<typeof useTheme>["t"]; variant: "neutral" | "danger";
}) {
    const danger = variant === "danger";
    return (
        <button onClick={onClick} disabled={disabled} title={title} style={{
            width: "28px", height: "28px", borderRadius: "4px",
            border: `1px solid ${danger ? "#fecaca" : t.line}`,
            background: "transparent", color: danger ? "#dc2626" : t.muted,
            cursor: disabled ? "not-allowed" : "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "background 0.1s, color 0.1s", flexShrink: 0,
        }}
            onMouseEnter={e => { if (disabled) return; (e.currentTarget as HTMLElement).style.background = danger ? "#fef2f2" : t.bg2; if (!danger) (e.currentTarget as HTMLElement).style.color = t.text; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "transparent"; (e.currentTarget as HTMLElement).style.color = danger ? "#dc2626" : t.muted; }}
        >
            {children}
        </button>
    );
}

// ─── PageBtn ──────────────────────────────────────────────────────────────────
function PageBtn({ label, disabled, active = false, onClick, t }: {
    label: string; disabled: boolean; active?: boolean;
    onClick: () => void; t: ReturnType<typeof useTheme>["t"];
}) {
    return (
        <button disabled={disabled} onClick={onClick} style={{
            height: "28px", minWidth: "28px", padding: "0 8px",
            fontSize: "12px", fontWeight: active ? 600 : 400,
            border: `1px solid ${active ? t.text : t.line}`, borderRadius: "4px",
            background: active ? t.text : "transparent",
            color: active ? t.surface : disabled ? t.muted : t.text,
            cursor: disabled ? "not-allowed" : "pointer",
            opacity: disabled && !active ? 0.45 : 1,
        }}>
            {label}
        </button>
    );
}

function buildPages(current: number, total: number): (number | "…")[] {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages: (number | "…")[] = [1];
    if (current > 3) pages.push("…");
    for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) pages.push(p);
    if (current < total - 2) pages.push("…");
    pages.push(total);
    return pages;
}

// ─── Mobile User Card ─────────────────────────────────────────────────────────
function MobileUserCard({ u, t, isBusy, isLast, confirm, onRequestAction, onConfirm, onCancelConfirm }: {
    u: User;
    t: ReturnType<typeof useTheme>["t"];
    isBusy: boolean;
    isLast: boolean;
    confirm: { userId: number; action: ConfirmAction } | null;
    onRequestAction: (userId: number, action: ConfirmAction) => void;
    onConfirm: () => void;
    onCancelConfirm: () => void;
}) {
    const isConfirm = confirm?.userId === u.id;

    if (isConfirm) {
        return (
            <div style={{ borderBottom: isLast ? "none" : `1px solid ${t.line}` }}>
                <ConfirmRow action={confirm!.action} user={u} onConfirm={onConfirm} onCancel={onCancelConfirm} busy={isBusy} t={t} />
            </div>
        );
    }

    return (
        <div style={{
            padding: "14px 16px",
            borderBottom: isLast ? "none" : `1px solid ${t.line}`,
            opacity: isBusy ? 0.4 : 1,
            transition: "opacity 0.15s",
        }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
                <Avatar firstName={u.firstName} lastName={u.lastName} />
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
                        <div>
                            <div style={{ fontSize: "13px", fontWeight: 600, color: t.text }}>
                                {u.firstName} {u.lastName}
                            </div>
                            <div style={{ fontSize: "11px", color: t.muted, marginTop: "1px" }}>#{u.id}</div>
                        </div>
                        <Badge role={u.role} blocked={u.blocked} />
                    </div>
                    <div style={{ fontSize: "12px", color: t.muted, marginTop: "6px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {u.email}
                    </div>
                    {(u.phone || u.country) && (
                        <div style={{ display: "flex", gap: "12px", marginTop: "4px" }}>
                            {u.phone && <span style={{ fontSize: "11px", color: t.muted }}>{u.phone}</span>}
                            {u.country && <span style={{ fontSize: "11px", color: t.muted }}>{u.country}</span>}
                        </div>
                    )}
                </div>
            </div>
            {u.role !== "admin" && (
                <div style={{ display: "flex", gap: "8px", marginTop: "12px", paddingTop: "10px", borderTop: `1px solid ${t.line}` }}>
                    <button
                        onClick={() => onRequestAction(u.id, u.blocked ? "unblock" : "block")}
                        disabled={isBusy}
                        style={{
                            flex: 1, height: "34px", borderRadius: "4px",
                            border: `1px solid ${t.line}`, background: t.bg,
                            color: t.muted, fontSize: "12px", fontWeight: 500,
                            cursor: isBusy ? "not-allowed" : "pointer",
                            display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
                            fontFamily: "inherit",
                        }}
                    >
                        {u.blocked ? <ShieldCheck size={13} /> : <ShieldOff size={13} />}
                        {u.blocked ? "Débloquer" : "Bloquer"}
                    </button>
                    <button
                        onClick={() => onRequestAction(u.id, "delete")}
                        disabled={isBusy}
                        style={{
                            flex: 1, height: "34px", borderRadius: "4px",
                            border: "1px solid #fecaca", background: "#fef2f2",
                            color: "#dc2626", fontSize: "12px", fontWeight: 500,
                            cursor: isBusy ? "not-allowed" : "pointer",
                            display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
                            fontFamily: "inherit",
                        }}
                    >
                        <Trash2 size={13} />
                        Supprimer
                    </button>
                </div>
            )}
        </div>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
const PAGE_SIZE = 20;

export default function UsersPage() {
    const { t } = useTheme();
    const isMobile = useIsMobile();

    const [users,      setUsers]      = useState<User[]>([]);
    const [pagination, setPagination] = useState<Pagination | null>(null);
    const [loading,    setLoading]    = useState(true);
    const [page,       setPage]       = useState(1);
    const [search,     setSearch]     = useState("");
    const [inputVal,   setInputVal]   = useState("");
    const [busy,       setBusy]       = useState<number | null>(null);
    const [focused,    setFocused]    = useState(false);
    const [confirm,    setConfirm]    = useState<{ userId: number; action: ConfirmAction } | null>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const load = useCallback(async (p: number, q: string) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                "pagination[page]":     String(p),
                "pagination[pageSize]": String(PAGE_SIZE),
            });
            if (q.trim()) params.set("search", q.trim());
            const res = await api.get<{ data: User[]; pagination: Pagination }>(`/api/users?${params}`);
            setUsers(res.data);
            setPagination(res.pagination);
        } catch { setUsers([]); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { load(page, search); }, [page, search, load]);

    function handleSearchChange(val: string) {
        setInputVal(val);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => { setPage(1); setSearch(val); }, 350);
    }

    function requestAction(userId: number, action: ConfirmAction) {
        setConfirm({ userId, action });
    }

    async function executeAction() {
        if (!confirm) return;
        const { userId, action } = confirm;
        setBusy(userId);
        setConfirm(null);
        try {
            if (action === "delete") {
                await api.delete(`/api/users/${userId}`);
                const np = users.length === 1 && page > 1 ? page - 1 : page;
                setPage(np);
                await load(np, search);
            } else {
                await api.put(`/api/users/${userId}`, { blocked: action === "block" });
                await load(page, search);
            }
        } catch { /**/ }
        finally { setBusy(null); }
    }

    const totalPages = pagination?.totalPages ?? 1;
    const total      = pagination?.total      ?? 0;

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>

            {/* Header */}
            <div style={{
                display: "flex",
                alignItems: isMobile ? "flex-start" : "flex-end",
                flexDirection: isMobile ? "column" : "row",
                justifyContent: "space-between",
                gap: "12px",
            }}>
                <div>
                    <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 700, color: t.text, letterSpacing: "-0.03em" }}>Utilisateurs</h1>
                    <p style={{ margin: "3px 0 0", fontSize: "13px", color: t.muted }}>
                        {loading ? "Chargement…" : `${total} compte${total !== 1 ? "s" : ""}`}
                    </p>
                </div>
                <div style={{ position: "relative", width: isMobile ? "100%" : "auto", flexShrink: 0 }}>
                    <Search size={13} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: t.muted, opacity: 0.6, pointerEvents: "none" }} />
                    <input
                        value={inputVal} onChange={e => handleSearchChange(e.target.value)}
                        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
                        placeholder="Rechercher…"
                        style={{
                            height: "34px", paddingLeft: "32px", paddingRight: "12px",
                            width: isMobile ? "100%" : "240px",
                            boxSizing: "border-box",
                            fontSize: "13px", color: t.text, background: t.surface,
                            border: `1px solid ${focused ? t.muted : t.line}`, borderRadius: "4px",
                            outline: "none", transition: "border-color 0.15s",
                        }}
                    />
                </div>
            </div>

            {/* Table / Cards */}
            <div style={{ background: t.surface, border: `1px solid ${t.line}`, borderRadius: "4px", overflow: "hidden" }}>

                {isMobile ? (
                    /* ── Mobile: card list ── */
                    <>
                        {/* Mobile header */}
                        <div style={{
                            padding: "10px 16px", borderBottom: `1px solid ${t.line}`,
                            background: t.bg, display: "flex", alignItems: "center", justifyContent: "space-between",
                        }}>
                            <span style={{ fontSize: "10px", fontWeight: 700, color: t.muted, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                                Utilisateurs
                            </span>
                            {!loading && (
                                <span style={{ fontSize: "10px", color: t.muted }}>
                                    {total} au total
                                </span>
                            )}
                        </div>

                        {loading ? (
                            <div style={{ padding: "60px 20px", textAlign: "center", fontSize: "13px", color: t.muted }}>Chargement…</div>
                        ) : users.length === 0 ? (
                            <div style={{ padding: "60px 20px", textAlign: "center" }}>
                                <p style={{ margin: 0, fontSize: "14px", fontWeight: 500, color: t.text }}>Aucun utilisateur</p>
                                {search && <p style={{ margin: "4px 0 0", fontSize: "12px", color: t.muted }}>Aucun résultat pour « {search} »</p>}
                            </div>
                        ) : users.map((u, i) => (
                            <MobileUserCard
                                key={u.id}
                                u={u} t={t}
                                isBusy={busy === u.id}
                                isLast={i === users.length - 1}
                                confirm={confirm}
                                onRequestAction={requestAction}
                                onConfirm={executeAction}
                                onCancelConfirm={() => setConfirm(null)}
                            />
                        ))}
                    </>
                ) : (
                    /* ── Desktop: original table ── */
                    <>
                        {/* Header row */}
                        <div style={{ display: "grid", gridTemplateColumns: COLS, padding: "0 20px", height: "36px", alignItems: "center", gap: "10px", borderBottom: `1px solid ${t.line}`, background: t.bg }}>
                            {["", "Nom", "Email", "Téléphone", "Pays", "Statut", ""].map((h, i) => (
                                <span key={i} style={{ fontSize: "10px", fontWeight: 600, color: t.muted, letterSpacing: "0.08em", textTransform: "uppercase", opacity: 0.7 }}>
                                    {h}
                                </span>
                            ))}
                        </div>

                        {/* Body */}
                        {loading ? (
                            <div style={{ padding: "60px 20px", textAlign: "center", fontSize: "13px", color: t.muted }}>Chargement…</div>
                        ) : users.length === 0 ? (
                            <div style={{ padding: "60px 20px", textAlign: "center" }}>
                                <p style={{ margin: 0, fontSize: "14px", fontWeight: 500, color: t.text }}>Aucun utilisateur</p>
                                {search && <p style={{ margin: "4px 0 0", fontSize: "12px", color: t.muted }}>Aucun résultat pour « {search} »</p>}
                            </div>
                        ) : users.map((u, i) => {
                            const isBusy    = busy === u.id;
                            const isLast    = i === users.length - 1;
                            const isConfirm = confirm?.userId === u.id;

                            if (isConfirm) return (
                                <div key={u.id} style={{ borderBottom: isLast ? "none" : `1px solid ${t.line}` }}>
                                    <ConfirmRow action={confirm!.action} user={u} onConfirm={executeAction} onCancel={() => setConfirm(null)} busy={isBusy} t={t} />
                                </div>
                            );

                            return (
                                <div key={u.id}
                                    style={{ display: "grid", gridTemplateColumns: COLS, padding: "0 20px", height: "52px", alignItems: "center", gap: "10px", borderBottom: isLast ? "none" : `1px solid ${t.line}`, opacity: isBusy ? 0.4 : 1, transition: "background 0.1s, opacity 0.15s" }}
                                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = t.bg}
                                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
                                >
                                    <Avatar firstName={u.firstName} lastName={u.lastName} />
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ fontSize: "13px", fontWeight: 500, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                            {u.firstName} {u.lastName}
                                        </div>
                                        <div style={{ fontSize: "11px", color: t.muted, marginTop: "1px" }}>#{u.id}</div>
                                    </div>
                                    <span style={{ fontSize: "12px", color: t.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                        {u.email}
                                    </span>
                                    <span style={{ fontSize: "12px", color: t.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                        {u.phone || "—"}
                                    </span>
                                    <span style={{ fontSize: "12px", color: t.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                        {u.country || "—"}
                                    </span>
                                    <div><Badge role={u.role} blocked={u.blocked} /></div>
                                    <div style={{ display: "flex", gap: "4px", justifyContent: "flex-end" }}>
                                        {u.role !== "admin" && (
                                            <>
                                                <ActionBtn
                                                    title={u.blocked ? "Débloquer" : "Bloquer"}
                                                    onClick={() => requestAction(u.id, u.blocked ? "unblock" : "block")}
                                                    disabled={isBusy} t={t} variant="neutral"
                                                >
                                                    {u.blocked ? <ShieldCheck size={12} /> : <ShieldOff size={12} />}
                                                </ActionBtn>
                                                <ActionBtn
                                                    title="Supprimer"
                                                    onClick={() => requestAction(u.id, "delete")}
                                                    disabled={isBusy} t={t} variant="danger"
                                                >
                                                    <Trash2 size={12} />
                                                </ActionBtn>
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div style={{
                        display: "flex", alignItems: "center",
                        justifyContent: isMobile ? "center" : "space-between",
                        flexWrap: "wrap", gap: "8px",
                        padding: "12px 20px", borderTop: `1px solid ${t.line}`, background: t.bg,
                    }}>
                        {!isMobile && (
                            <span style={{ fontSize: "12px", color: t.muted }}>
                                Page {page} sur {totalPages} · {total} au total
                            </span>
                        )}
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", justifyContent: "center" }}>
                            <PageBtn label="← Préc." disabled={page === 1} onClick={() => setPage(p => p - 1)} t={t} />
                            {!isMobile && buildPages(page, totalPages).map((p, i) =>
                                p === "…"
                                    ? <span key={`e${i}`} style={{ display: "flex", alignItems: "center", padding: "0 4px", fontSize: "12px", color: t.muted }}>…</span>
                                    : <PageBtn key={p} label={String(p)} disabled={p === page} active={p === page} onClick={() => setPage(p as number)} t={t} />
                            )}
                            {isMobile && (
                                <span style={{ display: "flex", alignItems: "center", padding: "0 8px", fontSize: "12px", color: t.muted }}>
                                    {page} / {totalPages}
                                </span>
                            )}
                            <PageBtn label="Suiv. →" disabled={page === totalPages} onClick={() => setPage(p => p + 1)} t={t} />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}