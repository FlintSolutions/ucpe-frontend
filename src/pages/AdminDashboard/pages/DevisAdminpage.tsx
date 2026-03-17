import { useState, useEffect, useCallback } from "react";
import { useTheme } from "../../../context/ThemeContext";
import { api } from "../../../services/api";
import {
    ChevronRight, ChevronDown, Package, Loader2,
    AlertCircle, Eye, Trash2, CheckCircle2, Clock, AlertTriangle, X,
} from "lucide-react";

type DevisStatus = "pending" | "processing" | "sent" | "rejected";

interface DevisItem {
    productId: number;
    title: string;
    price: number;
    quantity: number;
    images?: string[];
}

interface Devis {
    id: number;
    userId: number;
    items: DevisItem[];
    message: string | null;
    status: DevisStatus;
    adminNote: string | null;
    createdAt: string;
    updatedAt: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    address?: string;
    country?: string;
}

interface Pagination {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const API_URL = (import.meta as any).env?.VITE_API_URL ?? "";

function withBase(src?: string): string | undefined {
    if (!src) return undefined;
    if (src.startsWith("http") || src.startsWith("blob:") || src.startsWith("data:")) return src;
    return `${API_URL}${src}`;
}

function getStatusInfo(status: DevisStatus) {
    const map = {
        pending:    { bg: "#fef3c7", text: "#92400e", label: "En attente", icon: Clock },
        processing: { bg: "#dbeafe", text: "#1e40af", label: "En cours",   icon: AlertTriangle },
        sent:       { bg: "#dcfce7", text: "#166534", label: "Envoyé",     icon: CheckCircle2 },
        rejected:   { bg: "#fee2e2", text: "#991b1b", label: "Rejeté",     icon: AlertCircle },
    };
    return map[status] ?? map.pending;
}

function fmtPrice(p: number | null) {
    return p == null || isNaN(p) ? "—" : `${p.toFixed(2)} €`;
}

function fmtDate(d: string) {
    return new Intl.DateTimeFormat("fr-FR", {
        year: "numeric", month: "long", day: "numeric",
        hour: "2-digit", minute: "2-digit",
    }).format(new Date(d));
}

function Thumb({ src, size = 36 }: { src?: string; size?: number }) {
    const { t } = useTheme();
    const [err, setErr] = useState(false);
    const resolved = withBase(src);
    if (!resolved || err) return (
        <div style={{
            width: size, height: size, borderRadius: "8px",
            background: t.bg2, border: `1px solid ${t.line}`,
            display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}>
            <Package size={Math.round(size * 0.45)} color={t.muted} />
        </div>
    );
    return (
        <img
            src={resolved}
            onError={() => setErr(true)}
            style={{
                width: size, height: size, borderRadius: "8px",
                objectFit: "cover", flexShrink: 0,
                border: `1px solid ${t.line}`, display: "block",
            }}
        />
    );
}

function StatusModal({
    open, devis, onClose, onSubmit, t,
}: {
    open: boolean; devis: Devis | null;
    onClose: () => void;
    onSubmit: (status: DevisStatus, note: string) => Promise<void>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    t: any;
}) {
    const [status, setStatus] = useState<DevisStatus>("pending");
    const [note, setNote] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (devis) { setStatus(devis.status); setNote(devis.adminNote || ""); }
    }, [devis]);

    if (!open || !devis) return null;

    const handleSubmit = async () => {
        setLoading(true);
        try { await onSubmit(status, note); onClose(); }
        finally { setLoading(false); }
    };

    return (
        <>
            <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 999 }} />
            <div style={{
                position: "fixed", top: "50%", left: "50%",
                transform: "translate(-50%,-50%)", zIndex: 1000,
                width: "90%", maxWidth: "480px",
                background: t.surface, borderRadius: "16px",
                padding: "32px", boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
            }}>
                <h2 style={{ margin: "0 0 24px", fontSize: "18px", fontWeight: 700, color: t.text }}>
                    Mettre à jour le statut
                </h2>

                <div style={{ marginBottom: "20px" }}>
                    <label style={{ display: "block", marginBottom: "6px", fontSize: "11px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                        Statut
                    </label>
                    <select value={status} onChange={e => setStatus(e.target.value as DevisStatus)} style={{
                        width: "100%", height: "40px", padding: "0 12px",
                        fontSize: "13px", border: `1px solid ${t.line}`, borderRadius: "8px",
                        fontFamily: "inherit", cursor: "pointer",
                        background: t.surface, color: t.text,
                    }}>
                        <option value="pending">En attente</option>
                        <option value="processing">En cours</option>
                        <option value="sent">Envoyé</option>
                        <option value="rejected">Rejeté</option>
                    </select>
                </div>

                <div style={{ marginBottom: "24px" }}>
                    <label style={{ display: "block", marginBottom: "6px", fontSize: "11px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                        Note admin (optionnel)
                    </label>
                    <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Ajouter une note…" style={{
                        width: "100%", height: "96px", padding: "10px 12px",
                        fontSize: "13px", border: `1px solid ${t.line}`, borderRadius: "8px",
                        fontFamily: "inherit", resize: "none",
                        color: t.text, background: t.surface, boxSizing: "border-box",
                    }} />
                </div>

                <div style={{ display: "flex", gap: "10px" }}>
                    <button onClick={onClose} style={{
                        flex: 1, height: "40px", borderRadius: "8px",
                        border: `1px solid ${t.line}`, background: t.surface,
                        color: t.text, fontSize: "13px", fontWeight: 600,
                        cursor: "pointer", fontFamily: "inherit",
                    }}>Annuler</button>
                    <button onClick={handleSubmit} disabled={loading} style={{
                        flex: 1, height: "40px", borderRadius: "8px",
                        border: "none", background: t.text, color: t.surface,
                        fontSize: "13px", fontWeight: 600,
                        cursor: loading ? "not-allowed" : "pointer",
                        fontFamily: "inherit", opacity: loading ? 0.6 : 1,
                    }}>
                        {loading ? "Mise à jour…" : "Valider"}
                    </button>
                </div>
            </div>
        </>
    );
}

function DevisRow({
    devis, isExpanded, pendingDelete, deleteBusy,
    onToggle, onStatusClick, onAskDelete, onConfirmDelete, onCancelDelete, t,
}: {
    devis: Devis;
    isExpanded: boolean;
    pendingDelete: boolean;
    deleteBusy: boolean;
    onToggle: () => void;
    onStatusClick: () => void;
    onAskDelete: () => void;
    onConfirmDelete: () => void;
    onCancelDelete: () => void;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    t: any;
}) {
    const info = getStatusInfo(devis.status);
    const StatusIcon = info.icon;
    const total = devis.items.reduce((s, i) => s + (i.price ?? 0) * i.quantity, 0);

    return (
        <div style={{ borderBottom: `1px solid ${t.line}` }}>
            {pendingDelete ? (
                <div style={{
                    display: "grid",
                    gridTemplateColumns: "56px 1fr auto",
                    gap: "14px", padding: "14px 16px",
                    alignItems: "center",
                    background: "rgba(220,38,38,0.05)",
                    borderLeft: "3px solid #dc2626",
                }}>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#dc2626" }}>
                        #{devis.id}
                    </div>
                    <div>
                        <div style={{ fontSize: "13px", fontWeight: 700, color: "#dc2626" }}>
                            Supprimer la demande
                        </div>
                        <div style={{ fontSize: "12px", color: "#991b1b", marginTop: "2px" }}>
                            Cette action est irréversible.
                        </div>
                    </div>
                    <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                        <button onClick={onCancelDelete} disabled={deleteBusy} style={{
                            display: "flex", alignItems: "center", gap: "4px",
                            height: "30px", padding: "0 12px", borderRadius: "7px",
                            border: `1px solid ${t.line}`, background: t.surface,
                            color: t.muted, fontSize: "12px",
                            cursor: deleteBusy ? "not-allowed" : "pointer", fontFamily: "inherit",
                        }}>
                            <X size={11} /> Annuler
                        </button>
                        <button onClick={onConfirmDelete} disabled={deleteBusy} style={{
                            display: "flex", alignItems: "center", gap: "4px",
                            height: "30px", padding: "0 12px", borderRadius: "7px",
                            border: "none", background: "#dc2626", color: "#fff",
                            fontSize: "12px", fontWeight: 600,
                            cursor: deleteBusy ? "not-allowed" : "pointer",
                            fontFamily: "inherit", opacity: deleteBusy ? 0.6 : 1,
                        }}>
                            <Trash2 size={11} />
                            {deleteBusy ? "Suppression…" : "Supprimer"}
                        </button>
                    </div>
                </div>
            ) : (
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "56px 1fr auto auto auto auto",
                        gap: "14px", padding: "14px 16px",
                        alignItems: "center",
                        background: isExpanded ? t.bg : "transparent",
                        transition: "background 0.12s",
                    }}
                    onMouseEnter={e => { if (!isExpanded) (e.currentTarget as HTMLElement).style.background = t.bg2; }}
                    onMouseLeave={e => { if (!isExpanded) (e.currentTarget as HTMLElement).style.background = "transparent"; }}
                >
                    <div style={{ fontSize: "13px", fontWeight: 700, color: t.text }}>
                        #{devis.id}
                    </div>

                    <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: "13px", fontWeight: 600, color: t.text }}>
                            {devis.firstName} {devis.lastName}
                        </div>
                        <div style={{ fontSize: "11px", color: t.muted, marginTop: "1px" }}>{devis.email}</div>
                        <div style={{ fontSize: "11px", color: t.muted, marginTop: "1px" }}>{fmtDate(devis.createdAt)}</div>
                    </div>

                    <div style={{ fontSize: "12px", color: t.muted, textAlign: "right", whiteSpace: "nowrap" }}>
                        {devis.items.length} article{devis.items.length > 1 ? "s" : ""}
                    </div>

                    <div style={{ fontSize: "13px", fontWeight: 700, color: t.text, textAlign: "right", whiteSpace: "nowrap" }}>
                        {fmtPrice(total)}
                    </div>

                    <button onClick={onStatusClick} style={{
                        display: "flex", alignItems: "center", gap: "5px",
                        padding: "5px 10px", borderRadius: "6px", border: "none",
                        background: info.bg, color: info.text,
                        fontSize: "10px", fontWeight: 700, cursor: "pointer",
                        fontFamily: "inherit", textTransform: "uppercase", letterSpacing: "0.05em",
                        transition: "opacity 0.12s", whiteSpace: "nowrap",
                    }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = "0.75"}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = "1"}
                    >
                        <StatusIcon size={10} />
                        {info.label}
                    </button>

                    <div style={{ display: "flex", gap: "5px", justifyContent: "flex-end" }}>
                        <button onClick={onToggle} title={isExpanded ? "Réduire" : "Voir les détails"} style={{
                            width: "30px", height: "30px", borderRadius: "6px",
                            border: `1px solid ${t.line}`, background: t.surface,
                            color: t.text, cursor: "pointer",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            transition: "all 0.12s",
                        }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = t.text; (e.currentTarget as HTMLElement).style.background = t.bg2; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = t.line; (e.currentTarget as HTMLElement).style.background = t.surface; }}
                        >
                            {isExpanded ? <ChevronDown size={13} /> : <Eye size={13} />}
                        </button>

                        <button onClick={onAskDelete} title="Supprimer" style={{
                            width: "30px", height: "30px", borderRadius: "6px",
                            border: "1px solid #fecaca", background: "transparent",
                            color: "#dc2626", cursor: "pointer",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            transition: "background 0.12s",
                        }}
                            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#fee2e2"}
                            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
                        >
                            <Trash2 size={13} />
                        </button>
                    </div>
                </div>
            )}

            {isExpanded && !pendingDelete && (
                <div style={{ padding: "20px", background: t.bg }}>
                    <p style={{ margin: "0 0 12px", fontSize: "11px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                        Articles
                    </p>
                    <div style={{ display: "flex", flexDirection: "column", marginBottom: "20px", background: t.surface, border: `1px solid ${t.line}`, borderRadius: "10px", overflow: "hidden" }}>
                        {devis.items.map((item, idx) => (
                            <div key={idx} style={{
                                display: "grid",
                                gridTemplateColumns: "64px 1fr auto",
                                gap: "12px", padding: "12px 16px", alignItems: "center",
                                borderBottom: idx < devis.items.length - 1 ? `1px solid ${t.line}` : "none",
                            }}>
                                <Thumb src={item.images?.[0]} size={56} />
                                <div>
                                    <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: t.text }}>{item.title}</p>
                                    <p style={{ margin: "3px 0 0", fontSize: "12px", color: t.muted }}>
                                        {item.quantity}× {fmtPrice(item.price)}
                                    </p>
                                    <p style={{ margin: "2px 0 0", fontSize: "11px", color: t.muted }}>
                                        ID produit: {item.productId}
                                    </p>
                                </div>
                                <div style={{ textAlign: "right", fontSize: "13px", fontWeight: 700, color: t.text, whiteSpace: "nowrap" }}>
                                    {fmtPrice(item.price * item.quantity)}
                                </div>
                            </div>
                        ))}
                    </div>

                    <p style={{ margin: "0 0 10px", fontSize: "11px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                        Informations client
                    </p>
                    <div style={{ padding: "14px 16px", background: t.surface, border: `1px solid ${t.line}`, borderRadius: "10px", marginBottom: "14px", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "12px" }}>
                        <div>
                            <p style={{ margin: "0 0 2px", fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>Nom</p>
                            <p style={{ margin: 0, fontSize: "13px", color: t.text, fontWeight: 600 }}>{devis.firstName} {devis.lastName}</p>
                            <p style={{ margin: "2px 0 0", fontSize: "12px", color: t.muted }}>{devis.email}</p>
                        </div>
                        {devis.phone && (
                            <div>
                                <p style={{ margin: "0 0 2px", fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>Téléphone</p>
                                <p style={{ margin: 0, fontSize: "13px", color: t.text }}>{devis.phone}</p>
                            </div>
                        )}
                        {devis.address && (
                            <div>
                                <p style={{ margin: "0 0 2px", fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>Adresse</p>
                                <p style={{ margin: 0, fontSize: "13px", color: t.text }}>{devis.address}</p>
                            </div>
                        )}
                        {devis.country && (
                            <div>
                                <p style={{ margin: "0 0 2px", fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>Pays</p>
                                <p style={{ margin: 0, fontSize: "13px", color: t.text }}>{devis.country}</p>
                            </div>
                        )}
                    </div>

                    {devis.message && (
                        <div style={{ padding: "12px 16px", background: t.surface, border: `1px solid ${t.line}`, borderLeft: "3px solid #3b82f6", borderRadius: "10px", marginBottom: "12px" }}>
                            <p style={{ margin: "0 0 5px", fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>Message client</p>
                            <p style={{ margin: 0, fontSize: "13px", color: t.text, lineHeight: 1.6 }}>{devis.message}</p>
                        </div>
                    )}

                    {devis.adminNote && (
                        <div style={{ padding: "12px 16px", background: t.surface, border: `1px solid ${t.line}`, borderLeft: "3px solid #f59e0b", borderRadius: "10px" }}>
                            <p style={{ margin: "0 0 5px", fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>Note administration</p>
                            <p style={{ margin: 0, fontSize: "13px", color: t.text, lineHeight: 1.6 }}>{devis.adminNote}</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function buildPages(cur: number, total: number): (number | "…")[] {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const out: (number | "…")[] = [1];
    if (cur > 3) out.push("…");
    for (let p = Math.max(2, cur - 1); p <= Math.min(total - 1, cur + 1); p++) out.push(p);
    if (cur < total - 2) out.push("…");
    out.push(total);
    return out;
}

function PBtn({ label, disabled, active = false, onClick, t }: {
    label: React.ReactNode; disabled: boolean; active?: boolean;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onClick: () => void; t: any;
}) {
    return (
        <button disabled={disabled} onClick={onClick} style={{
            height: "30px", minWidth: "30px", padding: "0 6px",
            fontSize: "12px", fontWeight: active ? 600 : 400,
            border: `1px solid ${active ? t.text : t.line}`,
            borderRadius: "7px",
            background: active ? t.text : "transparent",
            color: active ? t.surface : disabled ? t.muted : t.text,
            cursor: disabled ? "not-allowed" : "pointer",
            fontFamily: "inherit",
            opacity: disabled && !active ? 0.4 : 1,
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "background 0.1s",
        }}>
            {label}
        </button>
    );
}

interface RowState { pendingDelete: boolean; deleteBusy: boolean; }
const defRow = (): RowState => ({ pendingDelete: false, deleteBusy: false });

export default function DevisAdminPage() {
    const { t } = useTheme();
    const [devisList,    setDevisList]    = useState<Devis[]>([]);
    const [pagination,   setPagination]   = useState<Pagination | null>(null);
    const [loading,      setLoading]      = useState(true);
    const [error,        setError]        = useState<string | null>(null);
    const [expandedId,   setExpandedId]   = useState<number | null>(null);
    const [statusFilter, setStatusFilter] = useState<DevisStatus | "all">("all");
    const [page,         setPage]         = useState(1);
    const [rowStates,    setRowStates]    = useState<Record<number, RowState>>({});
    const [statusModal,  setStatusModal]  = useState<{ open: boolean; devis: Devis | null }>({ open: false, devis: null });

    const PAGE_SIZE = 20;

    function patchRow(id: number, patch: Partial<RowState>) {
        setRowStates(prev => ({ ...prev, [id]: { ...(prev[id] ?? defRow()), ...patch } }));
    }

    const fetchDevis = useCallback(async () => {
        setLoading(true); setError(null);
        try {
            const params = new URLSearchParams();
            params.set("pagination[page]", String(page));
            params.set("pagination[pageSize]", String(PAGE_SIZE));
            if (statusFilter !== "all") params.set("filters[status][$eq]", statusFilter);
            const res = await api.get<{ success: boolean; data: Devis[]; pagination: Pagination }>(
                `/api/devis?${params}`
            );
            const rows = res.data ?? [];
            setDevisList(rows);
            setPagination(res.pagination ?? null);
            setRowStates(prev => {
                const next: Record<number, RowState> = {};
                for (const d of rows) next[d.id] = prev[d.id] ?? defRow();
                return next;
            });
        } catch {
            setError("Impossible de charger les demandes de devis.");
        } finally {
            setLoading(false);
        }
    }, [page, statusFilter]);

    useEffect(() => { fetchDevis(); }, [fetchDevis]);

    const handleStatusUpdate = async (devisId: number, status: DevisStatus, note: string) => {
        await api.patch(`/api/devis/${devisId}/status`, { status, adminNote: note });
        await fetchDevis();
    };

    const handleDelete = async (id: number) => {
        patchRow(id, { deleteBusy: true });
        try {
            await api.delete(`/api/devis/${id}`);
            const np = devisList.length === 1 && page > 1 ? page - 1 : page;
            setPage(np);
            await fetchDevis();
        } catch {
            patchRow(id, { deleteBusy: false, pendingDelete: false });
        }
    };

    const totalPages = pagination?.totalPages ?? 1;
    const total      = pagination?.total ?? 0;

    const STATUS_TABS: { value: DevisStatus | "all"; label: string }[] = [
        { value: "all",        label: "Tous" },
        { value: "pending",    label: "En attente" },
        { value: "processing", label: "En cours" },
        { value: "sent",       label: "Envoyé" },
        { value: "rejected",   label: "Rejeté" },
    ];

    return (
        <div style={{ fontFamily: "inherit" }}>
            <StatusModal
                open={statusModal.open}
                devis={statusModal.devis}
                onClose={() => setStatusModal({ open: false, devis: null })}
                onSubmit={(status, note) => handleStatusUpdate(statusModal.devis!.id, status, note)}
                t={t}
            />

            <div style={{ marginBottom: "24px" }}>
                <h1 style={{ margin: "0 0 4px", fontSize: "22px", fontWeight: 700, color: t.text, letterSpacing: "-0.03em" }}>
                    Demandes de devis
                </h1>
                <p style={{ margin: 0, fontSize: "13px", color: t.muted }}>
                    Gérez toutes les demandes de devis des clients
                </p>
            </div>

            <div style={{ display: "flex", gap: "8px", marginBottom: "20px", flexWrap: "wrap" }}>
                {STATUS_TABS.map(tab => (
                    <button key={tab.value} onClick={() => { setStatusFilter(tab.value); setPage(1); }} style={{
                        padding: "7px 14px", borderRadius: "6px",
                        border: `1px solid ${statusFilter === tab.value ? t.text : t.line}`,
                        background: statusFilter === tab.value ? t.text : "transparent",
                        color: statusFilter === tab.value ? t.surface : t.muted,
                        fontSize: "12px", fontWeight: statusFilter === tab.value ? 600 : 400,
                        cursor: "pointer", fontFamily: "inherit", transition: "all 0.12s",
                    }}>
                        {tab.label}
                    </button>
                ))}
            </div>

            {loading ? (
                <div style={{ padding: "80px 0", textAlign: "center" }}>
                    <Loader2 size={36} color={t.muted} style={{ margin: "0 auto 16px", animation: "spin 1s linear infinite", display: "block" }} />
                    <p style={{ margin: 0, fontSize: "13px", color: t.muted }}>Chargement…</p>
                    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                </div>
            ) : error ? (
                <div style={{
                    padding: "24px", background: "rgba(220,38,38,0.06)",
                    border: "1px solid #fecaca", borderRadius: "12px",
                    display: "flex", alignItems: "center", gap: "14px",
                }}>
                    <AlertCircle size={22} color="#dc2626" style={{ flexShrink: 0 }} />
                    <div>
                        <p style={{ margin: "0 0 6px", fontSize: "13px", fontWeight: 600, color: "#dc2626" }}>{error}</p>
                        <button onClick={fetchDevis} style={{ height: "28px", padding: "0 12px", borderRadius: "7px", border: "1px solid #fecaca", background: "transparent", color: "#dc2626", fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}>
                            Réessayer
                        </button>
                    </div>
                </div>
            ) : devisList.length === 0 ? (
                <div style={{
                    padding: "80px 20px", textAlign: "center",
                    background: t.surface, border: `1px solid ${t.line}`, borderRadius: "12px",
                }}>
                    <Package size={44} color={t.muted} style={{ margin: "0 auto 16px", display: "block" }} />
                    <p style={{ margin: "0 0 6px", fontSize: "15px", fontWeight: 700, color: t.text }}>Aucune demande</p>
                    <p style={{ margin: 0, fontSize: "13px", color: t.muted }}>Aucune demande ne correspond à vos critères</p>
                </div>
            ) : (
                <>
                    <div style={{
                        background: t.surface, border: `1px solid ${t.line}`,
                        borderRadius: "12px", overflow: "hidden", marginBottom: "20px",
                    }}>
                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "56px 1fr auto auto auto auto",
                            gap: "14px", padding: "10px 16px",
                            background: t.bg, borderBottom: `1px solid ${t.line}`,
                            fontSize: "10px", fontWeight: 700, color: t.muted,
                            textTransform: "uppercase", letterSpacing: "0.08em",
                            alignItems: "center",
                        }}>
                            <div>ID</div>
                            <div>Client</div>
                            <div style={{ textAlign: "right" }}>Articles</div>
                            <div style={{ textAlign: "right" }}>Total</div>
                            <div>Statut</div>
                            <div style={{ textAlign: "right" }}>Actions</div>
                        </div>

                        {devisList.map(devis => {
                            const rs = rowStates[devis.id] ?? defRow();
                            return (
                                <DevisRow
                                    key={devis.id}
                                    devis={devis}
                                    isExpanded={expandedId === devis.id}
                                    pendingDelete={rs.pendingDelete}
                                    deleteBusy={rs.deleteBusy}
                                    onToggle={() => setExpandedId(expandedId === devis.id ? null : devis.id)}
                                    onStatusClick={() => setStatusModal({ open: true, devis })}
                                    onAskDelete={() => patchRow(devis.id, { pendingDelete: true })}
                                    onConfirmDelete={() => handleDelete(devis.id)}
                                    onCancelDelete={() => patchRow(devis.id, { pendingDelete: false })}
                                    t={t}
                                />
                            );
                        })}
                    </div>

                    {totalPages > 1 && (
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 0" }}>
                            <span style={{ fontSize: "12px", color: t.muted }}>
                                Page {page} sur {totalPages} · {total} au total
                            </span>
                            <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
                                <PBtn label={<ChevronRight size={13} style={{ transform: "rotate(180deg)" }} />} disabled={page === 1} onClick={() => setPage(p => p - 1)} t={t} />
                                {buildPages(page, totalPages).map((p, i) =>
                                    p === "…"
                                        ? <span key={`e${i}`} style={{ padding: "0 4px", fontSize: "12px", color: t.muted, display: "flex", alignItems: "center" }}>…</span>
                                        : <PBtn key={p} label={String(p)} disabled={p === page} active={p === page} onClick={() => setPage(p as number)} t={t} />
                                )}
                                <PBtn label={<ChevronRight size={13} />} disabled={page === totalPages} onClick={() => setPage(p => p + 1)} t={t} />
                            </div>
                        </div>
                    )}
                </>
            )}

            {!loading && total > 0 && (
                <div style={{
                    marginTop: "20px", padding: "10px 16px",
                    background: t.bg, borderRadius: "8px",
                    fontSize: "12px", color: t.muted, textAlign: "center",
                }}>
                    {total} demande{total !== 1 ? "s" : ""} au total
                </div>
            )}
        </div>
    );
}