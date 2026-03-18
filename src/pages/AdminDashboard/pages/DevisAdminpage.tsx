import { useState, useEffect, useCallback } from "react";
import { useTheme } from "../../../context/ThemeContext";
import { api } from "../../../services/api";
import {
    Package, Loader2, AlertCircle, ChevronRight,
    ChevronLeft, RotateCcw, MapPin, Calendar,
    Trash2, X,
} from "lucide-react";

// ── Types ─────────────────────────────────────────────────────────────────────
type DevisStatus = "pending" | "processing" | "sent" | "rejected";

interface DevisItem {
    productId: number;
    title: string;
    price: number;
    quantity: number;
    images?: string[];
}

interface DevisDelivery {
    zone: string;
    autreDept?: string;
    date: string;
    type: "ECO" | "PREMIUM";
    ecoSlot?: "am" | "pm";
    heurePremium?: string;
    suppSamedi?: boolean;
    suppDimanche?: boolean;
    marche?: boolean;
    ascenseur?: boolean;
    accesPlat?: boolean;
    ascenseurDims?: string;
    lieuNom?: string;
    lieuAdresse1?: string;
    lieuAdresse2?: string;
    lieuCP?: string;
    lieuVille?: string;
    lieuContact?: string;
    lieuTelFixe?: string;
    lieuTelPortable?: string;
    installationPar?: string;
}

interface DevisPickup {
    date: string;
    type: "ECO" | "PREMIUM";
    ecoSlot?: "am" | "pm";
    heurePremium?: string;
    suppSamedi?: boolean;
    suppDimanche?: boolean;
}

interface Devis {
    id: number;
    userId: number;
    items: DevisItem[];
    message: string | null;
    status: DevisStatus;
    adminNote: string | null;
    totalFinal: number | null;
    dateEvenement: string | null;
    nombreJours: number | null;
    delivery: DevisDelivery | null;
    pickup: DevisPickup | null;
    codePromo: string | null;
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

// ── Helpers ───────────────────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const API_URL = (import.meta as any).env?.VITE_API_URL ?? "";

function imgUrl(src?: string) {
    if (!src) return undefined;
    if (src.startsWith("http") || src.startsWith("blob:") || src.startsWith("data:")) return src;
    return `${API_URL}${src}`;
}

function fmtPrice(p: number | null | undefined) {
    if (p == null || isNaN(Number(p))) return "—";
    return `${Number(p).toFixed(2)} €`;
}

function fmtDateShort(s: string) {
    return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(s));
}

function fmtDateFull(s: string) {
    return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(s));
}

function fmtDay(s?: string | null) {
    if (!s) return "—";
    try { return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(s)); }
    catch { return s; }
}

function zoneLabel(d: DevisDelivery) {
    if (d.zone === "paris") return "Paris-RP";
    if (d.zone === "oise") return "Oise";
    if (d.zone === "enlevement") return "Enlèvement (95)";
    return d.autreDept ? `Dépt. ${d.autreDept}` : "Autre dépt.";
}

function slotLabel(type: "ECO" | "PREMIUM", slot?: string, heure?: string) {
    if (type === "ECO") return slot === "am" ? "09h–13h" : "13h–18h";
    return heure ? `${heure}h00` : "—";
}

// ── Pill tag ──────────────────────────────────────────────────────────────────
function Pill({ children, color = "#e5e5e5", textColor = "#555" }: { children: React.ReactNode; color?: string; textColor?: string }) {
    return (
        <span style={{ display: "inline-flex", alignItems: "center", padding: "2px 8px", borderRadius: "99px", background: color, color: textColor, fontSize: "10px", fontWeight: 600, letterSpacing: "0.03em", whiteSpace: "nowrap" }}>
            {children}
        </span>
    );
}

// ── Product thumbnail ─────────────────────────────────────────────────────────
function Thumb({ src, size = 40 }: { src?: string; size?: number }) {
    const { t } = useTheme();
    const [err, setErr] = useState(false);
    const r = imgUrl(src);
    if (!r || err) return (
        <div style={{ width: size, height: size, borderRadius: "6px", background: t.bg2, border: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Package size={Math.round(size * 0.38)} color={t.muted} />
        </div>
    );
    return <img src={r} onError={() => setErr(true)} style={{ width: size, height: size, borderRadius: "6px", objectFit: "cover", border: `1px solid ${t.line}`, flexShrink: 0, display: "block" }} />;
}

// ── Detail drawer content ─────────────────────────────────────────────────────
function DevisDrawer({
    devis,
    onClose,
    onRefresh,
}: {
    devis: Devis;
    onClose: () => void;
    onRefresh: () => void;
}) {
    const { t } = useTheme();
    const totalProduits = devis.items.reduce((s, i) => s + (i.price ?? 0) * i.quantity, 0);

    const [finalStr, setFinalStr] = useState(devis.totalFinal != null ? String(devis.totalFinal) : "");
    const [adminNote, setAdminNote] = useState(devis.adminNote ?? "");
    const [saving, setSaving] = useState(false);
    const [savedOk, setSavedOk] = useState(false);

    const handleSave = async () => {
        setSaving(true);
        const parsed = finalStr.trim() === "" ? null : parseFloat(finalStr.replace(",", "."));
        try {
            await api.patch(`/api/devis/${devis.id}/status`, {
                status: devis.status,
                adminNote: adminNote.trim() || null,
                totalFinal: parsed,
            });
            setSavedOk(true);
            setTimeout(() => setSavedOk(false), 2500);
            onRefresh();
        } finally {
            setSaving(false);
        }
    };

    const sep = { borderTop: `1px solid ${t.line}`, paddingTop: "18px", marginTop: "18px" } as React.CSSProperties;

    const label = (txt: string) => (
        <div style={{ fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase" as const, letterSpacing: "0.07em", marginBottom: "4px" }}>{txt}</div>
    );

    const val = (txt?: string | null) => txt ? (
        <div style={{ fontSize: "13px", color: t.text, marginBottom: "12px" }}>{txt}</div>
    ) : null;

    return (
        <div style={{ height: "100%", display: "flex", flexDirection: "column", background: t.surface }}>
            {/* Drawer header */}
            <div style={{ padding: "14px 18px", borderBottom: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
                <div>
                    <div style={{ fontSize: "15px", fontWeight: 700, color: t.text, letterSpacing: "-0.01em" }}>
                        Demande <span style={{ color: t.muted, fontWeight: 400 }}>#{devis.id}</span>
                    </div>
                    <div style={{ fontSize: "11px", color: t.muted, marginTop: "2px" }}>{fmtDateFull(devis.createdAt)}</div>
                </div>
                <button onClick={onClose} style={{ width: "28px", height: "28px", borderRadius: "6px", border: `1px solid ${t.line}`, background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: t.muted }}>
                    <X size={14} />
                </button>
            </div>

            {/* Scrollable body */}
            <div className="admin-drawer-scroll" style={{ flex: 1, overflowY: "auto", padding: "18px" }}>

                {/* Client */}
                <div style={{ marginBottom: "18px", padding: "14px", background: t.bg, borderRadius: "10px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                        <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: t.bg2, border: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", fontWeight: 700, color: t.text, flexShrink: 0 }}>
                            {(devis.firstName?.[0] ?? "?").toUpperCase()}
                        </div>
                        <div>
                            <div style={{ fontSize: "13px", fontWeight: 700, color: t.text }}>{devis.firstName} {devis.lastName}</div>
                            <div style={{ fontSize: "11px", color: t.muted }}>{devis.email}</div>
                        </div>
                    </div>
                    <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
                        {devis.phone && <div style={{ fontSize: "11px", color: t.muted }}>{devis.phone}</div>}
                        {devis.country && <div style={{ fontSize: "11px", color: t.muted }}>{devis.country}</div>}
                        {devis.address && <div style={{ fontSize: "11px", color: t.muted }}>{devis.address}</div>}
                    </div>
                </div>

                {/* Articles */}
                <div style={sep}>
                    {label("Articles")}
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "12px" }}>
                        {devis.items.map((item, idx) => (
                            <div key={idx} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <Thumb src={item.images?.[0]} size={38} />
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontSize: "12px", fontWeight: 600, color: t.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</div>
                                    <div style={{ fontSize: "11px", color: t.muted }}>{item.quantity} × {fmtPrice(item.price)}</div>
                                </div>
                                <div style={{ fontSize: "12px", fontWeight: 700, color: t.text, flexShrink: 0 }}>{fmtPrice(item.price * item.quantity)}</div>
                            </div>
                        ))}
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderTop: `1px dashed ${t.line}` }}>
                        <span style={{ fontSize: "11px", color: t.muted }}>Total estimé des produits</span>
                        <span style={{ fontSize: "12px", fontWeight: 600, color: t.text }}>{fmtPrice(totalProduits)}</span>
                    </div>
                    {devis.totalFinal != null && (
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderTop: `2px solid ${t.text}`, marginTop: "4px" }}>
                            <span style={{ fontSize: "13px", fontWeight: 800, color: t.text }}>Total final</span>
                            <span style={{ fontSize: "18px", fontWeight: 800, color: t.text }}>{fmtPrice(devis.totalFinal)}</span>
                        </div>
                    )}
                </div>

                {/* Événement */}
                {(devis.dateEvenement || devis.nombreJours) && (
                    <div style={sep}>
                        {label("Événement")}
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                            {devis.dateEvenement && (
                                <div>
                                    <div style={{ fontSize: "10px", color: t.muted, marginBottom: "2px" }}>Date</div>
                                    <div style={{ fontSize: "12px", color: t.text, fontWeight: 500 }}>{fmtDay(devis.dateEvenement)}</div>
                                </div>
                            )}
                            {devis.nombreJours != null && (
                                <div>
                                    <div style={{ fontSize: "10px", color: t.muted, marginBottom: "2px" }}>Durée</div>
                                    <div style={{ fontSize: "12px", color: t.text, fontWeight: 500 }}>{devis.nombreJours} jour{devis.nombreJours > 1 ? "s" : ""}</div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Livraison */}
                {devis.delivery && (
                    <div style={sep}>
                        {label(`Livraison — ${zoneLabel(devis.delivery)}`)}
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "10px" }}>
                            <div>
                                <div style={{ fontSize: "10px", color: t.muted, marginBottom: "2px" }}>Date</div>
                                <div style={{ fontSize: "12px", color: t.text, fontWeight: 500 }}>{fmtDay(devis.delivery.date)}</div>
                            </div>
                            <div>
                                <div style={{ fontSize: "10px", color: t.muted, marginBottom: "2px" }}>Créneau</div>
                                <div style={{ fontSize: "12px", color: t.text, fontWeight: 500 }}>
                                    {devis.delivery.type === "ECO" ? "Économique" : "Premium"} · {slotLabel(devis.delivery.type, devis.delivery.ecoSlot, devis.delivery.heurePremium)}
                                </div>
                            </div>
                            {devis.delivery.lieuNom && val(devis.delivery.lieuNom)}
                            {devis.delivery.lieuAdresse1 && (
                                <div style={{ gridColumn: "1/-1" }}>
                                    <div style={{ fontSize: "10px", color: t.muted, marginBottom: "2px" }}>Adresse</div>
                                    <div style={{ fontSize: "12px", color: t.text, fontWeight: 500 }}>
                                        {[devis.delivery.lieuAdresse1, devis.delivery.lieuAdresse2, `${devis.delivery.lieuCP ?? ""} ${devis.delivery.lieuVille ?? ""}`.trim()].filter(Boolean).join(", ")}
                                    </div>
                                </div>
                            )}
                            {devis.delivery.lieuContact && (
                                <div>
                                    <div style={{ fontSize: "10px", color: t.muted, marginBottom: "2px" }}>Contact</div>
                                    <div style={{ fontSize: "12px", color: t.text, fontWeight: 500 }}>{devis.delivery.lieuContact}</div>
                                </div>
                            )}
                            {(devis.delivery.lieuTelPortable || devis.delivery.lieuTelFixe) && (
                                <div>
                                    <div style={{ fontSize: "10px", color: t.muted, marginBottom: "2px" }}>Téléphone</div>
                                    <div style={{ fontSize: "12px", color: t.text, fontWeight: 500 }}>{devis.delivery.lieuTelPortable || devis.delivery.lieuTelFixe}</div>
                                </div>
                            )}
                        </div>
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                            {devis.delivery.marche && <Pill color="#f3f4f6" textColor="#374151">+3 marches</Pill>}
                            {devis.delivery.ascenseur && <Pill color="#f3f4f6" textColor="#374151">Ascenseur{devis.delivery.ascenseurDims ? ` ${devis.delivery.ascenseurDims}` : ""}</Pill>}
                            {devis.delivery.accesPlat && <Pill color="#f3f4f6" textColor="#374151">Accès plat</Pill>}
                            {devis.delivery.suppSamedi && <Pill color="#fef3c7" textColor="#92400e">Suppl. samedi</Pill>}
                            {devis.delivery.suppDimanche && <Pill color="#fef3c7" textColor="#92400e">Suppl. dimanche/JF/nuit</Pill>}
                            {devis.delivery.installationPar === "pro" && <Pill color="#dbeafe" textColor="#1e40af">Installation Solutions-Évts</Pill>}
                            {devis.delivery.installationPar === "client" && <Pill color="#f3f4f6" textColor="#374151">Installation client</Pill>}
                        </div>
                    </div>
                )}

                {/* Reprise */}
                {devis.pickup && (
                    <div style={sep}>
                        {label("Reprise du matériel")}
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "8px" }}>
                            <div>
                                <div style={{ fontSize: "10px", color: t.muted, marginBottom: "2px" }}>Date</div>
                                <div style={{ fontSize: "12px", color: t.text, fontWeight: 500 }}>{fmtDay(devis.pickup.date)}</div>
                            </div>
                            <div>
                                <div style={{ fontSize: "10px", color: t.muted, marginBottom: "2px" }}>Créneau</div>
                                <div style={{ fontSize: "12px", color: t.text, fontWeight: 500 }}>
                                    {devis.pickup.type === "ECO" ? "Économique" : "Premium"} · {slotLabel(devis.pickup.type, devis.pickup.ecoSlot, devis.pickup.heurePremium)}
                                </div>
                            </div>
                        </div>
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                            {devis.pickup.suppSamedi && <Pill color="#fef3c7" textColor="#92400e">Suppl. samedi</Pill>}
                            {devis.pickup.suppDimanche && <Pill color="#fef3c7" textColor="#92400e">Suppl. dimanche/JF/nuit</Pill>}
                        </div>
                    </div>
                )}

                {/* Code promo */}
                {devis.codePromo && (
                    <div style={sep}>
                        {label("Code avantage")}
                        <div style={{ display: "inline-flex", alignItems: "center", padding: "4px 10px", background: t.bg, border: `1px solid ${t.line}`, borderRadius: "6px", fontSize: "12px", fontFamily: "monospace", color: t.text, fontWeight: 600 }}>
                            {devis.codePromo}
                        </div>
                    </div>
                )}

                {/* Message client */}
                {devis.message && (
                    <div style={sep}>
                        {label("Message client")}
                        <div style={{ padding: "10px 12px", background: t.bg, borderRadius: "8px", borderLeft: "3px solid #3b82f6" }}>
                            <p style={{ margin: 0, fontSize: "12px", color: t.text, lineHeight: 1.6 }}>{devis.message}</p>
                        </div>
                    </div>
                )}

                {/* ── Admin actions ── */}
                <div style={{ ...sep, borderTopWidth: "2px" }}>
                    {label("Total final")}
                    <div style={{ fontSize: "11px", color: t.muted, marginBottom: "10px" }}>
                        Total estimé des produits : <strong style={{ color: t.text }}>{fmtPrice(totalProduits)}</strong>
                    </div>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "16px" }}>
                        <div style={{ position: "relative", flex: 1 }}>
                            <input
                                type="number" min="0" step="0.01"
                                placeholder={`ex: ${totalProduits.toFixed(2)}`}
                                value={finalStr}
                                onChange={e => setFinalStr(e.target.value)}
                                style={{
                                    width: "100%", height: "38px", padding: "0 32px 0 12px",
                                    fontSize: "13px", border: `1.5px solid ${t.line}`, borderRadius: "8px",
                                    background: t.bg, color: t.text, outline: "none",
                                    boxSizing: "border-box", fontFamily: "inherit",
                                    transition: "border-color .15s",
                                }}
                                onFocus={e => (e.currentTarget.style.borderColor = t.text)}
                                onBlur={e => (e.currentTarget.style.borderColor = t.line)}
                            />
                            <span style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", fontSize: "12px", color: t.muted, pointerEvents: "none" }}>€</span>
                        </div>
                        {finalStr && (
                            <button onClick={() => setFinalStr("")} style={{ height: "38px", padding: "0 10px", borderRadius: "8px", border: `1px solid ${t.line}`, background: "transparent", color: t.text, fontSize: "11px", cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }}>
                                ✕
                            </button>
                        )}
                    </div>

                    {label("Note pour le client")}
                    <textarea
                        value={adminNote}
                        onChange={e => setAdminNote(e.target.value)}
                        placeholder="Message visible par le client…"
                        rows={3}
                        style={{
                            width: "100%", padding: "10px 12px", fontSize: "12px",
                            border: `1.5px solid ${t.line}`, borderRadius: "8px",
                            fontFamily: "inherit", resize: "vertical",
                            color: t.text, background: t.bg, boxSizing: "border-box",
                            outline: "none", marginBottom: "12px", transition: "border-color .15s",
                        }}
                        onFocus={e => (e.currentTarget.style.borderColor = t.text)}
                        onBlur={e => (e.currentTarget.style.borderColor = t.line)}
                    />

                    <button onClick={handleSave} disabled={saving} style={{
                        width: "100%", height: "40px", borderRadius: "8px", border: "none",
                        background: savedOk ? "#16a34a" : t.text, color: t.bg,
                        fontSize: "13px", fontWeight: 700, cursor: saving ? "not-allowed" : "pointer",
                        fontFamily: "inherit", opacity: saving ? 0.6 : 1,
                        transition: "background .25s",
                    }}>
                        {saving ? "Enregistrement…" : savedOk ? "✓ Enregistré" : "Enregistrer"}
                    </button>
                </div>
            </div>
        </div>
    );
}

// ── List card ─────────────────────────────────────────────────────────────────
function DevisCard({ devis, isSelected, onClick, onDelete, t }: {
    devis: Devis; isSelected: boolean;
    onClick: () => void; onDelete: () => void;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    t: any;
}) {
    const [confirmDel, setConfirmDel] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const totalProduits = devis.items.reduce((s, i) => s + (i.price ?? 0) * i.quantity, 0);
    const firstImg = devis.items.find(i => i.images?.[0])?.images?.[0];

    if (confirmDel) {
        return (
            <div style={{ padding: "12px 16px", background: "rgba(220,38,38,0.04)", border: "1px solid #fecaca", borderRadius: "10px", display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{ flex: 1, fontSize: "12px", color: "#dc2626", fontWeight: 600 }}>Supprimer #{devis.id} ?</div>
                <button onClick={() => setConfirmDel(false)} style={{ height: "28px", padding: "0 10px", borderRadius: "6px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "11px", cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: "3px" }}>
                    <X size={10} /> Annuler
                </button>
                <button
                    disabled={deleting}
                    onClick={async () => { setDeleting(true); await api.delete(`/api/devis/${devis.id}`); onDelete(); }}
                    style={{ height: "28px", padding: "0 10px", borderRadius: "6px", border: "none", background: "#dc2626", color: "#fff", fontSize: "11px", fontWeight: 600, cursor: deleting ? "not-allowed" : "pointer", fontFamily: "inherit", opacity: deleting ? 0.6 : 1, display: "flex", alignItems: "center", gap: "3px" }}
                >
                    <Trash2 size={10} />{deleting ? "…" : "OK"}
                </button>
            </div>
        );
    }

    return (
        <div
            onClick={onClick}
            style={{
                padding: "14px 16px", borderRadius: "10px",
                border: `1.5px solid ${isSelected ? t.text : t.line}`,
                background: isSelected ? t.bg2 : t.surface,
                cursor: "pointer", transition: "all .15s",
                position: "relative",
            }}
            onMouseEnter={e => { if (!isSelected) { (e.currentTarget as HTMLElement).style.borderColor = t.muted; (e.currentTarget as HTMLElement).style.background = t.bg; } }}
            onMouseLeave={e => { if (!isSelected) { (e.currentTarget as HTMLElement).style.borderColor = t.line; (e.currentTarget as HTMLElement).style.background = t.surface; } }}
        >
            {/* Top row */}
            <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", marginBottom: "10px" }}>
                {/* Image */}
                <div style={{ width: "44px", height: "44px", borderRadius: "8px", overflow: "hidden", flexShrink: 0, background: t.bg2, border: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {firstImg ? <img src={imgUrl(firstImg)} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" /> : <Package size={18} color={t.muted} />}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "2px" }}>
                        <span style={{ fontSize: "13px", fontWeight: 700, color: t.text }}>
                            {devis.firstName} {devis.lastName}
                        </span>
                        <span style={{ fontSize: "10px", color: t.muted }}>#{devis.id}</span>
                    </div>
                    <div style={{ fontSize: "11px", color: t.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{devis.email}</div>
                </div>

                {/* Delete */}
                <button
                    onClick={e => { e.stopPropagation(); setConfirmDel(true); }}
                    style={{ width: "26px", height: "26px", borderRadius: "6px", border: "1px solid #fecaca", background: "transparent", color: "#dc2626", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "background .12s" }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#fee2e2"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
                >
                    <Trash2 size={11} />
                </button>
            </div>

            {/* Article thumbnails */}
            <div style={{ display: "flex", gap: "4px", marginBottom: "10px", flexWrap: "wrap" }}>
                {devis.items.map((item, idx) => (
                    <div key={idx} style={{ display: "flex", alignItems: "center", gap: "4px", padding: "2px 6px", background: t.bg, borderRadius: "5px", border: `1px solid ${t.line}` }}>
                        <Thumb src={item.images?.[0]} size={16} />
                        <span style={{ fontSize: "10px", color: t.muted, maxWidth: "80px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.quantity}× {item.title}</span>
                    </div>
                ))}
            </div>

            {/* Meta row */}
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "10px" }}>
                {devis.dateEvenement && (
                    <span style={{ fontSize: "10px", color: t.muted, display: "flex", alignItems: "center", gap: "3px" }}>
                        <Calendar size={9} />{fmtDay(devis.dateEvenement)}
                    </span>
                )}
                {devis.delivery && (
                    <span style={{ fontSize: "10px", color: t.muted, display: "flex", alignItems: "center", gap: "3px" }}>
                        <MapPin size={9} />{zoneLabel(devis.delivery)}
                    </span>
                )}
                {devis.pickup && (
                    <span style={{ fontSize: "10px", color: t.muted, display: "flex", alignItems: "center", gap: "3px" }}>
                        <RotateCcw size={9} />{fmtDay(devis.pickup.date)}
                    </span>
                )}
            </div>

            {/* Bottom row: date + total */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "10px", color: t.muted }}>{fmtDateShort(devis.createdAt)}</span>
                <div style={{ textAlign: "right" }}>
                    {devis.totalFinal != null ? (
                        <>
                            <div style={{ fontSize: "14px", fontWeight: 800, color: t.text }}>{fmtPrice(devis.totalFinal)}</div>
                            <div style={{ fontSize: "9px", color: t.muted }}>total final · {fmtPrice(totalProduits)} produits</div>
                        </>
                    ) : (
                        <>
                            <div style={{ fontSize: "13px", fontWeight: 700, color: t.text }}>{fmtPrice(totalProduits)}</div>
                            <div style={{ fontSize: "9px", color: t.muted }}>estimé produits</div>
                        </>
                    )}
                </div>
            </div>

            {/* Open indicator */}
            {isSelected && (
                <div style={{ position: "absolute", top: "12px", right: "12px", width: "6px", height: "6px", borderRadius: "50%", background: t.text }} />
            )}
        </div>
    );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function DevisAdminPage() {
    const { t } = useTheme();
    const [list, setList] = useState<Devis[]>([]);
    const [pagination, setPagination] = useState<Pagination | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    //   const [filter,       setFilter]       = useState<DevisStatus | "all">("all");
    const [filter] = useState<DevisStatus | "all">("all");
    const [page, setPage] = useState(1);
    const PAGE_SIZE = 20;

    const fetchAll = useCallback(async () => {
        setLoading(true); setError(null);
        try {
            const params = new URLSearchParams();
            params.set("pagination[page]", String(page));
            params.set("pagination[pageSize]", String(PAGE_SIZE));
            if (filter !== "all") params.set("filters[status][$eq]", filter);
            const res = await api.get<{ success: boolean; data: Devis[]; pagination: Pagination }>(`/api/devis?${params}`);
            setList(res.data ?? []);
            setPagination(res.pagination ?? null);
        } catch {
            setError("Impossible de charger les demandes.");
        } finally {
            setLoading(false);
        }
    }, [page, filter]);

    useEffect(() => { fetchAll(); }, [fetchAll]);

    const selected = list.find(d => d.id === selectedId) ?? null;
    const isOpen = selected !== null;
    const total = pagination?.total ?? 0;
    const totalPages = pagination?.totalPages ?? 1;

    //   const FILTERS: { value: DevisStatus | "all"; label: string }[] = [
    //     { value: "all", label: "Tous" },
    //     { value: "pending", label: "En attente" },
    //     { value: "processing", label: "En cours" },
    //     { value: "sent", label: "Envoyé" },
    //     { value: "rejected", label: "Rejeté" },
    //   ];

    return (
        <>
            <style>{`
        .admin-drawer-scroll::-webkit-scrollbar { width: 4px; }
        .admin-drawer-scroll::-webkit-scrollbar-track { background: transparent; }
        .admin-drawer-scroll::-webkit-scrollbar-thumb { background: #ddd; border-radius: 99px; }
        .admin-drawer-scroll { scrollbar-width: thin; scrollbar-color: #ddd transparent; }
        .admin-list-scroll::-webkit-scrollbar { display: none; }
        .admin-list-scroll { scrollbar-width: none; -ms-overflow-style: none; }
      `}</style>

            <div style={{ display: "flex", flexDirection: "column", height: "100%", fontFamily: "inherit" }}>

                {/* Header */}
                <div style={{ marginBottom: "16px", flexShrink: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                        <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 700, color: t.text, letterSpacing: "-0.03em" }}>
                            Demandes de devis
                            {!loading && <span style={{ fontSize: "13px", fontWeight: 400, color: t.muted, marginLeft: "8px" }}>{total} au total</span>}
                        </h1>
                        <button onClick={fetchAll} style={{ height: "32px", padding: "0 12px", borderRadius: "7px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}>
                            Actualiser
                        </button>
                    </div>

                    {/* Filter pills */}
                    {/* <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {FILTERS.map(f => (
              <button key={f.value} onClick={() => { setFilter(f.value); setPage(1); setSelectedId(null); }} style={{
                padding: "5px 12px", borderRadius: "99px", border: `1px solid ${filter === f.value ? t.text : t.line}`,
                background: filter === f.value ? t.text : "transparent",
                color: filter === f.value ? t.surface : t.muted,
                fontSize: "11px", fontWeight: filter === f.value ? 600 : 400,
                cursor: "pointer", fontFamily: "inherit", transition: "all .12s",
              }}>
                {f.label}
              </button>
            ))}
          </div> */}
                </div>

                {/* Main split area */}
                {loading ? (
                    <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <div style={{ textAlign: "center" }}>
                            <Loader2 size={28} color={t.muted} style={{ animation: "spin 1s linear infinite", display: "block", margin: "0 auto 10px" }} />
                            <p style={{ fontSize: "12px", color: t.muted, margin: 0 }}>Chargement…</p>
                            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                        </div>
                    </div>
                ) : error ? (
                    <div style={{ padding: "16px", background: "rgba(220,38,38,0.05)", border: "1px solid #fecaca", borderRadius: "10px", display: "flex", gap: "10px", alignItems: "center" }}>
                        <AlertCircle size={16} color="#dc2626" style={{ flexShrink: 0 }} />
                        <p style={{ margin: 0, fontSize: "12px", color: "#dc2626" }}>{error}</p>
                    </div>
                ) : list.length === 0 ? (
                    <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <div style={{ textAlign: "center" }}>
                            <Package size={36} color={t.muted} style={{ margin: "0 auto 12px", display: "block", opacity: 0.3 }} />
                            <p style={{ margin: "0 0 4px", fontSize: "14px", fontWeight: 700, color: t.text }}>Aucune demande</p>
                            <p style={{ margin: 0, fontSize: "12px", color: t.muted }}>Aucune demande ne correspond aux critères</p>
                        </div>
                    </div>
                ) : (
                    <div style={{ flex: 1, display: "flex", gap: "14px", minHeight: 0, overflow: "hidden" }}>

                        {/* List */}
                        <div style={{
                            flex: isOpen ? "0 0 40%" : "0 0 100%",
                            transition: "flex .25s ease",
                            display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden",
                        }}>
                            <div className="admin-list-scroll" style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px", paddingRight: "2px" }}>
                                {list.map(d => (
                                    <DevisCard
                                        key={d.id} devis={d}
                                        isSelected={selectedId === d.id}
                                        onClick={() => setSelectedId(selectedId === d.id ? null : d.id)}
                                        onDelete={() => { setList(prev => prev.filter(x => x.id !== d.id)); if (selectedId === d.id) setSelectedId(null); }}
                                        t={t}
                                    />
                                ))}

                                {/* Pagination inline */}
                                {totalPages > 1 && (
                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", paddingTop: "8px", paddingBottom: "4px" }}>
                                        <button disabled={page === 1} onClick={() => setPage(p => p - 1)} style={{ height: "28px", minWidth: "28px", borderRadius: "6px", border: `1px solid ${t.line}`, background: "transparent", color: page === 1 ? t.muted : t.text, cursor: page === 1 ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                            <ChevronLeft size={13} />
                                        </button>
                                        <span style={{ fontSize: "11px", color: t.muted }}>{page} / {totalPages}</span>
                                        <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} style={{ height: "28px", minWidth: "28px", borderRadius: "6px", border: `1px solid ${t.line}`, background: "transparent", color: page === totalPages ? t.muted : t.text, cursor: page === totalPages ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                            <ChevronRight size={13} />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Drawer */}
                        <div style={{
                            flex: isOpen ? "0 0 60%" : "0 0 0%",
                            transition: "flex .25s ease",
                            overflow: "hidden", opacity: isOpen ? 1 : 0,
                            border: isOpen ? `1px solid ${t.line}` : "none",
                            borderRadius: "12px", minHeight: 0,
                        }}>
                            {selected && (
                                <DevisDrawer
                                    devis={selected}
                                    onClose={() => setSelectedId(null)}
                                    onRefresh={fetchAll}
                                />
                            )}
                        </div>

                        {/* Empty state when nothing selected */}
                        {!isOpen && (
                            <div style={{ display: "none" }} />
                        )}
                    </div>
                )}
            </div>
        </>
    );
}