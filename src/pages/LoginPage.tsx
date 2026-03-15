import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import type { RegisterData } from "../context/AuthContext";
import Navbar from "../component/Navbar";
import Footer from "../home/Footer";

type Tab = "login" | "register";

type FieldDef = {
  name: string;
  label: string;
  type: string;
  placeholder: string;
};

type ThemeTokens = ReturnType<typeof useTheme>["t"];

// ─── Country data ─────────────────────────────────────────────────────────────

const COUNTRIES = [
  { name: "Afghanistan",            code: "AF", prefix: "+93"   },
  { name: "Afrique du Sud",         code: "ZA", prefix: "+27"   },
  { name: "Albanie",                code: "AL", prefix: "+355"  },
  { name: "Algérie",                code: "DZ", prefix: "+213"  },
  { name: "Allemagne",              code: "DE", prefix: "+49"   },
  { name: "Arabie Saoudite",        code: "SA", prefix: "+966"  },
  { name: "Argentine",              code: "AR", prefix: "+54"   },
  { name: "Australie",              code: "AU", prefix: "+61"   },
  { name: "Autriche",               code: "AT", prefix: "+43"   },
  { name: "Bahreïn",                code: "BH", prefix: "+973"  },
  { name: "Belgique",               code: "BE", prefix: "+32"   },
  { name: "Brésil",                 code: "BR", prefix: "+55"   },
  { name: "Canada",                 code: "CA", prefix: "+1"    },
  { name: "Chine",                  code: "CN", prefix: "+86"   },
  { name: "Corée du Sud",           code: "KR", prefix: "+82"   },
  { name: "Danemark",               code: "DK", prefix: "+45"   },
  { name: "Égypte",                 code: "EG", prefix: "+20"   },
  { name: "Émirats arabes unis",    code: "AE", prefix: "+971"  },
  { name: "Espagne",                code: "ES", prefix: "+34"   },
  { name: "États-Unis",             code: "US", prefix: "+1"    },
  { name: "Finlande",               code: "FI", prefix: "+358"  },
  { name: "France",                 code: "FR", prefix: "+33"   },
  { name: "Grèce",                  code: "GR", prefix: "+30"   },
  { name: "Hongrie",                code: "HU", prefix: "+36"   },
  { name: "Inde",                   code: "IN", prefix: "+91"   },
  { name: "Indonésie",              code: "ID", prefix: "+62"   },
  { name: "Irak",                   code: "IQ", prefix: "+964"  },
  { name: "Iran",                   code: "IR", prefix: "+98"   },
  { name: "Irlande",                code: "IE", prefix: "+353"  },
  { name: "Islande",                code: "IS", prefix: "+354"  },
  { name: "Israël",                 code: "IL", prefix: "+972"  },
  { name: "Italie",                 code: "IT", prefix: "+39"   },
  { name: "Japon",                  code: "JP", prefix: "+81"   },
  { name: "Jordanie",               code: "JO", prefix: "+962"  },
  { name: "Koweït",                 code: "KW", prefix: "+965"  },
  { name: "Liban",                  code: "LB", prefix: "+961"  },
  { name: "Libye",                  code: "LY", prefix: "+218"  },
  { name: "Luxembourg",             code: "LU", prefix: "+352"  },
  { name: "Malaisie",               code: "MY", prefix: "+60"   },
  { name: "Maroc",                  code: "MA", prefix: "+212"  },
  { name: "Mauritanie",             code: "MR", prefix: "+222"  },
  { name: "Mexique",                code: "MX", prefix: "+52"   },
  { name: "Norvège",                code: "NO", prefix: "+47"   },
  { name: "Nouvelle-Zélande",       code: "NZ", prefix: "+64"   },
  { name: "Oman",                   code: "OM", prefix: "+968"  },
  { name: "Pakistan",               code: "PK", prefix: "+92"   },
  { name: "Pays-Bas",               code: "NL", prefix: "+31"   },
  { name: "Philippines",            code: "PH", prefix: "+63"   },
  { name: "Pologne",                code: "PL", prefix: "+48"   },
  { name: "Portugal",               code: "PT", prefix: "+351"  },
  { name: "Qatar",                  code: "QA", prefix: "+974"  },
  { name: "Roumanie",               code: "RO", prefix: "+40"   },
  { name: "Royaume-Uni",            code: "GB", prefix: "+44"   },
  { name: "Russie",                 code: "RU", prefix: "+7"    },
  { name: "Sénégal",                code: "SN", prefix: "+221"  },
  { name: "Singapour",              code: "SG", prefix: "+65"   },
  { name: "Suède",                  code: "SE", prefix: "+46"   },
  { name: "Suisse",                 code: "CH", prefix: "+41"   },
  { name: "Syrie",                  code: "SY", prefix: "+963"  },
  { name: "Thaïlande",              code: "TH", prefix: "+66"   },
  { name: "Tunisie",                code: "TN", prefix: "+216"  },
  { name: "Turquie",                code: "TR", prefix: "+90"   },
  { name: "Ukraine",                code: "UA", prefix: "+380"  },
  { name: "Yémen",                  code: "YE", prefix: "+967"  },
];

// ─── Country dropdown ─────────────────────────────────────────────────────────

function CountryPhoneRow({
  t,
  selectedCountry,
  onCountryChange,
  phoneValue,
  onPhoneChange,
}: {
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

  const filtered = COUNTRIES.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.prefix.includes(search)
  );

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus(), 50);
  }, [open]);

  function selectCountry(c: typeof COUNTRIES[0]) {
    onCountryChange(c);
    setOpen(false);
    setSearch("");
  }

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        border: `1px solid ${t.line}`,
        borderRadius: "10px",
        background: t.surface,
        overflow: "visible",
        marginBottom: "10px",
        position: "relative",
      }}
    >
      {/* Country selector */}
      <div
        ref={dropdownRef}
        style={{ borderRight: `1px solid ${t.line}`, position: "relative" }}
      >
        <label
          style={{
            display: "block",
            fontSize: "9px",
            fontWeight: 500,
            color: t.muted,
            padding: "7px 12px 0",
            fontFamily: "inherit",
            letterSpacing: "0.04em",
            textTransform: "uppercase",
            userSelect: "none",
          }}
        >
          Pays
        </label>

        {/* Trigger */}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            height: "28px",
            padding: "0 10px 6px",
            fontSize: "12px",
            border: "none",
            background: "transparent",
            color: selectedCountry ? t.text : t.muted,
            cursor: "pointer",
            fontFamily: "inherit",
            textAlign: "left",
          }}
        >
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {selectedCountry ? selectedCountry.name : "Choisir…"}
          </span>
          <svg
            width="10"
            height="10"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            style={{
              flexShrink: 0,
              marginLeft: "4px",
              transition: "transform 0.2s",
              transform: open ? "rotate(180deg)" : "rotate(0deg)",
              color: t.muted,
            }}
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>

        {/* Dropdown */}
        {open && (
          <div
            style={{
              position: "absolute",
              top: "calc(100% + 4px)",
              left: 0,
              width: "220px",
              background: t.surface,
              border: `1px solid ${t.line}`,
              borderRadius: "10px",
              zIndex: 9999,
              overflow: "hidden",
              boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
            }}
          >
            {/* Search */}
            <div
              style={{
                padding: "8px 10px",
                borderBottom: `1px solid ${t.line}`,
              }}
            >
              <input
                ref={searchRef}
                type="text"
                placeholder="Rechercher…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  height: "28px",
                  padding: "0 10px",
                  fontSize: "11px",
                  border: `1px solid ${t.line}`,
                  borderRadius: "6px",
                  background: t.bg2,
                  color: t.text,
                  outline: "none",
                  fontFamily: "inherit",
                }}
              />
            </div>

            {/* List */}
            <div style={{ maxHeight: "180px", overflowY: "auto" }}>
              {filtered.length === 0 ? (
                <div
                  style={{
                    padding: "12px",
                    fontSize: "11px",
                    color: t.muted,
                    textAlign: "center",
                  }}
                >
                  Aucun résultat
                </div>
              ) : (
                filtered.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => selectCountry(c)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      width: "100%",
                      padding: "8px 12px",
                      fontSize: "11px",
                      border: "none",
                      background:
                        selectedCountry?.code === c.code ? t.bg2 : "transparent",
                      color: t.text,
                      cursor: "pointer",
                      fontFamily: "inherit",
                      textAlign: "left",
                      borderBottom: `1px solid ${t.line}`,
                    }}
                    onMouseEnter={(e) =>
                      ((e.currentTarget as HTMLElement).style.background = t.bg2)
                    }
                    onMouseLeave={(e) =>
                      ((e.currentTarget as HTMLElement).style.background =
                        selectedCountry?.code === c.code ? t.bg2 : "transparent")
                    }
                  >
                    <span>{c.name}</span>
                    <span style={{ color: t.muted, fontSize: "10px" }}>{c.prefix}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Phone input with auto prefix */}
      <div style={{ background: focusedPhone ? t.bg2 : "transparent", transition: "background 0.15s" }}>
        <label
          style={{
            display: "block",
            fontSize: "9px",
            fontWeight: 500,
            color: t.muted,
            padding: "7px 12px 0",
            fontFamily: "inherit",
            letterSpacing: "0.04em",
            textTransform: "uppercase",
            userSelect: "none",
          }}
        >
          Téléphone
        </label>
        <div style={{ display: "flex", alignItems: "center", height: "28px", padding: "0 12px 6px" }}>
          {selectedCountry && (
            <span
              style={{
                fontSize: "12px",
                color: t.muted,
                marginRight: "4px",
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {selectedCountry.prefix}
            </span>
          )}
          <input
            name="phone"
            type="tel"
            placeholder={selectedCountry ? "6 00 00 00 00" : "Téléphone"}
            value={phoneValue}
            onChange={(e) => onPhoneChange(e.target.value)}
            onFocus={() => setFocusedPhone(true)}
            onBlur={() => setFocusedPhone(false)}
            style={{
              flex: 1,
              width: "100%",
              height: "100%",
              fontSize: "12px",
              border: "none",
              background: "transparent",
              color: t.text,
              outline: "none",
              fontFamily: "inherit",
              padding: 0,
            }}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Grouped stacked inputs ───────────────────────────────────────────────────

function GroupedInputs({ fields, t }: { fields: FieldDef[]; t: ThemeTokens }) {
  const [focusedIdx, setFocusedIdx] = useState<number | null>(null);

  return (
    <div
      style={{
        border: `1px solid ${t.line}`,
        borderRadius: "10px",
        background: t.surface,
        overflow: "hidden",
        marginBottom: "10px",
      }}
    >
      {fields.map((f, i) => (
        <div
          key={f.name}
          style={{
            borderBottom: i < fields.length - 1 ? `1px solid ${t.line}` : "none",
            background: focusedIdx === i ? t.bg2 : "transparent",
            transition: "background 0.15s",
          }}
        >
          <label
            style={{
              display: "block",
              fontSize: "9px",
              fontWeight: 500,
              color: t.muted,
              padding: "7px 12px 0",
              fontFamily: "inherit",
              letterSpacing: "0.04em",
              textTransform: "uppercase",
              userSelect: "none",
            }}
          >
            {f.label}
          </label>
          <input
            name={f.name}
            type={f.type}
            placeholder={f.placeholder}
            autoComplete={f.name}
            onFocus={() => setFocusedIdx(i)}
            onBlur={() => setFocusedIdx(null)}
            style={{
              display: "block",
              width: "100%",
              boxSizing: "border-box",
              height: "28px",
              padding: "0 12px 6px",
              fontSize: "12px",
              border: "none",
              background: "transparent",
              color: t.text,
              outline: "none",
              fontFamily: "inherit",
            }}
          />
        </div>
      ))}
    </div>
  );
}

// ─── Side-by-side inputs ──────────────────────────────────────────────────────

function SideBySideInputs({ fields, t }: { fields: FieldDef[]; t: ThemeTokens }) {
  const [focusedIdx, setFocusedIdx] = useState<number | null>(null);

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        border: `1px solid ${t.line}`,
        borderRadius: "10px",
        background: t.surface,
        overflow: "hidden",
        marginBottom: "10px",
      }}
    >
      {fields.map((f, i) => (
        <div
          key={f.name}
          style={{
            borderRight: i === 0 ? `1px solid ${t.line}` : "none",
            background: focusedIdx === i ? t.bg2 : "transparent",
            transition: "background 0.15s",
          }}
        >
          <label
            style={{
              display: "block",
              fontSize: "9px",
              fontWeight: 500,
              color: t.muted,
              padding: "7px 12px 0",
              fontFamily: "inherit",
              letterSpacing: "0.04em",
              textTransform: "uppercase",
              userSelect: "none",
            }}
          >
            {f.label}
          </label>
          <input
            name={f.name}
            type={f.type}
            placeholder={f.placeholder}
            autoComplete={f.name}
            onFocus={() => setFocusedIdx(i)}
            onBlur={() => setFocusedIdx(null)}
            style={{
              display: "block",
              width: "100%",
              boxSizing: "border-box",
              height: "28px",
              padding: "0 12px 6px",
              fontSize: "12px",
              border: "none",
              background: "transparent",
              color: t.text,
              outline: "none",
              fontFamily: "inherit",
            }}
          />
        </div>
      ))}
    </div>
  );
}

// ─── Error banner ─────────────────────────────────────────────────────────────

function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      style={{
        marginBottom: "14px",
        padding: "10px 14px",
        borderRadius: "8px",
        border: "1px solid #f09595",
        background: "#fcebeb",
        display: "flex",
        alignItems: "center",
        gap: "8px",
      }}
    >
      <svg
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#a32d2d"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <span
        style={{
          fontSize: "11px",
          color: "#a32d2d",
          fontFamily: "inherit",
          lineHeight: 1.4,
        }}
      >
        {message}
      </span>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LoginPage() {
  const { t } = useTheme();
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<Tab>("login");
  const [animating, setAnimating] = useState(false);
  const [slideDir, setSlideDir] = useState<"left" | "right">("left");
  const [pageVisible, setPageVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedCountry, setSelectedCountry] = useState<typeof COUNTRIES[0] | null>(null);
  const [phoneValue, setPhoneValue] = useState("");

  const animRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loginFormRef = useRef<HTMLFormElement>(null);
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
    e.preventDefault();
    setError(null);
    const form = loginFormRef.current;
    if (!form) return;

    const email    = getField(form, "email");
    const password = getField(form, "password");

    if (!email || !password) {
      setError("Veuillez remplir tous les champs.");
      return;
    }

    setSubmitting(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erreur de connexion.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = registerFormRef.current;
    if (!form) return;

    const firstName = getField(form, "firstName");
    const lastName  = getField(form, "lastName");
    const email     = getField(form, "email");
    const password  = getField(form, "password");
    const address   = getField(form, "address");

    // Blank / whitespace-only checks
    if (!firstName) { setError("Le prénom ne peut pas être vide."); return; }
    if (!lastName)  { setError("Le nom ne peut pas être vide.");    return; }
    if (!email)     { setError("L'email est obligatoire.");         return; }
    if (!password)  { setError("Le mot de passe est obligatoire."); return; }
    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    // Build full phone with prefix
    const fullPhone = selectedCountry && phoneValue.trim()
      ? `${selectedCountry.prefix} ${phoneValue.trim()}`
      : phoneValue.trim() || undefined;

    setSubmitting(true);
    try {
      const data: RegisterData = {
        firstName,
        lastName,
        email,
        password,
        ...(selectedCountry          && { country: selectedCountry.name }),
        ...(fullPhone                && { phone: fullPhone }),
        ...(address                  && { address }),
      };
      await register(data);
      navigate("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erreur lors de la création du compte.");
    } finally {
      setSubmitting(false);
    }
  }

  function tabStyle(active: boolean): React.CSSProperties {
    return {
      flex: 1,
      padding: "7px 0",
      fontSize: "11px",
      fontWeight: 500,
      cursor: "pointer",
      background: active ? t.surface : "transparent",
      border: `1px solid ${active ? t.line : "transparent"}`,
      borderRadius: "7px",
      color: active ? t.text : t.muted,
      transition: "all 0.2s",
      fontFamily: "inherit",
      letterSpacing: "0.01em",
    };
  }

  const submitBtnStyle: React.CSSProperties = {
    width: "100%",
    height: "38px",
    background: t.text,
    color: t.bg,
    border: "none",
    borderRadius: "10px",
    fontSize: "12px",
    fontWeight: 500,
    cursor: submitting ? "not-allowed" : "pointer",
    fontFamily: "inherit",
    letterSpacing: "0.02em",
    transition: "opacity 0.2s",
    marginTop: "6px",
    opacity: submitting ? 0.6 : 1,
  };

  const slideClass = animating
    ? slideDir === "left" ? "tab-slide-left" : "tab-slide-right"
    : "";

  return (
    <>
      <style>{`
        @keyframes pageIn {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideInLeft {
          from { opacity: 0; transform: translateX(32px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(-32px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        .tab-slide-left  { animation: slideInLeft  0.3s cubic-bezier(0.23,1,0.32,1) both; }
        .tab-slide-right { animation: slideInRight 0.3s cubic-bezier(0.23,1,0.32,1) both; }
        .page-in         { animation: pageIn       0.45s cubic-bezier(0.23,1,0.32,1) both; }
      `}</style>

      <div
        style={{
          minHeight: "100vh",
          backgroundColor: t.bg,
          display: "flex",
          flexDirection: "column",
          transition: "background-color 0.3s ease",
        }}
      >
        <Navbar />

        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "180px 20px 0px",
          }}
        >
          <div
            className={pageVisible ? "page-in" : ""}
            style={{
              width: "100%",
              maxWidth: "340px",
              height: "600px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
            }}
          >
            {/* Segmented tab switcher */}
            <div
              style={{
                display: "flex",
                background: t.bg2,
                borderRadius: "9px",
                padding: "3px",
                marginBottom: "24px",
                border: `1px solid ${t.line}`,
                flexShrink: 0,
              }}
            >
              <button style={tabStyle(tab === "login")} onClick={() => switchTab("login")}>
                Connexion
              </button>
              <button style={tabStyle(tab === "register")} onClick={() => switchTab("register")}>
                Créer un compte
              </button>
            </div>

            {/* Animated form pane */}
            <div
              key={tab}
              className={slideClass}
              style={{ flex: 1, overflow: "auto" }}
            >
              {tab === "login" ? (
                <form ref={loginFormRef} onSubmit={handleLogin} noValidate>
                  <h1
                    style={{
                      fontSize: "18px", fontWeight: 600, margin: "0 0 4px",
                      color: t.text, fontFamily: "inherit", letterSpacing: "-0.02em",
                    }}
                  >
                    Bon retour.
                  </h1>
                  <p style={{ fontSize: "11px", color: t.muted, margin: "0 0 20px", lineHeight: 1.5 }}>
                    Connectez-vous pour accéder à votre espace.
                  </p>

                  {error && <ErrorBanner message={error} />}

                  <GroupedInputs
                    t={t}
                    fields={[
                      { name: "email",    label: "Email",        type: "email",    placeholder: "votre@email.com" },
                      { name: "password", label: "Mot de passe", type: "password", placeholder: "••••••••" },
                    ]}
                  />

                  <div style={{ textAlign: "right", margin: "6px 0 16px" }}>
                    <Link
                      to="#"
                      style={{ fontSize: "11px", color: t.muted, textDecoration: "none" }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = t.text)}
                      onMouseLeave={(e) => (e.currentTarget.style.color = t.muted)}
                    >
                      Mot de passe oublié ?
                    </Link>
                  </div>

                  <button
                    type="submit"
                    style={submitBtnStyle}
                    onMouseEnter={(e) => { if (!submitting) (e.currentTarget as HTMLElement).style.opacity = "0.82"; }}
                    onMouseLeave={(e) => { if (!submitting) (e.currentTarget as HTMLElement).style.opacity = "1"; }}
                  >
                    {submitting ? "Connexion…" : "Se connecter"}
                  </button>

                  <p style={{ fontSize: "11px", color: t.muted, textAlign: "center", marginTop: "18px", lineHeight: 1.5 }}>
                    Pas encore de compte ?{" "}
                    <Link
                      to="#"
                      onClick={(e) => { e.preventDefault(); switchTab("register"); }}
                      style={{ color: t.text, fontWeight: 500, textDecoration: "none" }}
                    >
                      Créer un compte
                    </Link>
                  </p>
                </form>
              ) : (
                <form ref={registerFormRef} onSubmit={handleRegister} noValidate>
                  <h1
                    style={{
                      fontSize: "18px", fontWeight: 600, margin: "0 0 4px",
                      color: t.text, fontFamily: "inherit", letterSpacing: "-0.02em",
                    }}
                  >
                    Créez votre compte.
                  </h1>
                  <p style={{ fontSize: "11px", color: t.muted, margin: "0 0 20px", lineHeight: 1.5 }}>
                    Accédez à nos services de location événementielle.
                  </p>

                  {error && <ErrorBanner message={error} />}

                  <SideBySideInputs
                    t={t}
                    fields={[
                      { name: "firstName", label: "Prénom", type: "text", placeholder: "Jean"   },
                      { name: "lastName",  label: "Nom",    type: "text", placeholder: "Dupont" },
                    ]}
                  />

                  <GroupedInputs
                    t={t}
                    fields={[
                      { name: "email",    label: "Email",        type: "email",    placeholder: "votre@email.com" },
                      { name: "password", label: "Mot de passe", type: "password", placeholder: "••••••••" },
                    ]}
                  />

                  <CountryPhoneRow
                    t={t}
                    selectedCountry={selectedCountry}
                    onCountryChange={setSelectedCountry}
                    phoneValue={phoneValue}
                    onPhoneChange={setPhoneValue}
                  />

                  <GroupedInputs
                    t={t}
                    fields={[
                      { name: "address", label: "Adresse", type: "text", placeholder: "12 rue de la Paix, Paris" },
                    ]}
                  />

                  <button
                    type="submit"
                    style={submitBtnStyle}
                    onMouseEnter={(e) => { if (!submitting) (e.currentTarget as HTMLElement).style.opacity = "0.82"; }}
                    onMouseLeave={(e) => { if (!submitting) (e.currentTarget as HTMLElement).style.opacity = "1"; }}
                  >
                    {submitting ? "Création…" : "Créer mon compte"}
                  </button>

                  <p style={{ fontSize: "11px", color: t.muted, textAlign: "center", marginTop: "18px", lineHeight: 1.5 }}>
                    Déjà inscrit ?{" "}
                    <Link
                      to="#"
                      onClick={(e) => { e.preventDefault(); switchTab("login"); }}
                      style={{ color: t.text, fontWeight: 500, textDecoration: "none" }}
                    >
                      Se connecter
                    </Link>
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>

        <Footer />
      </div>
    </>
  );
}