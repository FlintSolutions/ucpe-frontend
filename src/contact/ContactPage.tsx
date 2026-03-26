import { useState, useEffect } from "react";
import { useTheme } from "../context/ThemeContext";
import { api } from "../services/api";
// import logoDark from "../assets/logodark.webp";
// import logoLight from "../assets/logolight.webp";
import { Send, Check, AlertCircle, MapPin, Phone, Printer } from "lucide-react";

const MOBILE_BP = 768;

// ✅ Fixed: listens to resize events so layout updates on window resize
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < MOBILE_BP : false
  );

  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < MOBILE_BP);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  return isMobile;
}

function Field({
  label, required, children,
}: { label: string; required?: boolean; children: React.ReactNode }) {
  const { t } = useTheme();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <label style={{
        fontSize: "10px", fontWeight: 700, color: t.muted,
        letterSpacing: "0.14em", textTransform: "uppercase",
      }}>
        {label}{required && <span style={{ color: t.muted, marginLeft: "2px" }}>*</span>}
      </label>
      {children}
    </div>
  );
}

export default function ContactPage() {
  const { t } = useTheme();
  const isMobile = useIsMobile();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [sujet, setSujet] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);

  // const logo = theme === "dark" ? logoDark : logoLight;

  const inp = (fieldName: string): React.CSSProperties => ({
    height: "44px",
    padding: "0 0 12px",
    fontSize: "14px",
    color: t.text,
    background: "transparent",
    border: "none",
    borderBottom: `1px solid ${focused === fieldName ? t.text : t.line}`,
    borderRadius: 0,
    outline: "none",
    fontFamily: "inherit",
    width: "100%",
    boxSizing: "border-box" as const,
    transition: "border-color 0.2s",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const hasContent = (val: string) => /[a-zA-Z0-9\u00C0-\u024F]/.test(val);

    if (!hasContent(name) || !email.trim() || !hasContent(sujet) || !hasContent(message)) {
      setError("Veuillez remplir tous les champs.");
      return;
    }
    setSending(true); setError(null);
    try {
      await api.post("/api/contact", {
        name: name.trim(),
        email: email.trim(),
        sujet: sujet.trim(),
        message: message.trim(),
      });
      setSent(true);
      setName(""); setEmail(""); setSujet(""); setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue.");
    } finally {
      setSending(false);
    }
  }

  const sharedStyles = `
    @keyframes slideIn {
      from { opacity: 0; transform: translateY(20px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    ::placeholder { color: ${t.muted}; opacity: 0.45; }

    .hero-btn-primary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      height: 44px;
      padding: 0 15px;
      border-radius: 5px;
      border: 1px solid ${t.text};
      background: ${t.text};
      color: ${t.surface};
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      cursor: pointer;
      font-family: inherit;
      transition: background 0.2s, color 0.2s;
    }
    .hero-btn-primary:hover {
      background: transparent;
      color: ${t.text};
    }
    .hero-btn-primary:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      background: transparent;
      color: ${t.muted};
      border-color: ${t.line};
    }

    .contact-map iframe {
      width: 100%;
      height: 100%;
      border: 0;
      display: block;
    }
  `;

  const mapIframe = (height: string) => (
    <div className="contact-map" style={{
      borderRadius: "14px",
      overflow: "hidden",
      height,
      border: `1px solid ${t.line}`,
    }}>
      <iframe
        title="Localisation"
        src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2635.5!2d2.2167!3d48.6667!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x47e5dd56c0a9b0a7%3A0x0!2s9-11+All%C3%A9e+des+Devodes%2C+91160+Saulx-les-Chartreux!5e0!3m2!1sfr!2sfr!4v1"
        allowFullScreen
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    </div>
  );

  const mapsLink = (mt = "-24px") => (
    <a
      href="https://maps.app.goo.gl/3PRfCp8ktGbVi6Xn7"
      target="_blank"
      rel="noopener noreferrer"
      style={{
        display: "inline-flex", alignItems: "center", gap: "6px",
        fontSize: "11px", fontWeight: 600, color: t.muted,
        textDecoration: "none", letterSpacing: "0.06em",
        textTransform: "uppercase", marginTop: mt,
        transition: "color 0.15s",
      }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = t.text}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = t.muted}
    >
      Ouvrir dans Google Maps →
    </a>
  );

  const successState = (compact = false) => (
    <div style={{ display: "flex", flexDirection: "column", gap: compact ? "16px" : "20px" }}>
      <div style={{
        width: compact ? "44px" : "48px", height: compact ? "44px" : "48px",
        borderRadius: "50%", border: `1px solid ${t.line}`,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <Check size={compact ? 18 : 20} color={t.text} strokeWidth={1.5} />
      </div>
      <div>
        <p style={{ margin: "0 0 8px", fontSize: compact ? "20px" : "22px", fontWeight: 800, color: t.text, letterSpacing: "-0.03em" }}>
          Message envoyé.
        </p>
        <p style={{ margin: 0, fontSize: compact ? "13px" : "14px", color: t.muted, lineHeight: 1.65 }}>
          Merci pour votre message. Nous reviendrons vers vous dans les plus brefs délais.
        </p>
      </div>
      <button className="hero-btn-primary" onClick={() => setSent(false)}>
        Nouveau message
      </button>
    </div>
  );

  const formFields = (compact = false) => (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: compact ? "28px" : "32px" }}>
      {!compact ? (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
          <Field label="Nom" required>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Nom Prenom"
              style={inp("name")} onFocus={() => setFocused("name")} onBlur={() => setFocused(null)} />
          </Field>
          <Field label="Email" required>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="email@example.com"
              style={inp("email")} onFocus={() => setFocused("email")} onBlur={() => setFocused(null)} />
          </Field>
        </div>
      ) : (
        <>
          <Field label="Nom" required>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Nom Prénom"
              style={inp("name")} onFocus={() => setFocused("name")} onBlur={() => setFocused(null)} />
          </Field>
          <Field label="Email" required>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="email@example.com"
              style={inp("email")} onFocus={() => setFocused("email")} onBlur={() => setFocused(null)} />
          </Field>
        </>
      )}

      <Field label="Sujet" required>
        <input value={sujet} onChange={e => setSujet(e.target.value)} placeholder="Demande de devis, renseignement…"
          style={inp("sujet")} onFocus={() => setFocused("sujet")} onBlur={() => setFocused(null)} />
      </Field>

      <Field label="Message" required>
        <textarea
          value={message} onChange={e => setMessage(e.target.value)}
          placeholder="Décrivez votre projet ou votre demande…"
          rows={5}
          style={{
            padding: "0 0 12px", fontSize: "14px", color: t.text,
            background: "transparent", border: "none",
            borderBottom: `1px solid ${focused === "message" ? t.text : t.line}`,
            borderRadius: 0, outline: "none", fontFamily: "inherit",
            width: "100%", boxSizing: "border-box" as const,
            resize: "none", lineHeight: 1.7, transition: "border-color 0.2s",
          }}
          onFocus={() => setFocused("message")} onBlur={() => setFocused(null)}
        />
      </Field>

      {error && (
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "#ef4444", fontWeight: 500 }}>
          <AlertCircle size={13} /> {error}
        </div>
      )}

      {compact ? (
        // Mobile: full-width button
        <button type="submit" disabled={sending} className="hero-btn-primary" style={{ width: "100%", justifyContent: "center" }}>
          {sending ? "Envoi…" : <><Send size={12} /> Envoyer</>}
        </button>
      ) : (
        // Desktop: inline row with required note
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: "10px", color: t.muted, letterSpacing: "0.06em" }}>* Champs requis</span>
          <button type="submit" disabled={sending} className="hero-btn-primary">
            {sending ? "Envoi…" : <><Send size={12} /> Envoyer</>}
          </button>
        </div>
      )}
    </form>
  );

  return (
    <div style={{ background: t.bg, height: "700px", fontFamily: "inherit" }}>
      <style>{sharedStyles}</style>

      {/* ── DESKTOP ── */}
      {!isMobile ? (
        <div style={{ width: "72.91%", margin: "0 auto", padding: "80px 0 100px" }}>
          <div style={{
            display: "flex", alignItems: "flex-end",
            justifyContent: "space-between",
            marginBottom: "72px",
            animation: "slideIn 0.45s ease both",
          }}>
            <div>
              <h1 style={{
                margin: 0,
                fontSize: "50px",
                fontWeight: 900,
                color: t.text,
                letterSpacing: "-0.04em",
                lineHeight: 1.0,
              }}>
                CONTACTEZ-NOUS.
              </h1>
            </div>
            <p style={{ margin: 0, fontSize: "14px", color: t.muted, lineHeight: 1.75, maxWidth: "300px", textAlign: "right" }}>
              Nos bureaux et nos ateliers nous permettent d'intervenir sur toute la France.
            </p>
          </div>

          <div style={{
            display: "grid",
            gridTemplateColumns: "1.1fr 0.9fr",
            gap: "80px",
            alignItems: "start",
            animation: "slideIn 0.45s ease 0.1s both",
          }}>
            {/* Form */}
            <div>
              {sent ? successState() : formFields()}
            </div>

            {/* Info + Map */}
            <div style={{ display: "flex", flexDirection: "column", gap: "40px" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                    <MapPin size={13} color={t.muted} />
                    <span style={{ fontSize: "10px", fontWeight: 700, color: t.muted, letterSpacing: "0.12em", textTransform: "uppercase" }}>Adresse</span>
                  </div>
                  <p style={{ margin: 0, fontSize: "14px", color: t.text, lineHeight: 1.65 }}>
                    9-11 Allée des Devodes 91160 Saulx-Les-Chartreux
                  </p>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                      <Phone size={13} color={t.muted} />
                      <span style={{ fontSize: "10px", fontWeight: 700, color: t.muted, letterSpacing: "0.12em", textTransform: "uppercase" }}>Mobile</span>
                    </div>
                    <a href="tel:0952366869" style={{ fontSize: "14px", fontWeight: 600, color: t.text, textDecoration: "none", letterSpacing: "0.03em", display: "block", transition: "opacity 0.15s" }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = "0.5"}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = "1"}>
                      09 52 36 68 69
                    </a>
                  </div>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                      <Printer size={13} color={t.muted} />
                      <span style={{ fontSize: "10px", fontWeight: 700, color: t.muted, letterSpacing: "0.12em", textTransform: "uppercase" }}>Fax</span>
                    </div>
                    <span style={{ fontSize: "14px", fontWeight: 600, color: t.text, letterSpacing: "0.03em", display: "block" }}>
                      09 57 36 68 69
                    </span>
                  </div>
                </div>
              </div>

              {mapIframe("260px")}
              {mapsLink()}
            </div>
          </div>
        </div>

      ) : (
        /* ── MOBILE ── */
        <div style={{ padding: "48px 20px 80px", animation: "slideIn 0.4s ease both" }}>

          {/* Header */}
          <div style={{ marginBottom: "40px" }}>
            <h1 style={{ margin: "0 0 14px", fontSize: "32px", fontWeight: 900, color: t.text, letterSpacing: "-0.04em", lineHeight: 1.05 }}>
              CONTACTEZ-NOUS.
            </h1>
            <p style={{ margin: 0, fontSize: "13px", color: t.muted, lineHeight: 1.7 }}>
              Nos bureaux et nos ateliers nous permettent d'intervenir sur toute la France.
            </p>
          </div>

          {/* Contact info card */}
          <div style={{
            background: t.surface, border: `1px solid ${t.line}`,
            borderRadius: "14px", padding: "20px",
            marginBottom: "32px",
            display: "flex", flexDirection: "column", gap: "20px",
          }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "6px" }}>
                <MapPin size={12} color={t.muted} />
                <span style={{ fontSize: "9px", fontWeight: 700, color: t.muted, letterSpacing: "0.12em", textTransform: "uppercase" }}>Adresse</span>
              </div>
              <p style={{ margin: 0, fontSize: "13px", color: t.text, lineHeight: 1.6 }}>
                9-11 Allée des Devodes<br />91160 Saulx-Les-Chartreux
              </p>
            </div>
            <div style={{ height: "1px", background: t.line }} />
            <div style={{ display: "flex", gap: "20px" }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "6px" }}>
                  <Phone size={12} color={t.muted} />
                  <span style={{ fontSize: "9px", fontWeight: 700, color: t.muted, letterSpacing: "0.12em", textTransform: "uppercase" }}>Mobile</span>
                </div>
                {/* ✅ Tap-to-call on mobile */}
                <a href="tel:0952366869" style={{ fontSize: "13px", fontWeight: 600, color: t.text, textDecoration: "none", display: "block" }}>
                  09 52 36 68 69
                </a>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "6px" }}>
                  <Printer size={12} color={t.muted} />
                  <span style={{ fontSize: "9px", fontWeight: 700, color: t.muted, letterSpacing: "0.12em", textTransform: "uppercase" }}>Fax</span>
                </div>
                <span style={{ fontSize: "13px", fontWeight: 600, color: t.text, display: "block" }}>
                  09 57 36 68 69
                </span>
              </div>
            </div>
          </div>

          {/* Map */}
          {mapIframe("200px")}
          <div style={{ marginBottom: "40px", marginTop: "10px" }}>
            {mapsLink("0")}
          </div>

          {/* Form */}
          <div style={{ borderTop: `1px solid ${t.line}`, paddingTop: "40px" }}>
            <p style={{ margin: "0 0 32px", fontSize: "10px", fontWeight: 700, color: t.muted, letterSpacing: "0.18em", textTransform: "uppercase" }}>
              Formulaire
            </p>
            {sent ? successState(true) : formFields(true)}
          </div>
        </div>
      )}
    </div>
  );
}