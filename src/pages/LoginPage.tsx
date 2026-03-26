import { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import type { AuthUser, RegisterData } from "../context/AuthContext";
import { isNotActivatedError } from "../utils/authErrors";
import { api } from "../services/api";
import Navbar from "../component/Navbar";
import Footer from "../home/Footer";

type Tab = "login" | "register";
type ForgotStep = "email" | "otp" | "newpass" | "done";
type View = "auth" | "forgot" | "activate";

type FieldDef = { name: string; label: string; type: string; placeholder: string };
type ThemeTokens = ReturnType<typeof useTheme>["t"];

// ─── Country data ─────────────────────────────────────────────────────────────
const COUNTRIES = [
  { name: "Afghanistan", code: "AF", prefix: "+93" },
  { name: "Afrique du Sud", code: "ZA", prefix: "+27" },
  { name: "Albanie", code: "AL", prefix: "+355" },
  { name: "Algérie", code: "DZ", prefix: "+213" },
  { name: "Allemagne", code: "DE", prefix: "+49" },
  { name: "Arabie Saoudite", code: "SA", prefix: "+966" },
  { name: "Argentine", code: "AR", prefix: "+54" },
  { name: "Australie", code: "AU", prefix: "+61" },
  { name: "Autriche", code: "AT", prefix: "+43" },
  { name: "Bahreïn", code: "BH", prefix: "+973" },
  { name: "Belgique", code: "BE", prefix: "+32" },
  { name: "Brésil", code: "BR", prefix: "+55" },
  { name: "Canada", code: "CA", prefix: "+1" },
  { name: "Chine", code: "CN", prefix: "+86" },
  { name: "Corée du Sud", code: "KR", prefix: "+82" },
  { name: "Danemark", code: "DK", prefix: "+45" },
  { name: "Égypte", code: "EG", prefix: "+20" },
  { name: "Émirats arabes unis", code: "AE", prefix: "+971" },
  { name: "Espagne", code: "ES", prefix: "+34" },
  { name: "États-Unis", code: "US", prefix: "+1" },
  { name: "Finlande", code: "FI", prefix: "+358" },
  { name: "France", code: "FR", prefix: "+33" },
  { name: "Grèce", code: "GR", prefix: "+30" },
  { name: "Hongrie", code: "HU", prefix: "+36" },
  { name: "Inde", code: "IN", prefix: "+91" },
  { name: "Indonésie", code: "ID", prefix: "+62" },
  { name: "Irak", code: "IQ", prefix: "+964" },
  { name: "Iran", code: "IR", prefix: "+98" },
  { name: "Irlande", code: "IE", prefix: "+353" },
  { name: "Islande", code: "IS", prefix: "+354" },
  { name: "Israël", code: "IL", prefix: "+972" },
  { name: "Italie", code: "IT", prefix: "+39" },
  { name: "Japon", code: "JP", prefix: "+81" },
  { name: "Jordanie", code: "JO", prefix: "+962" },
  { name: "Koweït", code: "KW", prefix: "+965" },
  { name: "Liban", code: "LB", prefix: "+961" },
  { name: "Libye", code: "LY", prefix: "+218" },
  { name: "Luxembourg", code: "LU", prefix: "+352" },
  { name: "Malaisie", code: "MY", prefix: "+60" },
  { name: "Maroc", code: "MA", prefix: "+212" },
  { name: "Mauritanie", code: "MR", prefix: "+222" },
  { name: "Mexique", code: "MX", prefix: "+52" },
  { name: "Norvège", code: "NO", prefix: "+47" },
  { name: "Nouvelle-Zélande", code: "NZ", prefix: "+64" },
  { name: "Oman", code: "OM", prefix: "+968" },
  { name: "Pakistan", code: "PK", prefix: "+92" },
  { name: "Pays-Bas", code: "NL", prefix: "+31" },
  { name: "Philippines", code: "PH", prefix: "+63" },
  { name: "Pologne", code: "PL", prefix: "+48" },
  { name: "Portugal", code: "PT", prefix: "+351" },
  { name: "Qatar", code: "QA", prefix: "+974" },
  { name: "Roumanie", code: "RO", prefix: "+40" },
  { name: "Royaume-Uni", code: "GB", prefix: "+44" },
  { name: "Russie", code: "RU", prefix: "+7" },
  { name: "Sénégal", code: "SN", prefix: "+221" },
  { name: "Singapour", code: "SG", prefix: "+65" },
  { name: "Suède", code: "SE", prefix: "+46" },
  { name: "Suisse", code: "CH", prefix: "+41" },
  { name: "Syrie", code: "SY", prefix: "+963" },
  { name: "Thaïlande", code: "TH", prefix: "+66" },
  { name: "Tunisie", code: "TN", prefix: "+216" },
  { name: "Turquie", code: "TR", prefix: "+90" },
  { name: "Ukraine", code: "UA", prefix: "+380" },
  { name: "Yémen", code: "YE", prefix: "+967" },
];

// ─── Eye icon SVG ─────────────────────────────────────────────────────────────
function EyeIcon({ visible, color }: { visible: boolean; color: string }) {
  return visible ? (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

// ─── Shared components ────────────────────────────────────────────────────────

function ErrorBanner({ message }: { message: string }) {
  return (
    <div style={{ marginBottom: "14px", padding: "10px 14px", borderRadius: "8px", border: "1px solid #f09595", background: "#fcebeb", display: "flex", alignItems: "center", gap: "8px" }}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a32d2d" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
      <span style={{ fontSize: "11px", color: "#a32d2d", fontFamily: "inherit", lineHeight: 1.4 }}>{message}</span>
    </div>
  );
}

function SingleInput({ label, type, value, onChange, placeholder, t }: {
  label: string; type: string; value: string;
  onChange: (v: string) => void; placeholder: string;
  t: ThemeTokens;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ border: `1px solid ${t.line}`, borderRadius: "10px", background: focused ? t.bg2 : t.surface, overflow: "hidden", marginBottom: "10px", transition: "background 0.15s" }}>
      <label style={{ display: "block", fontSize: "9px", fontWeight: 500, color: t.muted, padding: "7px 12px 0", fontFamily: "inherit", letterSpacing: "0.04em", textTransform: "uppercase", userSelect: "none" as const }}>{label}</label>
      <input
        type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={{ display: "block", width: "100%", boxSizing: "border-box" as const, height: "28px", padding: "0 12px 6px", fontSize: "12px", border: "none", background: "transparent", color: t.text, outline: "none", fontFamily: "inherit" }}
      />
    </div>
  );
}

// ─── Grouped inputs with optional password eye toggle ────────────────────────
function GroupedInputs({ fields, t }: { fields: FieldDef[]; t: ThemeTokens }) {
  const [focusedIdx, setFocusedIdx] = useState<number | null>(null);
  const [showPass, setShowPass] = useState<Record<number, boolean>>({});

  function togglePass(i: number) {
    setShowPass(prev => ({ ...prev, [i]: !prev[i] }));
  }

  return (
    <div style={{ border: `1px solid ${t.line}`, borderRadius: "10px", background: t.surface, overflow: "hidden", marginBottom: "10px" }}>
      {fields.map((f, i) => {
        const isPassword = f.type === "password";
        const inputType = isPassword ? (showPass[i] ? "text" : "password") : f.type;
        return (
          <div key={f.name} style={{ borderBottom: i < fields.length - 1 ? `1px solid ${t.line}` : "none", background: focusedIdx === i ? t.bg2 : "transparent", transition: "background 0.15s", position: "relative" }}>
            <label style={{ display: "block", fontSize: "9px", fontWeight: 500, color: t.muted, padding: "7px 12px 0", fontFamily: "inherit", letterSpacing: "0.04em", textTransform: "uppercase", userSelect: "none" as const }}>{f.label}</label>
            <div style={{ display: "flex", alignItems: "center", paddingRight: isPassword ? "36px" : "0" }}>
              <input
                name={f.name} type={inputType} placeholder={f.placeholder} autoComplete={f.name}
                onFocus={() => setFocusedIdx(i)} onBlur={() => setFocusedIdx(null)}
                style={{ display: "block", flex: 1, width: "100%", boxSizing: "border-box" as const, height: "28px", padding: "0 12px 6px", fontSize: "12px", border: "none", background: "transparent", color: t.text, outline: "none", fontFamily: "inherit" }}
              />
            </div>
            {isPassword && (
              <button
                type="button"
                onClick={() => togglePass(i)}
                style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-20%)", background: "none", border: "none", cursor: "pointer", padding: "4px", display: "flex", alignItems: "center", justifyContent: "center", color: t.muted }}
              >
                <EyeIcon visible={!!showPass[i]} color={t.muted} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

function SideBySideInputs({ fields, t }: { fields: FieldDef[]; t: ThemeTokens }) {
  const [focusedIdx, setFocusedIdx] = useState<number | null>(null);
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", border: `1px solid ${t.line}`, borderRadius: "10px", background: t.surface, overflow: "hidden", marginBottom: "10px" }}>
      {fields.map((f, i) => (
        <div key={f.name} style={{ borderRight: i === 0 ? `1px solid ${t.line}` : "none", background: focusedIdx === i ? t.bg2 : "transparent", transition: "background 0.15s" }}>
          <label style={{ display: "block", fontSize: "9px", fontWeight: 500, color: t.muted, padding: "7px 12px 0", fontFamily: "inherit", letterSpacing: "0.04em", textTransform: "uppercase", userSelect: "none" as const }}>{f.label}</label>
          <input name={f.name} type={f.type} placeholder={f.placeholder} autoComplete={f.name} onFocus={() => setFocusedIdx(i)} onBlur={() => setFocusedIdx(null)} style={{ display: "block", width: "100%", boxSizing: "border-box" as const, height: "28px", padding: "0 12px 6px", fontSize: "12px", border: "none", background: "transparent", color: t.text, outline: "none", fontFamily: "inherit" }} />
        </div>
      ))}
    </div>
  );
}

function CountryPhoneRow({ t, selectedCountry, onCountryChange, phoneValue, onPhoneChange }: {
  t: ThemeTokens;
  selectedCountry: typeof COUNTRIES[0] | null;
  onCountryChange: (c: typeof COUNTRIES[0]) => void;
  phoneValue: string;
  onPhoneChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [focusedPhone, setFocusedPhone] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const filtered = COUNTRIES.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) || c.prefix.includes(search)
  );

  useEffect(() => {
    function h(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false); setSearch("");
      }
    }
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  useEffect(() => { if (open) setTimeout(() => searchRef.current?.focus(), 50); }, [open]);

  // ── Limit phone to 10 digits only ──
  function handlePhoneChange(v: string) {
    const digitsOnly = v.replace(/\D/g, "").slice(0, 10);
    onPhoneChange(digitsOnly);
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", border: `1px solid ${t.line}`, borderRadius: "10px", background: t.surface, overflow: "visible", marginBottom: "10px", position: "relative" }}>
      <div ref={dropdownRef} style={{ borderRight: `1px solid ${t.line}`, position: "relative" }}>
        <label style={{ display: "block", fontSize: "9px", fontWeight: 500, color: t.muted, padding: "7px 12px 0", fontFamily: "inherit", letterSpacing: "0.04em", textTransform: "uppercase", userSelect: "none" as const }}>Pays</label>
        <button type="button" onClick={() => setOpen(o => !o)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", height: "28px", padding: "0 10px 6px", fontSize: "12px", border: "none", background: "transparent", color: selectedCountry ? t.text : t.muted, cursor: "pointer", fontFamily: "inherit", textAlign: "left" as const }}>
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{selectedCountry ? selectedCountry.name : "Choisir…"}</span>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ flexShrink: 0, marginLeft: "4px", transition: "transform 0.2s", transform: open ? "rotate(180deg)" : "rotate(0deg)", color: t.muted }}><polyline points="6 9 12 15 18 9" /></svg>
        </button>
        {open && (
          <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, width: "220px", background: t.surface, border: `1px solid ${t.line}`, borderRadius: "10px", zIndex: 9999, overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,0.12)" }}>
            <div style={{ padding: "8px 10px", borderBottom: `1px solid ${t.line}` }}>
              <input ref={searchRef} type="text" placeholder="Rechercher…" value={search} onChange={e => setSearch(e.target.value)} style={{ width: "100%", boxSizing: "border-box" as const, height: "28px", padding: "0 10px", fontSize: "11px", border: `1px solid ${t.line}`, borderRadius: "6px", background: t.bg2, color: t.text, outline: "none", fontFamily: "inherit" }} />
            </div>
            <div style={{ maxHeight: "180px", overflowY: "auto" }}>
              {filtered.length === 0
                ? <div style={{ padding: "12px", fontSize: "11px", color: t.muted, textAlign: "center" }}>Aucun résultat</div>
                : filtered.map(c => (
                  <button key={c.code} type="button" onClick={() => { onCountryChange(c); setOpen(false); setSearch(""); }}
                    style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", padding: "8px 12px", fontSize: "11px", border: "none", background: selectedCountry?.code === c.code ? t.bg2 : "transparent", color: t.text, cursor: "pointer", fontFamily: "inherit", textAlign: "left" as const, borderBottom: `1px solid ${t.line}` }}
                    onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = t.bg2)}
                    onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = selectedCountry?.code === c.code ? t.bg2 : "transparent")}>
                    <span>{c.name}</span>
                    <span style={{ color: t.muted, fontSize: "10px" }}>{c.prefix}</span>
                  </button>
                ))}
            </div>
          </div>
        )}
      </div>
      <div style={{ background: focusedPhone ? t.bg2 : "transparent", transition: "background 0.15s" }}>
        <label style={{ display: "block", fontSize: "9px", fontWeight: 500, color: t.muted, padding: "7px 12px 0", fontFamily: "inherit", letterSpacing: "0.04em", textTransform: "uppercase", userSelect: "none" as const }}>Téléphone</label>
        <div style={{ display: "flex", alignItems: "center", height: "28px", padding: "0 12px 6px" }}>
          {selectedCountry && <span style={{ fontSize: "12px", color: t.muted, marginRight: "4px", whiteSpace: "nowrap", flexShrink: 0 }}>{selectedCountry.prefix}</span>}
          <input
            name="phone" type="tel"
            placeholder={selectedCountry ? "6 00 00 00 00" : "Téléphone"}
            value={phoneValue}
            onChange={e => handlePhoneChange(e.target.value)}
            maxLength={10}
            onFocus={() => setFocusedPhone(true)}
            onBlur={() => setFocusedPhone(false)}
            style={{ flex: 1, width: "100%", height: "100%", fontSize: "12px", border: "none", background: "transparent", color: t.text, outline: "none", fontFamily: "inherit", padding: 0 }}
          />
        </div>
      </div>
    </div>
  );
}

// ─── OTP digit inputs ─────────────────────────────────────────────────────────
function OtpInputs({ value, onChange, t }: { value: string; onChange: (v: string) => void; t: ThemeTokens }) {
  const refs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  function handleChange(i: number, v: string) {
    const digit = v.replace(/\D/g, "").slice(-1);
    const arr = value.padEnd(6, " ").split("");
    arr[i] = digit || " ";
    onChange(arr.join("").replace(/ /g, ""));
    if (digit && i < 5) refs[i + 1].current?.focus();
  }

  function handleKeyDown(i: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace") {
      if (value[i]) {
        const arr = value.padEnd(6, " ").split("");
        arr[i] = " ";
        onChange(arr.join("").replace(/ /g, ""));
      } else if (i > 0) refs[i - 1].current?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted) { onChange(pasted); refs[Math.min(pasted.length, 5)].current?.focus(); }
    e.preventDefault();
  }

  return (
    <div style={{ display: "flex", gap: "8px", justifyContent: "center", margin: "20px 0" }}>
      {([0, 1, 2, 3, 4, 5] as const).map(i => (
        <input
          key={i} ref={refs[i]} type="text" inputMode="numeric" maxLength={1}
          value={value[i] ?? ""}
          onChange={e => handleChange(i, e.target.value)}
          onKeyDown={e => handleKeyDown(i, e)}
          onPaste={handlePaste}
          style={{ width: "40px", height: "48px", textAlign: "center" as const, fontSize: "20px", fontWeight: 700, border: `1px solid ${value[i] ? t.text : t.line}`, borderRadius: "10px", background: value[i] ? t.bg2 : t.surface, color: t.text, outline: "none", fontFamily: "inherit", transition: "border-color 0.15s, background 0.15s" }}
        />
      ))}
    </div>
  );
}

// ─── Account activation panel ─────────────────────────────────────────────────
function ActivatePanel({ t, email, onSuccess, onBack }: {
  t: ThemeTokens;
  email: string;
  onSuccess: (userData: AuthUser) => void;
  onBack: () => void;
}) {
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timer, setTimer] = useState(60);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    startTimer();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  function startTimer() {
    setTimer(60);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimer(v => { if (v <= 1) { clearInterval(timerRef.current!); return 0; } return v - 1; });
    }, 1000);
  }

  async function handleResend() {
    setOtp(""); setError(null);
    try {
      await api.post("/api/auth/resend-activation", { email });
      startTimer();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erreur lors du renvoi.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (otp.length < 6) { setError("Entrez les 6 chiffres."); return; }
    setLoading(true); setError(null);
    try {
      const res = await api.post<{ success: boolean; data: AuthUser }>(
        "/api/auth/verify-account", { email, otp }
      );
      onSuccess(res.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Code incorrect.");
      setOtp("");
    } finally {
      setLoading(false);
    }
  }

  const submitBtn: React.CSSProperties = {
    width: "100%", height: "38px", background: t.text, color: t.bg, border: "none",
    borderRadius: "10px", fontSize: "12px", fontWeight: 500,
    cursor: loading ? "not-allowed" : "pointer", fontFamily: "inherit",
    letterSpacing: "0.02em", transition: "opacity 0.2s", marginTop: "6px",
    opacity: (loading || otp.length < 6) ? 0.45 : 1,
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <button type="button" onClick={onBack}
        style={{ display: "flex", alignItems: "center", gap: "5px", background: "none", border: "none", cursor: "pointer", color: t.muted, fontSize: "11px", fontFamily: "inherit", padding: "0 0 20px", letterSpacing: "0.02em" }}
        onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = t.text}
        onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = t.muted}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="15 18 9 12 15 6" /></svg>
        Retour
      </button>
      <h1 style={{ fontSize: "18px", fontWeight: 600, margin: "0 0 6px", color: t.text, fontFamily: "inherit", letterSpacing: "-0.02em" }}>Activez votre compte.</h1>
      <p style={{ fontSize: "11px", color: t.muted, margin: "0 0 2px", lineHeight: 1.5 }}>Code envoyé à</p>
      <p style={{ fontSize: "12px", fontWeight: 600, color: t.text, margin: "0 0 16px" }}>{email}</p>
      {error && <ErrorBanner message={error} />}
      <OtpInputs value={otp} onChange={setOtp} t={t} />
      <button type="submit" disabled={loading || otp.length < 6} style={submitBtn}>
        {loading ? "Vérification…" : "Activer mon compte"}
      </button>
      <div style={{ textAlign: "center", marginTop: "14px" }}>
        {timer > 0
          ? <p style={{ fontSize: "11px", color: t.muted, margin: 0 }}>Renvoyer dans <strong style={{ color: t.text }}>{timer}s</strong></p>
          : <button type="button" onClick={handleResend} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "11px", color: t.muted, fontFamily: "inherit", textDecoration: "underline" }} onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = t.text} onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = t.muted}>Renvoyer le code</button>
        }
      </div>
    </form>
  );
}

// ─── Forgot password panel ────────────────────────────────────────────────────
function ForgotPanel({ t, onBack }: { t: ThemeTokens; onBack: () => void }) {
  const [step, setStep] = useState<ForgotStep>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timer, setTimer] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  function startTimer() {
    setTimer(60);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimer(v => { if (v <= 1) { clearInterval(timerRef.current!); return 0; } return v - 1; });
    }, 1000);
  }

  async function doSendOtp(addr: string) {
    setLoading(true); setError(null);
    try {
      await api.post("/api/password-reset/request", { email: addr });
      setStep("otp"); startTimer();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally { setLoading(false); }
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    const addr = email.trim();
    if (!addr) { setError("Email requis"); return; }
    await doSendOtp(addr);
  }

  async function handleResend() { setOtp(""); await doSendOtp(email.trim()); }

  async function handleOtpSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (otp.length < 6) { setError("Entrez les 6 chiffres"); return; }
    setLoading(true); setError(null);
    try {
      await api.post("/api/password-reset/verify", { email: email.trim(), otp });
      setStep("newpass");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Code incorrect");
      setOtp("");
    } finally { setLoading(false); }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (newPass.length < 8) { setError("8 caractères minimum"); return; }
    if (newPass !== confirmPass) { setError("Les mots de passe ne correspondent pas"); return; }
    setLoading(true); setError(null);
    try {
      await api.post("/api/password-reset/reset", { email: email.trim(), newPassword: newPass });
      setStep("done");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally { setLoading(false); }
  }

  const submitBtn: React.CSSProperties = {
    width: "100%", height: "38px", background: t.text, color: t.bg, border: "none",
    borderRadius: "10px", fontSize: "12px", fontWeight: 500,
    cursor: loading ? "not-allowed" : "pointer", fontFamily: "inherit",
    letterSpacing: "0.02em", transition: "opacity 0.2s", marginTop: "6px",
    opacity: loading ? 0.6 : 1,
  };

  const passwordFieldStyle: React.CSSProperties = {
    display: "block", width: "100%", boxSizing: "border-box" as const,
    height: "28px", padding: "0 36px 6px 12px", fontSize: "12px",
    border: "none", background: "transparent", color: t.text,
    outline: "none", fontFamily: "inherit",
  };

  const eyeBtnStyle: React.CSSProperties = {
    position: "absolute", right: "10px", top: "50%", transform: "translateY(-20%)",
    background: "none", border: "none", cursor: "pointer", padding: "4px",
    display: "flex", alignItems: "center", justifyContent: "center", color: t.muted,
  };

  return (
    <div>
      <button
        onClick={() => { if (step === "email" || step === "done") onBack(); else { setStep("email"); setOtp(""); setError(null); } }}
        style={{ display: "flex", alignItems: "center", gap: "5px", background: "none", border: "none", cursor: "pointer", color: t.muted, fontSize: "11px", fontFamily: "inherit", padding: "0 0 20px", letterSpacing: "0.02em" }}
        onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = t.text}
        onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = t.muted}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="15 18 9 12 15 6" /></svg>
        Retour
      </button>

      {step === "email" && (
        <form onSubmit={handleEmailSubmit} noValidate>
          <h1 style={{ fontSize: "18px", fontWeight: 600, margin: "0 0 6px", color: t.text, fontFamily: "inherit", letterSpacing: "-0.02em" }}>Mot de passe oublié.</h1>
          <p style={{ fontSize: "11px", color: t.muted, margin: "0 0 20px", lineHeight: 1.5 }}>Entrez votre email et nous vous enverrons un code.</p>
          {error && <ErrorBanner message={error} />}
          <SingleInput label="Email" type="email" value={email} onChange={setEmail} placeholder="votre@email.com" t={t} />
          <button type="submit" disabled={loading} style={submitBtn}>{loading ? "Envoi…" : "Envoyer le code"}</button>
        </form>
      )}

      {step === "otp" && (
        <form onSubmit={handleOtpSubmit} noValidate>
          <h1 style={{ fontSize: "18px", fontWeight: 600, margin: "0 0 6px", color: t.text, fontFamily: "inherit", letterSpacing: "-0.02em" }}>Entrez le code.</h1>
          <p style={{ fontSize: "11px", color: t.muted, margin: "0 0 2px", lineHeight: 1.5 }}>Code envoyé à</p>
          <p style={{ fontSize: "12px", fontWeight: 600, color: t.text, margin: "0 0 4px" }}>{email.trim()}</p>
          {error && <ErrorBanner message={error} />}
          <OtpInputs value={otp} onChange={setOtp} t={t} />
          <button type="submit" disabled={loading || otp.length < 6} style={{ ...submitBtn, opacity: (loading || otp.length < 6) ? 0.45 : 1 }}>{loading ? "Vérification…" : "Vérifier"}</button>
          <div style={{ textAlign: "center", marginTop: "14px" }}>
            {timer > 0
              ? <p style={{ fontSize: "11px", color: t.muted, margin: 0 }}>Renvoyer dans <strong style={{ color: t.text }}>{timer}s</strong></p>
              : <button type="button" onClick={handleResend} disabled={loading} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "11px", color: t.muted, fontFamily: "inherit", textDecoration: "underline" }} onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = t.text} onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = t.muted}>Renvoyer le code</button>
            }
          </div>
        </form>
      )}

      {step === "newpass" && (
        <form onSubmit={handlePasswordSubmit} noValidate>
          <h1 style={{ fontSize: "18px", fontWeight: 600, margin: "0 0 6px", color: t.text, fontFamily: "inherit", letterSpacing: "-0.02em" }}>Nouveau mot de passe.</h1>
          <p style={{ fontSize: "11px", color: t.muted, margin: "0 0 20px", lineHeight: 1.5 }}>Choisissez un mot de passe d'au moins 8 caractères.</p>
          {error && <ErrorBanner message={error} />}
          <div style={{ border: `1px solid ${t.line}`, borderRadius: "10px", background: t.surface, overflow: "hidden", marginBottom: "10px" }}>
            {/* New password */}
            <div style={{ borderBottom: `1px solid ${t.line}`, position: "relative" }}>
              <label style={{ display: "block", fontSize: "9px", fontWeight: 500, color: t.muted, padding: "7px 12px 0", fontFamily: "inherit", letterSpacing: "0.04em", textTransform: "uppercase", userSelect: "none" as const }}>Nouveau mot de passe</label>
              <input type={showNewPass ? "text" : "password"} value={newPass} onChange={e => setNewPass(e.target.value)} placeholder="••••••••" style={passwordFieldStyle} />
              <button type="button" onClick={() => setShowNewPass(v => !v)} style={eyeBtnStyle}>
                <EyeIcon visible={showNewPass} color={t.muted} />
              </button>
            </div>
            {/* Confirm password */}
            <div style={{ position: "relative" }}>
              <label style={{ display: "block", fontSize: "9px", fontWeight: 500, color: t.muted, padding: "7px 12px 0", fontFamily: "inherit", letterSpacing: "0.04em", textTransform: "uppercase", userSelect: "none" as const }}>Confirmer</label>
              <input type={showConfirmPass ? "text" : "password"} value={confirmPass} onChange={e => setConfirmPass(e.target.value)} placeholder="••••••••" style={passwordFieldStyle} />
              <button type="button" onClick={() => setShowConfirmPass(v => !v)} style={eyeBtnStyle}>
                <EyeIcon visible={showConfirmPass} color={t.muted} />
              </button>
            </div>
          </div>
          <button type="submit" disabled={loading} style={submitBtn}>{loading ? "Enregistrement…" : "Mettre à jour"}</button>
        </form>
      )}

      {step === "done" && (
        <div>
          <div style={{ width: "40px", height: "40px", borderRadius: "50%", border: `1px solid ${t.line}`, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "16px" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={t.text} strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>
          </div>
          <h1 style={{ fontSize: "18px", fontWeight: 600, margin: "0 0 6px", color: t.text, fontFamily: "inherit", letterSpacing: "-0.02em" }}>Mot de passe mis à jour.</h1>
          <p style={{ fontSize: "11px", color: t.muted, margin: "0 0 20px", lineHeight: 1.5 }}>Vous pouvez maintenant vous connecter.</p>
          <button onClick={onBack} style={submitBtn}>Retour à la connexion</button>
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function LoginPage() {
  const { t } = useTheme();
  const { login, register, loginWithData } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const nextPath = new URLSearchParams(location.search).get("next") ?? "/";

  const [view, setView]           = useState<View>("auth");
  const [tab, setTab]             = useState<Tab>("login");
  const [animating, setAnimating] = useState(false);
  const [slideDir, setSlideDir]   = useState<"left" | "right">("left");
  const [pageVisible, setPageVisible] = useState(false);
  const [submitting, setSubmitting]   = useState(false);
  const [error, setError]             = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState("");

  const [selectedCountry, setSelectedCountry] = useState<typeof COUNTRIES[0] | null>(null);
  const [phoneValue, setPhoneValue] = useState("");

  const animRef        = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loginFormRef   = useRef<HTMLFormElement>(null);
  const registerFormRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setPageVisible(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  function switchTab(next: Tab) {
    if (next === tab || animating) return;
    setError(null);
    setSlideDir(next === "register" ? "left" : "right");
    setAnimating(true);
    setTab(next);
    if (animRef.current) clearTimeout(animRef.current);
    animRef.current = setTimeout(() => setAnimating(false), 320);
  }

  function getField(form: HTMLFormElement, name: string): string {
    return (form.elements.namedItem(name) as HTMLInputElement).value.trim();
  }

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(null);
    const form = loginFormRef.current; if (!form) return;
    const email    = getField(form, "email");
    const password = getField(form, "password");
    if (!email || !password) { setError("Veuillez remplir tous les champs."); return; }
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(nextPath);
    } catch (err: unknown) {
      if (isNotActivatedError(err)) {
        setPendingEmail(err.email);
        setError(null);
        setSubmitting(false);
        setView("activate");
        return;
      }
      setError(err instanceof Error ? err.message : "Erreur de connexion.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(null);
    const form = registerFormRef.current; if (!form) return;
    const firstName = getField(form, "firstName");
    const lastName  = getField(form, "lastName");
    const email     = getField(form, "email");
    const password  = getField(form, "password");
    const address   = getField(form, "address");
    if (!firstName) { setError("Le prénom est requis."); return; }
    if (!lastName)  { setError("Le nom est requis."); return; }
    if (!email)     { setError("L'email est requis."); return; }
    if (!password)  { setError("Le mot de passe est requis."); return; }
    if (password.length < 8) { setError("Mot de passe : 8 caractères minimum."); return; }
    const fullPhone = selectedCountry && phoneValue.trim()
      ? `${selectedCountry.prefix} ${phoneValue.trim()}` : phoneValue.trim() || undefined;
    setSubmitting(true);
    try {
      await register({
        firstName, lastName, email, password,
        ...(selectedCountry && { country: selectedCountry.name }),
        ...(fullPhone        && { phone: fullPhone }),
        ...(address          && { address }),
      } as RegisterData);
      setPendingEmail(email);
      setView("activate");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erreur lors de la création du compte.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleActivationSuccess(userData: AuthUser) {
    loginWithData(userData);
    navigate(nextPath);
  }

  const tabStyle = (active: boolean): React.CSSProperties => ({
    flex: 1, padding: "7px 0", fontSize: "11px", fontWeight: 500, cursor: "pointer",
    background: active ? t.surface : "transparent",
    border: `1px solid ${active ? t.line : "transparent"}`,
    borderRadius: "7px", color: active ? t.text : t.muted,
    transition: "all 0.2s", fontFamily: "inherit", letterSpacing: "0.01em",
  });

  const submitBtnStyle: React.CSSProperties = {
    width: "100%", height: "38px", background: t.text, color: t.bg, border: "none",
    borderRadius: "10px", fontSize: "12px", fontWeight: 500,
    cursor: submitting ? "not-allowed" : "pointer", fontFamily: "inherit",
    letterSpacing: "0.02em", transition: "opacity 0.2s",
    marginTop: "6px", opacity: submitting ? 0.6 : 1,
  };

  const slideClass = animating ? (slideDir === "left" ? "tab-slide-left" : "tab-slide-right") : "";

  return (
    <>
      <style>{`
        @keyframes pageIn       { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        @keyframes slideInLeft  { from{opacity:0;transform:translateX(32px)}  to{opacity:1;transform:translateX(0)} }
        @keyframes slideInRight { from{opacity:0;transform:translateX(-32px)} to{opacity:1;transform:translateX(0)} }
        .tab-slide-left  { animation: slideInLeft  0.3s cubic-bezier(0.23,1,0.32,1) both; }
        .tab-slide-right { animation: slideInRight 0.3s cubic-bezier(0.23,1,0.32,1) both; }
        .page-in         { animation: pageIn       0.45s cubic-bezier(0.23,1,0.32,1) both; }
      `}</style>

      <div style={{ minHeight: "1100px", backgroundColor: t.bg, display: "flex", flexDirection: "column", transition: "background-color 0.3s ease" }}>
        <Navbar />

        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "80px 20px 40px" }}>
          <div className={pageVisible ? "page-in" : ""} style={{ width: "100%", maxWidth: "340px" }}>

            {view === "activate" ? (
              <ActivatePanel
                t={t}
                email={pendingEmail}
                onSuccess={handleActivationSuccess}
                onBack={() => { setView("auth"); setError(null); setTab("login"); }}
              />
            ) : view === "forgot" ? (
              <ForgotPanel t={t} onBack={() => { setView("auth"); setError(null); }} />
            ) : (
              <>
                <div style={{ display: "flex", background: t.bg2, borderRadius: "9px", padding: "3px", marginBottom: "24px", border: `1px solid ${t.line}` }}>
                  <button style={tabStyle(tab === "login")} onClick={() => switchTab("login")}>Connexion</button>
                  <button style={tabStyle(tab === "register")} onClick={() => switchTab("register")}>Créer un compte</button>
                </div>

                <div key={tab} className={slideClass}>
                  {tab === "login" ? (
                    <form ref={loginFormRef} onSubmit={handleLogin} noValidate>
                      <h1 style={{ fontSize: "18px", fontWeight: 600, margin: "0 0 4px", color: t.text, fontFamily: "inherit", letterSpacing: "-0.02em" }}>Bon retour.</h1>
                      <p style={{ fontSize: "11px", color: t.muted, margin: "0 0 20px", lineHeight: 1.5 }} />
                      {error && <ErrorBanner message={error} />}
                      <GroupedInputs t={t} fields={[
                        { name: "email", label: "Email", type: "email", placeholder: "votre@email.com" },
                        { name: "password", label: "Mot de passe", type: "password", placeholder: "••••••••" },
                      ]} />
                      <div style={{ textAlign: "right", margin: "6px 0 16px" }}>
                        <button type="button" onClick={() => { setError(null); setView("forgot"); }}
                          style={{ background: "none", border: "none", cursor: "pointer", fontSize: "11px", color: t.muted, fontFamily: "inherit", padding: 0 }}
                          onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = t.text}
                          onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = t.muted}>
                          Mot de passe oublié ?
                        </button>
                      </div>
                      <button type="submit" style={submitBtnStyle}
                        onMouseEnter={e => { if (!submitting) (e.currentTarget as HTMLElement).style.opacity = "0.82"; }}
                        onMouseLeave={e => { if (!submitting) (e.currentTarget as HTMLElement).style.opacity = "1"; }}>
                        {submitting ? "Connexion…" : "Se connecter"}
                      </button>
                      <p style={{ fontSize: "11px", color: t.muted, textAlign: "center", marginTop: "18px", lineHeight: 1.5 }}>
                        Pas encore de compte ?{" "}
                        <Link to="#" onClick={e => { e.preventDefault(); switchTab("register"); }} style={{ color: t.text, fontWeight: 500, textDecoration: "none" }}>Créer un compte</Link>
                      </p>
                    </form>
                  ) : (
                    <form ref={registerFormRef} onSubmit={handleRegister} noValidate>
                      <h1 style={{ fontSize: "18px", fontWeight: 600, margin: "0 0 4px", color: t.text, fontFamily: "inherit", letterSpacing: "-0.02em" }}>Créez votre compte.</h1>
                      <p style={{ fontSize: "11px", color: t.muted, margin: "0 0 20px", lineHeight: 1.5 }} />
                      {error && <ErrorBanner message={error} />}
                      <SideBySideInputs t={t} fields={[
                        { name: "firstName", label: "Prénom", type: "text", placeholder: "Prénom" },
                        { name: "lastName", label: "Nom", type: "text", placeholder: "Nom" },
                      ]} />
                      <GroupedInputs t={t} fields={[
                        { name: "email", label: "Email", type: "email", placeholder: "votre@email.com" },
                        { name: "password", label: "Mot de passe", type: "password", placeholder: "••••••••" },
                      ]} />
                      <CountryPhoneRow t={t} selectedCountry={selectedCountry} onCountryChange={setSelectedCountry} phoneValue={phoneValue} onPhoneChange={setPhoneValue} />
                      <GroupedInputs t={t} fields={[{ name: "address", label: "Adresse", type: "text", placeholder: "adresse" }]} />
                      <button type="submit" style={submitBtnStyle}
                        onMouseEnter={e => { if (!submitting) (e.currentTarget as HTMLElement).style.opacity = "0.82"; }}
                        onMouseLeave={e => { if (!submitting) (e.currentTarget as HTMLElement).style.opacity = "1"; }}>
                        {submitting ? "Création…" : "Créer mon compte"}
                      </button>
                      <p style={{ fontSize: "11px", color: t.muted, textAlign: "center", marginTop: "18px", lineHeight: 1.5 }}>
                        Déjà inscrit ?{" "}
                        <Link to="#" onClick={e => { e.preventDefault(); switchTab("login"); }} style={{ color: t.text, fontWeight: 500, textDecoration: "none" }}>Se connecter</Link>
                      </p>
                    </form>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        <Footer />
      </div>
    </>
  );
}