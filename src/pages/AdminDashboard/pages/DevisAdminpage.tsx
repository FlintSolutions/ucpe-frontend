/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useCallback } from "react";
import { useTheme } from "../../../context/ThemeContext";
import { api } from "../../../services/api";
import {
    Package, Loader2, AlertCircle, ChevronRight,
    ChevronLeft, RotateCcw, MapPin, Calendar,
    Trash2, X, Send, Clock, Check, Tag, ArrowLeft,
} from "lucide-react";

type DevisStatus = "pending" | "processing" | "sent" | "rejected";
interface DevisItem { productId: number; title: string; price: number; quantity: number; images?: string[]; }
interface DevisDelivery {
    zone: string; autreDept?: string; date: string; type: "ECO" | "PREMIUM";
    ecoSlot?: "am" | "pm"; heurePremium?: string; suppSamedi?: boolean; suppDimanche?: boolean;
    marche?: boolean; ascenseur?: boolean; accesPlat?: boolean; ascenseurDims?: string;
    lieuNom?: string; lieuAdresse1?: string; lieuAdresse2?: string; lieuCP?: string;
    lieuVille?: string; lieuContact?: string; lieuTelFixe?: string; lieuTelPortable?: string;
    installationPar?: string;
}
interface DevisPickup { date: string; type: "ECO" | "PREMIUM"; ecoSlot?: "am" | "pm"; heurePremium?: string; suppSamedi?: boolean; suppDimanche?: boolean; }
interface Devis {
    id: number; userId: number; items: DevisItem[]; message: string | null;
    status: DevisStatus; adminNote: string | null; totalFinal: number | null;
    dateEvenement: string | null; nombreJours: number | null; delivery: DevisDelivery | null;
    pickup: DevisPickup | null; codePromo: string | null;
    createdAt: string; updatedAt: string;
    firstName?: string; lastName?: string; email?: string; phone?: string; address?: string; country?: string;
}
interface DevisReply { id: number; devis_id: number; subject: string; body: string; totalFinal: number | null; sentAt: string; }
interface Pagination { page: number; pageSize: number; total: number; totalPages: number; }

const API_URL = (import.meta as any).env?.VITE_API_URL ?? "";
function imgUrl(src?: string) {
    if (!src) return undefined;
    if (src.startsWith("http") || src.startsWith("blob:") || src.startsWith("data:")) return src;
    return `${API_URL}${src}`;
}
function fmtPrice(p: number | null | undefined, showTTC = false) {
    if (p == null || isNaN(Number(p))) return "—";
    const ht = Number(p);
    if (showTTC) return `${ht.toFixed(2)} € HT · ${(ht * 1.2).toFixed(2)} € TTC`;
    return `${ht.toFixed(2)} € HT`;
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

function useIsMobile() {
    const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);
    useEffect(() => {
        const handler = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener("resize", handler);
        return () => window.removeEventListener("resize", handler);
    }, []);
    return isMobile;
}

function Pill({ children, color = "#e5e5e5", textColor = "#555" }: { children: React.ReactNode; color?: string; textColor?: string }) {
    return (
        <span style={{ display: "inline-flex", alignItems: "center", padding: "2px 8px", borderRadius: "4px", background: color, color: textColor, fontSize: "10px", fontWeight: 600, letterSpacing: "0.03em", whiteSpace: "nowrap" }}>
            {children}
        </span>
    );
}

function Thumb({ src, size = 40 }: { src?: string; size?: number }) {
    const { t } = useTheme();
    const [err, setErr] = useState(false);
    const r = imgUrl(src);
    if (!r || err) return (
        <div style={{ width: size, height: size, borderRadius: "4px", background: t.bg2, border: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Package size={Math.round(size * 0.38)} color={t.muted} />
        </div>
    );
    return <img src={r} onError={() => setErr(true)} style={{ width: size, height: size, borderRadius: "4px", objectFit: "cover", border: `1px solid ${t.line}`, flexShrink: 0, display: "block" }} />;
}

function ReplyHistory({ replies, t }: { replies: DevisReply[]; t: any }) {
    if (replies.length === 0) return null;
    return (
        <div style={{ borderTop: `1px solid ${t.line}`, marginTop: "18px", paddingTop: "18px" }}>
            <div style={{ fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase" as const, letterSpacing: "0.07em", marginBottom: "10px" }}>
                {replies.length} réponse{replies.length > 1 ? "s" : ""} envoyée{replies.length > 1 ? "s" : ""}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {replies.map(r => (
                    <div key={r.id} style={{ padding: "10px 12px", background: t.bg, border: `1px solid ${t.line}`, borderRadius: "4px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "5px", gap: "8px" }}>
                            <span style={{ fontSize: "11px", fontWeight: 700, color: t.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.subject}</span>
                            <span style={{ fontSize: "9px", color: t.muted, flexShrink: 0, display: "flex", alignItems: "center", gap: "3px" }}>
                                <Clock size={8} />{fmtDateFull(r.sentAt)}
                            </span>
                        </div>
                        {r.totalFinal != null && (
                            <div style={{ fontSize: "10px", color: t.muted, marginBottom: "4px" }}>
                                Total envoyé : <strong style={{ color: t.text }}>{fmtPrice(r.totalFinal, true)}</strong>
                            </div>
                        )}
                        <p style={{ margin: 0, fontSize: "11px", color: t.muted, lineHeight: 1.6, whiteSpace: "pre-wrap", overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical" as any }}>
                            {r.body}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
}

function PricingBlock({ totalProduits, codePromo, promoPercent, totalFinal, t }: {
    totalProduits: number;
    codePromo: string | null;
    promoPercent: number | null;
    totalFinal: number | null;
    t: any;
}) {
    const discountAmount  = promoPercent != null ? (totalProduits * promoPercent) / 100 : null;
    const totalApresPromo = discountAmount != null ? totalProduits - discountAmount : null;

    return (
        <div style={{ marginBottom: "4px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderTop: `1px dashed ${t.line}` }}>
                <span style={{ fontSize: "11px", color: t.muted }}>Total estimé produits</span>
                <span style={{
                    fontSize: "12px", fontWeight: 600,
                    color: discountAmount != null ? t.muted : t.text,
                    textDecoration: discountAmount != null ? "line-through" : "none",
                }}>
                    {fmtPrice(totalProduits, true)}
                </span>
            </div>

            {codePromo && (
                <div style={{
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                    padding: "8px 10px", margin: "3px 0",
                    background: "rgba(22,163,74,0.06)",
                    border: "1px solid rgba(22,163,74,0.18)",
                    borderRadius: "4px",
                }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <Tag size={11} color="#16a34a" />
                        <span style={{ fontSize: "12px", fontWeight: 800, color: "#16a34a", fontFamily: "monospace", letterSpacing: "0.04em" }}>
                            {codePromo}
                        </span>
                        {promoPercent != null
                            ? <span style={{ fontSize: "10px", color: "#16a34a", opacity: 0.8, fontWeight: 600 }}>−{promoPercent}%</span>
                            : <span style={{ fontSize: "10px", color: "#16a34a", opacity: 0.5, fontStyle: "italic" }}>chargement…</span>
                        }
                    </div>
                    {discountAmount != null && (
                        <span style={{ fontSize: "12px", fontWeight: 800, color: "#16a34a" }}>
                            −{discountAmount.toFixed(2)} € HT
                        </span>
                    )}
                </div>
            )}

            {totalApresPromo != null && (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0" }}>
                    <span style={{ fontSize: "12px", fontWeight: 700, color: t.text }}>Après remise</span>
                    <span style={{ fontSize: "13px", fontWeight: 800, color: t.text }}>
                        {fmtPrice(totalApresPromo, true)}
                    </span>
                </div>
            )}

            {totalFinal != null && (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderTop: `2px solid ${t.text}`, marginTop: "6px" }}>
                    <span style={{ fontSize: "13px", fontWeight: 800, color: t.text }}>Total final</span>
                    <span style={{ fontSize: "16px", fontWeight: 800, color: t.text }}>{fmtPrice(totalFinal, true)}</span>
                </div>
            )}
        </div>
    );
}

function DevisDetail({ devis, onClose, onRefresh, isMobile }: { devis: Devis; onClose: () => void; onRefresh: () => void; isMobile: boolean; }) {
    const { t } = useTheme();
    const totalProduits = devis.items.reduce((s, i) => s + (i.price ?? 0) * i.quantity, 0);

    const [promoPercent, setPromoPercent] = useState<number | null>(null);
    useEffect(() => {
        setPromoPercent(null);
        if (!devis.codePromo) return;
        api.get<{ success: boolean; data: { value: number } }>(
            `/api/codepromo/validate?code=${encodeURIComponent(devis.codePromo)}`
        )
            .then(res => setPromoPercent(res.data?.value ?? null))
            .catch(() => setPromoPercent(null));
    }, [devis.codePromo]);

    const discountAmount  = promoPercent != null ? (totalProduits * promoPercent) / 100 : null;
    const totalApresPromo = discountAmount != null ? totalProduits - discountAmount : null;

    const [subject,  setSubject]  = useState(`Devis #${devis.id} — réponse`);
    const [body,     setBody]     = useState("");
    const [finalStr, setFinalStr] = useState(devis.totalFinal != null ? String(devis.totalFinal) : "");
    const [sending,  setSending]  = useState(false);
    const [sentOk,   setSentOk]   = useState(false);
    const [error,    setError]    = useState<string | null>(null);
    const [replies,  setReplies]  = useState<DevisReply[]>([]);
    const [loadingReplies, setLoadingReplies] = useState(true);

    useEffect(() => {
        setLoadingReplies(true);
        api.get<{ success: boolean; data: DevisReply[] }>(`/api/devis/${devis.id}/replies`)
            .then(res => setReplies(res.data ?? []))
            .catch(() => setReplies([]))
            .finally(() => setLoadingReplies(false));
    }, [devis.id]);

    const handleSend = async () => {
        if (!subject.trim() || !body.trim()) { setError("Sujet et message requis."); return; }
        setSending(true); setError(null);
        try {
            const parsed = finalStr.trim() === "" ? null : parseFloat(finalStr.replace(",", "."));
            const res = await api.post<{ success: boolean; data: { replies: DevisReply[] } }>(
                `/api/devis/${devis.id}/reply`, { subject, body, totalFinal: parsed }
            );
            setReplies(res.data.replies ?? []);
            setBody(""); setSentOk(true);
            setTimeout(() => setSentOk(false), 2500);
            onRefresh();
        } catch (e) {
            setError(e instanceof Error ? e.message : "Erreur lors de l'envoi");
        } finally {
            setSending(false);
        }
    };

    const sep = { borderTop: `1px solid ${t.line}`, paddingTop: "18px", marginTop: "18px" } as React.CSSProperties;
    const lbl = (txt: string) => (
        <div style={{ fontSize: "10px", fontWeight: 700, color: t.muted, textTransform: "uppercase" as const, letterSpacing: "0.07em", marginBottom: "6px" }}>{txt}</div>
    );

    const containerStyle: React.CSSProperties = isMobile
        ? { position: "fixed", inset: 0, zIndex: 100, background: t.surface, overflowY: "auto", display: "flex", flexDirection: "column" }
        : { background: t.surface, borderRadius: "4px", border: `1px solid ${t.line}` };

    return (
        <div style={containerStyle} className="dv-scroll">
            <div style={{ padding: isMobile ? "14px 16px" : "14px 18px", borderBottom: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0, position: isMobile ? "sticky" : "static", top: 0, background: t.surface, zIndex: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    {isMobile && (
                        <button onClick={onClose} style={{ width: "32px", height: "32px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: t.text, flexShrink: 0 }}>
                            <ArrowLeft size={15} />
                        </button>
                    )}
                    <div>
                        <div style={{ fontSize: "15px", fontWeight: 700, color: t.text }}>
                            Demande <span style={{ color: t.muted, fontWeight: 400 }}>#{devis.id}</span>
                        </div>
                        <div style={{ fontSize: "11px", color: t.muted, marginTop: "2px" }}>{fmtDateFull(devis.createdAt)}</div>
                    </div>
                </div>
                {!isMobile && (
                    <button onClick={onClose} style={{ width: "28px", height: "28px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: t.muted }}>
                        <X size={14} />
                    </button>
                )}
            </div>

            <div style={{ padding: isMobile ? "16px" : "18px" }}>
                <div style={{ padding: "12px 14px", background: t.bg, borderRadius: "4px", border: `1px solid ${t.line}`, marginBottom: "18px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                        <div style={{ width: "34px", height: "34px", borderRadius: "4px", background: t.bg2, border: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", fontWeight: 700, color: t.text, flexShrink: 0 }}>
                            {(devis.firstName?.[0] ?? "?").toUpperCase()}
                        </div>
                        <div>
                            <div style={{ fontSize: "13px", fontWeight: 700, color: t.text }}>{devis.firstName} {devis.lastName}</div>
                            <div style={{ fontSize: "11px", color: t.muted }}>{devis.email}</div>
                        </div>
                    </div>
                    <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
                        {devis.phone   && <div style={{ fontSize: "11px", color: t.muted }}>{devis.phone}</div>}
                        {devis.country && <div style={{ fontSize: "11px", color: t.muted }}>{devis.country}</div>}
                        {devis.address && <div style={{ fontSize: "11px", color: t.muted }}>{devis.address}</div>}
                    </div>
                </div>

                {lbl("Articles")}
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "10px" }}>
                    {devis.items.map((item, idx) => (
                        <div key={idx} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <Thumb src={item.images?.[0]} size={34} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: "12px", fontWeight: 600, color: t.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</div>
                                <div style={{ fontSize: "11px", color: t.muted }}>{item.quantity} × {fmtPrice(item.price, true)}</div>
                            </div>
                            <div style={{ fontSize: "12px", fontWeight: 700, color: t.text, flexShrink: 0 }}>{fmtPrice(item.price * item.quantity, true)}</div>
                        </div>
                    ))}
                </div>

                <PricingBlock
                    totalProduits={totalProduits}
                    codePromo={devis.codePromo}
                    promoPercent={promoPercent}
                    totalFinal={devis.totalFinal}
                    t={t}
                />

                {(devis.dateEvenement || devis.nombreJours) && (
                    <div style={sep}>
                        {lbl("Événement")}
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                            {devis.dateEvenement && <div><div style={{ fontSize: "10px", color: t.muted, marginBottom: "2px" }}>Date</div><div style={{ fontSize: "12px", color: t.text, fontWeight: 500 }}>{fmtDay(devis.dateEvenement)}</div></div>}
                            {devis.nombreJours != null && <div><div style={{ fontSize: "10px", color: t.muted, marginBottom: "2px" }}>Durée</div><div style={{ fontSize: "12px", color: t.text, fontWeight: 500 }}>{devis.nombreJours} jour{devis.nombreJours > 1 ? "s" : ""}</div></div>}
                        </div>
                    </div>
                )}

                {devis.delivery && (
                    <div style={sep}>
                        {lbl(`Livraison — ${zoneLabel(devis.delivery)}`)}
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "10px" }}>
                            <div><div style={{ fontSize: "10px", color: t.muted, marginBottom: "2px" }}>Date</div><div style={{ fontSize: "12px", color: t.text, fontWeight: 500 }}>{fmtDay(devis.delivery.date)}</div></div>
                            <div><div style={{ fontSize: "10px", color: t.muted, marginBottom: "2px" }}>Créneau</div><div style={{ fontSize: "12px", color: t.text, fontWeight: 500 }}>{devis.delivery.type === "ECO" ? "Économique" : "Premium"} · {slotLabel(devis.delivery.type, devis.delivery.ecoSlot, devis.delivery.heurePremium)}</div></div>
                            {devis.delivery.lieuAdresse1 && (
                                <div style={{ gridColumn: "1/-1" }}>
                                    <div style={{ fontSize: "10px", color: t.muted, marginBottom: "2px" }}>Adresse</div>
                                    <div style={{ fontSize: "12px", color: t.text, fontWeight: 500 }}>
                                        {[devis.delivery.lieuAdresse1, devis.delivery.lieuAdresse2, `${devis.delivery.lieuCP ?? ""} ${devis.delivery.lieuVille ?? ""}`.trim()].filter(Boolean).join(", ")}
                                    </div>
                                </div>
                            )}
                            {devis.delivery.lieuContact && <div><div style={{ fontSize: "10px", color: t.muted, marginBottom: "2px" }}>Contact</div><div style={{ fontSize: "12px", color: t.text, fontWeight: 500 }}>{devis.delivery.lieuContact}</div></div>}
                            {(devis.delivery.lieuTelPortable || devis.delivery.lieuTelFixe) && <div><div style={{ fontSize: "10px", color: t.muted, marginBottom: "2px" }}>Téléphone</div><div style={{ fontSize: "12px", color: t.text, fontWeight: 500 }}>{devis.delivery.lieuTelPortable || devis.delivery.lieuTelFixe}</div></div>}
                        </div>
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                            {devis.delivery.marche       && <Pill color="#f3f4f6" textColor="#374151">+3 marches</Pill>}
                            {devis.delivery.ascenseur    && <Pill color="#f3f4f6" textColor="#374151">Ascenseur{devis.delivery.ascenseurDims ? ` ${devis.delivery.ascenseurDims}` : ""}</Pill>}
                            {devis.delivery.accesPlat    && <Pill color="#f3f4f6" textColor="#374151">Accès plat</Pill>}
                            {devis.delivery.suppSamedi   && <Pill color="#fef3c7" textColor="#92400e">Suppl. samedi</Pill>}
                            {devis.delivery.suppDimanche && <Pill color="#fef3c7" textColor="#92400e">Suppl. dimanche/JF/nuit</Pill>}
                            {devis.delivery.installationPar === "pro"    && <Pill color="#dbeafe" textColor="#1e40af">Installation Solutions-Évts</Pill>}
                            {devis.delivery.installationPar === "client" && <Pill color="#f3f4f6" textColor="#374151">Installation client</Pill>}
                        </div>
                    </div>
                )}

                {devis.pickup && (
                    <div style={sep}>
                        {lbl("Reprise du matériel")}
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "8px" }}>
                            <div><div style={{ fontSize: "10px", color: t.muted, marginBottom: "2px" }}>Date</div><div style={{ fontSize: "12px", color: t.text, fontWeight: 500 }}>{fmtDay(devis.pickup.date)}</div></div>
                            <div><div style={{ fontSize: "10px", color: t.muted, marginBottom: "2px" }}>Créneau</div><div style={{ fontSize: "12px", color: t.text, fontWeight: 500 }}>{devis.pickup.type === "ECO" ? "Économique" : "Premium"} · {slotLabel(devis.pickup.type, devis.pickup.ecoSlot, devis.pickup.heurePremium)}</div></div>
                        </div>
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                            {devis.pickup.suppSamedi   && <Pill color="#fef3c7" textColor="#92400e">Suppl. samedi</Pill>}
                            {devis.pickup.suppDimanche && <Pill color="#fef3c7" textColor="#92400e">Suppl. dimanche/JF/nuit</Pill>}
                        </div>
                    </div>
                )}

                {devis.message && (
                    <div style={sep}>
                        {lbl("Message client")}
                        <div style={{ padding: "10px 12px", background: t.bg, borderRadius: "4px", borderLeft: "3px solid #3b82f6" }}>
                            <p style={{ margin: 0, fontSize: "12px", color: t.text, lineHeight: 1.6 }}>{devis.message}</p>
                        </div>
                    </div>
                )}

                {!loadingReplies && <ReplyHistory replies={replies} t={t} />}

                <div style={{ ...sep, borderTopWidth: "2px" }}>
                    {lbl("Envoyer un email au client")}

                    <div style={{ marginBottom: "12px" }}>
                        <div style={{ fontSize: "10px", color: t.muted, marginBottom: "5px", display: "flex", alignItems: "center", gap: "6px" }}>
                            Total final (optionnel)
                            {totalApresPromo != null && (
                                <span style={{ color: "#16a34a", fontWeight: 700 }}>
                                    — remisé : {totalApresPromo.toFixed(2)} € HT
                                </span>
                            )}
                        </div>
                        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                            <div style={{ position: "relative", flex: 1 }}>
                                <input
                                    type="number" min="0" step="0.01"
                                    placeholder={totalApresPromo != null ? totalApresPromo.toFixed(2) : totalProduits.toFixed(2)}
                                    value={finalStr}
                                    onChange={e => setFinalStr(e.target.value)}
                                    style={{ width: "100%", height: "36px", padding: "0 28px 0 10px", fontSize: "13px", border: `1px solid ${t.line}`, borderRadius: "4px", background: t.bg, color: t.text, outline: "none", boxSizing: "border-box" }}
                                    onFocus={e => (e.currentTarget.style.borderColor = t.text)}
                                    onBlur={e => (e.currentTarget.style.borderColor = t.line)}
                                />
                                <span style={{ position: "absolute", right: "9px", top: "50%", transform: "translateY(-50%)", fontSize: "11px", color: t.muted, pointerEvents: "none" }}>€</span>
                            </div>
                            {finalStr && (
                                <button onClick={() => setFinalStr("")} style={{ height: "36px", padding: "0 10px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "11px", cursor: "pointer" }}>✕</button>
                            )}
                        </div>
                        {finalStr && !isNaN(parseFloat(finalStr)) && (
                            <div style={{ fontSize: "10px", color: t.muted, marginTop: "4px" }}>= {(parseFloat(finalStr) * 1.2).toFixed(2)} € TTC</div>
                        )}
                    </div>

                    <div style={{ marginBottom: "10px" }}>
                        <div style={{ fontSize: "10px", color: t.muted, marginBottom: "5px" }}>Sujet</div>
                        <input type="text" value={subject} onChange={e => setSubject(e.target.value)}
                            style={{ width: "100%", height: "36px", padding: "0 10px", fontSize: "12px", border: `1px solid ${t.line}`, borderRadius: "4px", background: t.bg, color: t.text, outline: "none", boxSizing: "border-box" }}
                            onFocus={e => (e.currentTarget.style.borderColor = t.text)}
                            onBlur={e => (e.currentTarget.style.borderColor = t.line)}
                        />
                    </div>

                    <div style={{ marginBottom: "12px" }}>
                        <div style={{ fontSize: "10px", color: t.muted, marginBottom: "5px" }}>Message</div>
                        <textarea value={body} rows={5} onChange={e => setBody(e.target.value)} placeholder="Votre message…"
                            style={{ width: "100%", padding: "8px 10px", fontSize: "12px", border: `1px solid ${t.line}`, borderRadius: "4px", background: t.bg, color: t.text, outline: "none", boxSizing: "border-box", resize: "vertical", lineHeight: 1.65, fontFamily: "inherit" }}
                            onFocus={e => (e.currentTarget.style.borderColor = t.text)}
                            onBlur={e => (e.currentTarget.style.borderColor = t.line)}
                        />
                    </div>

                    {error && <p style={{ margin: "0 0 10px", fontSize: "11px", color: "#ef4444", fontWeight: 700 }}>{error}</p>}

                    <button onClick={handleSend} disabled={sending} style={{
                        width: "100%", height: "38px", borderRadius: "4px", border: "none",
                        background: sentOk ? "#16a34a" : t.text, color: t.bg,
                        fontSize: "12px", fontWeight: 700, cursor: sending ? "not-allowed" : "pointer",
                        opacity: sending ? 0.6 : 1, fontFamily: "inherit",
                        display: "flex", alignItems: "center", justifyContent: "center", gap: "7px",
                        transition: "background .25s",
                    }}>
                        {sending ? <><Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} /> Envoi…</>
                        : sentOk  ? <><Check size={12} /> Envoyé</>
                        : <><Send size={12} /> Envoyer au client</>}
                    </button>
                </div>
            </div>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
}

function DevisCard({ devis, isSelected, onClick, onDelete, t }: {
    devis: Devis; isSelected: boolean; onClick: () => void; onDelete: () => void; t: any;
}) {
    const [confirmDel, setConfirmDel] = useState(false);
    const [deleting,   setDeleting]   = useState(false);
    const totalProduits = devis.items.reduce((s, i) => s + (i.price ?? 0) * i.quantity, 0);
    const firstImg = devis.items.find(i => i.images?.[0])?.images?.[0];

    const [promoPercent, setPromoPercent] = useState<number | null>(null);
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (!devis.codePromo) { setPromoPercent(null); return; }
        api.get<{ success: boolean; data: { value: number } }>(
            `/api/codepromo/validate?code=${encodeURIComponent(devis.codePromo)}`
        )
            .then(res => setPromoPercent(res.data?.value ?? null))
            .catch(() => setPromoPercent(null));
    }, [devis.codePromo]);

    const discountAmount  = promoPercent != null ? (totalProduits * promoPercent) / 100 : null;
    const totalApresPromo = discountAmount != null ? totalProduits - discountAmount : null;

    if (confirmDel) return (
        <div style={{ padding: "12px 14px", background: "rgba(220,38,38,0.04)", border: "1px solid #fecaca", borderRadius: "4px", display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ flex: 1, fontSize: "12px", color: "#dc2626", fontWeight: 600 }}>Supprimer #{devis.id} ?</div>
            <button onClick={() => setConfirmDel(false)} style={{ height: "28px", padding: "0 10px", borderRadius: "4px", border: `1px solid #fecaca`, background: "transparent", color: "#dc2626", fontSize: "11px", cursor: "pointer" }}>Annuler</button>
            <button disabled={deleting} onClick={async () => { setDeleting(true); await api.delete(`/api/devis/${devis.id}`); onDelete(); }}
                style={{ height: "28px", padding: "0 10px", borderRadius: "4px", border: "none", background: "#dc2626", color: "#fff", fontSize: "11px", fontWeight: 600, cursor: deleting ? "not-allowed" : "pointer", opacity: deleting ? 0.6 : 1 }}>
                {deleting ? "…" : "Confirmer"}
            </button>
        </div>
    );

    return (
        <div onClick={onClick} style={{ padding: "12px 14px", borderRadius: "4px", border: `1px solid ${isSelected ? t.text : t.line}`, background: isSelected ? t.bg2 : t.surface, cursor: "pointer", transition: "all .12s" }}
            onMouseEnter={e => { if (!isSelected) { (e.currentTarget as HTMLElement).style.borderColor = t.muted; (e.currentTarget as HTMLElement).style.background = t.bg; } }}
            onMouseLeave={e => { if (!isSelected) { (e.currentTarget as HTMLElement).style.borderColor = t.line; (e.currentTarget as HTMLElement).style.background = t.surface; } }}>

            <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", marginBottom: "10px" }}>
                <div style={{ width: "40px", height: "40px", borderRadius: "4px", overflow: "hidden", flexShrink: 0, background: t.bg2, border: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {firstImg ? <img src={imgUrl(firstImg)} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" /> : <Package size={16} color={t.muted} />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "2px", flexWrap: "wrap" }}>
                        <span style={{ fontSize: "13px", fontWeight: 700, color: t.text }}>{devis.firstName} {devis.lastName}</span>
                        <span style={{ fontSize: "10px", color: t.muted }}>#{devis.id}</span>
                        {devis.codePromo && (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", padding: "1px 6px", borderRadius: "4px", background: "rgba(22,163,74,0.1)", border: "1px solid rgba(22,163,74,0.2)", fontSize: "9px", fontWeight: 700, color: "#16a34a", letterSpacing: "0.03em", fontFamily: "monospace" }}>
                                <Tag size={8} />{devis.codePromo}{promoPercent != null ? ` −${promoPercent}%` : ""}
                            </span>
                        )}
                    </div>
                    <div style={{ fontSize: "11px", color: t.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{devis.email}</div>
                </div>
                <button onClick={e => { e.stopPropagation(); setConfirmDel(true); }}
                    style={{ width: "26px", height: "26px", borderRadius: "4px", border: "1px solid #fecaca", background: "transparent", color: "#dc2626", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#fee2e2"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}>
                    <Trash2 size={11} />
                </button>
            </div>

            <div style={{ display: "flex", gap: "4px", marginBottom: "8px", flexWrap: "wrap" }}>
                {devis.items.map((item, idx) => (
                    <div key={idx} style={{ display: "flex", alignItems: "center", gap: "4px", padding: "2px 6px", background: t.bg, borderRadius: "4px", border: `1px solid ${t.line}` }}>
                        <Thumb src={item.images?.[0]} size={14} />
                        <span style={{ fontSize: "10px", color: t.muted, maxWidth: "80px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.quantity}× {item.title}</span>
                    </div>
                ))}
            </div>

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "10px" }}>
                {devis.dateEvenement && <span style={{ fontSize: "10px", color: t.muted, display: "flex", alignItems: "center", gap: "3px" }}><Calendar size={9} />{fmtDay(devis.dateEvenement)}</span>}
                {devis.delivery      && <span style={{ fontSize: "10px", color: t.muted, display: "flex", alignItems: "center", gap: "3px" }}><MapPin size={9} />{zoneLabel(devis.delivery)}</span>}
                {devis.pickup        && <span style={{ fontSize: "10px", color: t.muted, display: "flex", alignItems: "center", gap: "3px" }}><RotateCcw size={9} />{fmtDay(devis.pickup.date)}</span>}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "10px", color: t.muted }}>{fmtDateShort(devis.createdAt)}</span>
                <div style={{ textAlign: "right" }}>
                    {devis.totalFinal != null ? (
                        <>
                            <div style={{ fontSize: "13px", fontWeight: 800, color: t.text }}>{fmtPrice(devis.totalFinal, true)}</div>
                            <div style={{ fontSize: "9px", color: t.muted }}>total final</div>
                        </>
                    ) : totalApresPromo != null ? (
                        <>
                            <div style={{ fontSize: "10px", color: t.muted, textDecoration: "line-through" }}>{totalProduits.toFixed(2)} € HT</div>
                            <div style={{ fontSize: "13px", fontWeight: 800, color: "#16a34a" }}>{totalApresPromo.toFixed(2)} € HT</div>
                            <div style={{ fontSize: "9px", color: "#16a34a" }}>après remise</div>
                        </>
                    ) : (
                        <>
                            <div style={{ fontSize: "12px", fontWeight: 700, color: t.text }}>{fmtPrice(totalProduits, true)}</div>
                            <div style={{ fontSize: "9px", color: t.muted }}>estimé produits</div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function DevisAdminPage() {
    const { t } = useTheme();
    const isMobile = useIsMobile();
    const [list,       setList]       = useState<Devis[]>([]);
    const [pagination, setPagination] = useState<Pagination | null>(null);
    const [loading,    setLoading]    = useState(true);
    const [error,      setError]      = useState<string | null>(null);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [page,       setPage]       = useState(1);
    const PAGE_SIZE = 20;

    const fetchAll = useCallback(async () => {
        setLoading(true); setError(null);
        try {
            const params = new URLSearchParams();
            params.set("pagination[page]", String(page));
            params.set("pagination[pageSize]", String(PAGE_SIZE));
            const res = await api.get<{ success: boolean; data: Devis[]; pagination: Pagination }>(`/api/devis?${params}`);
            setList(res.data ?? []);
            setPagination(res.pagination ?? null);
        } catch { setError("Impossible de charger les demandes."); }
        finally { setLoading(false); }
    }, [page]);

    useEffect(() => { fetchAll(); }, [fetchAll]);

    const selected   = list.find(d => d.id === selectedId) ?? null;
    const isOpen     = selected !== null;
    const total      = pagination?.total ?? 0;
    const totalPages = pagination?.totalPages ?? 1;

    const showDetail = isOpen && isMobile;

    return (
        <>
            <style>{`
                .dv-scroll::-webkit-scrollbar { width: 4px; }
                .dv-scroll::-webkit-scrollbar-track { background: transparent; }
                .dv-scroll::-webkit-scrollbar-thumb { background: #ddd; border-radius: 99px; }
                .dv-scroll { scrollbar-width: thin; scrollbar-color: #ddd transparent; }
                @keyframes spin { to { transform: rotate(360deg); } }
                @keyframes fadeUp { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
                @keyframes slideIn { from{opacity:0;transform:translateX(100%)} to{opacity:1;transform:translateX(0)} }
            `}</style>

            <div style={{ display: "flex", flexDirection: "column", height: "100%", fontFamily: "inherit" }}>
                {!showDetail && (
                    <div style={{ marginBottom: "20px", paddingBottom: "20px", borderBottom: `1px solid ${t.line}`, flexShrink: 0, display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
                        <div>
                            <p style={{ margin: "0 0 2px", fontSize: "10px", fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: t.muted }}>Gestion</p>
                            <h1 style={{ margin: 0, fontSize: "26px", fontWeight: 800, color: t.text, letterSpacing: "-0.04em", lineHeight: 1 }}>Devis</h1>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            {!loading && <span style={{ fontSize: "12px", color: t.muted, fontWeight: 600 }}>{total} demande{total !== 1 ? "s" : ""}</span>}
                            <button onClick={fetchAll} style={{ height: "30px", padding: "0 12px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: t.muted, fontSize: "11px", cursor: "pointer", fontFamily: "inherit" }}>Actualiser</button>
                        </div>
                    </div>
                )}

                {loading ? (
                    <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Loader2 size={24} color={t.muted} style={{ animation: "spin 1s linear infinite" }} />
                    </div>
                ) : error ? (
                    <div style={{ padding: "14px", background: "rgba(220,38,38,0.05)", border: "1px solid #fecaca", borderRadius: "4px", display: "flex", gap: "10px", alignItems: "center" }}>
                        <AlertCircle size={14} color="#dc2626" style={{ flexShrink: 0 }} />
                        <p style={{ margin: 0, fontSize: "12px", color: "#dc2626" }}>{error}</p>
                    </div>
                ) : list.length === 0 ? (
                    <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <div style={{ textAlign: "center" }}>
                            <Package size={32} color={t.muted} style={{ margin: "0 auto 10px", display: "block", opacity: 0.25 }} />
                            <p style={{ margin: "0 0 4px", fontSize: "13px", fontWeight: 700, color: t.text }}>Aucune demande</p>
                            <p style={{ margin: 0, fontSize: "12px", color: t.muted }}>Les demandes apparaîtront ici</p>
                        </div>
                    </div>
                ) : isMobile ? (
                    <>
                        {showDetail && selected ? (
                            <div style={{ flex: 1, overflow: "hidden", animation: "slideIn .2s ease" }}>
                                <DevisDetail
                                    devis={selected}
                                    onClose={() => setSelectedId(null)}
                                    onRefresh={fetchAll}
                                    isMobile={true}
                                />
                            </div>
                        ) : (
                            <div className="dv-scroll" style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "6px" }}>
                                {list.map(d => (
                                    <DevisCard key={d.id} devis={d} isSelected={selectedId === d.id}
                                        onClick={() => setSelectedId(d.id)}
                                        onDelete={() => { setList(prev => prev.filter(x => x.id !== d.id)); if (selectedId === d.id) setSelectedId(null); }}
                                        t={t} />
                                ))}
                                {totalPages > 1 && (
                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", padding: "8px 0 4px", flexShrink: 0 }}>
                                        <button disabled={page === 1} onClick={() => setPage(p => p - 1)} style={{ height: "28px", minWidth: "28px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: page === 1 ? t.muted : t.text, cursor: page === 1 ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><ChevronLeft size={13} /></button>
                                        <span style={{ fontSize: "11px", color: t.muted }}>{page} / {totalPages}</span>
                                        <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} style={{ height: "28px", minWidth: "28px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: page === totalPages ? t.muted : t.text, cursor: page === totalPages ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><ChevronRight size={13} /></button>
                                    </div>
                                )}
                            </div>
                        )}
                    </>
                ) : (
                    <div style={{ flex: 1, display: "grid", gridTemplateColumns: isOpen ? "49% 49%" : "100%", gap: isOpen ? "2%" : "0", overflow: "hidden", transition: "grid-template-columns .2s ease" }}>
                        <div className="dv-scroll" style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: "6px", paddingRight: "4px" }}>
                            {list.map(d => (
                                <DevisCard key={d.id} devis={d} isSelected={selectedId === d.id}
                                    onClick={() => setSelectedId(selectedId === d.id ? null : d.id)}
                                    onDelete={() => { setList(prev => prev.filter(x => x.id !== d.id)); if (selectedId === d.id) setSelectedId(null); }}
                                    t={t} />
                            ))}
                            {totalPages > 1 && (
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", padding: "8px 0 4px", flexShrink: 0 }}>
                                    <button disabled={page === 1} onClick={() => setPage(p => p - 1)} style={{ height: "28px", minWidth: "28px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: page === 1 ? t.muted : t.text, cursor: page === 1 ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><ChevronLeft size={13} /></button>
                                    <span style={{ fontSize: "11px", color: t.muted }}>{page} / {totalPages}</span>
                                    <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} style={{ height: "28px", minWidth: "28px", borderRadius: "4px", border: `1px solid ${t.line}`, background: "transparent", color: page === totalPages ? t.muted : t.text, cursor: page === totalPages ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><ChevronRight size={13} /></button>
                                </div>
                            )}
                        </div>
                        {isOpen && selected && (
                            <div className="dv-scroll" style={{ overflowY: "auto", animation: "fadeUp .18s ease" }}>
                                <DevisDetail devis={selected} onClose={() => setSelectedId(null)} onRefresh={fetchAll} isMobile={false} />
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}