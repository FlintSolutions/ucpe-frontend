import { useEffect, useState } from "react";
import { useTheme } from "../context/ThemeContext";
import rose from "../assets/rose.webp";
import { Link } from "react-router-dom";
import { api } from "../services/api";

interface InspirationItem {
  id:          number;
  url:         string;
  alt:         string | null;
  title:       string;
  description: string | null;
  tag:         string | null;
  createdAt:   string;
}

function getImgSrc(url: string) {
  return url.startsWith("http")
    ? url
    : `${import.meta.env.VITE_API_URL ?? ""}${url}`;
}

// ── Desktop card ──────────────────────────────────────────────────────────────
function ProjectCard({ item }: { item: InspirationItem }) {
  const src = getImgSrc(item.url);
  return (
    <div style={{ position: "relative", borderRadius: 16, overflow: "hidden", width: "100%" }}>
      <img src={src} alt={item.alt ?? item.title ?? ""} style={{ width: "100%", height: "auto", display: "block" }} />
      <div style={{
        position: "absolute", inset: 0,
        background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.15) 55%, transparent 100%)",
      }} />
      <div style={{ position: "absolute", left: 20, right: 20, bottom: 20, display: "flex", flexDirection: "column", gap: 4 }}>
        {item.title && (
          <p style={{ margin: 0, fontFamily: "Urbanist, sans-serif", fontSize: "30px", fontWeight: 700, color: "#fff", lineHeight: 1.3 }}>
            {item.title}
          </p>
        )}
        {item.description && (
          <p style={{ margin: 0, fontFamily: "Inter, sans-serif", fontSize: "13px", fontWeight: 400, color: "rgba(255,255,255,0.85)", lineHeight: 1.5 }}>
            {item.description}
          </p>
        )}
        {item.tag && (
          <div style={{ marginTop: 8, display: "inline-flex", alignSelf: "flex-start", padding: "4px 12px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.25)", backdropFilter: "blur(4px)" }}>
            <span style={{ fontFamily: "Inter, sans-serif", fontSize: "13px", fontWeight: 600, color: "#fff" }}>
              # {item.tag}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Mobile card ───────────────────────────────────────────────────────────────
function ProjectCardMobile({ item }: { item: InspirationItem }) {
  const { t } = useTheme();
  const src = getImgSrc(item.url);
  return (
    <div style={{ width: "100%", display: "flex", flexDirection: "column" }}>
      <div style={{ borderRadius: 12, overflow: "hidden", width: "100%", height: "140px", flexShrink: 0 }}>
        <img src={src} alt={item.alt ?? item.title ?? ""} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
      </div>
      <div style={{ padding: "8px 2px 4px", display: "flex", flexDirection: "column", gap: 3 }}>
        {item.tag && (
          <span style={{
            display: "inline-block", padding: "2px 7px", borderRadius: 4,
            border: `1px solid ${t.line}`, fontFamily: "Inter, sans-serif",
            fontSize: "10px", fontWeight: 600, color: t.muted,
            alignSelf: "flex-start", marginBottom: 2,
          }}>
            # {item.tag}
          </span>
        )}
        {item.title && (
          <p style={{ margin: 0, fontFamily: "Urbanist, sans-serif", fontSize: "13px", fontWeight: 700, color: t.text, lineHeight: 1.25 }}>
            {item.title}
          </p>
        )}
        {item.description && (
          <p style={{ margin: 0, fontFamily: "Inter, sans-serif", fontSize: "11px", fontWeight: 400, color: t.muted, lineHeight: 1.45 }}>
            {item.description}
          </p>
        )}
      </div>
    </div>
  );
}

// ── Section ───────────────────────────────────────────────────────────────────
export default function Section5() {
  const { t } = useTheme();
  const [items, setItems] = useState<InspirationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    api.get<any>("/api/inspiration")
      .then(res => setItems((res.data ?? []).slice(0, 6)))
      .finally(() => setLoading(false));
  }, []);

  // Skeleton placeholder items for loading state
  const skeletonDesktop = (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "30px", alignItems: "start" }}>
      {[0, 1, 2].map(col => (
        <div key={col} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {[0, 1].map(row => (
            <div key={row} style={{
              borderRadius: 16, background: t.bg2,
              paddingBottom: row === 0 ? "130%" : "90%",
              animation: "pulse 1.4s ease-in-out infinite",
            }} />
          ))}
        </div>
      ))}
      <style>{`@keyframes pulse { 0%,100%{opacity:.4} 50%{opacity:.8} }`}</style>
    </div>
  );

  return (
    <div style={{ width: "100%", backgroundColor: t.bg }}>

      {/* ══ DESKTOP ══ */}
      <div className="hidden md:block" style={{ width: "72.91%", margin: "0 auto", padding: "60px 0 80px" }}>

        {/* Hero banner */}
        <div style={{ position: "relative", width: "100%", height: 280, borderRadius: 20, overflow: "hidden", marginBottom: 48 }}>
          <img src={rose} alt="Nos derniers projets" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", opacity: 0.5 }} />
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, textAlign: "center", padding: "0 40px" }}>
            <span style={{ fontFamily: "Inter, sans-serif", fontSize: "13px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: t.text }}>
              Réalisations
            </span>
            <h2 style={{ margin: 0, fontFamily: "Urbanist, sans-serif", fontSize: "42px", fontWeight: 300, textTransform: "uppercase", lineHeight: 1.03, color: t.text }}>
              Nos derniers <span style={{ fontWeight: 600 }}>projets</span>
            </h2>
            <p style={{ margin: 0, maxWidth: 480, fontFamily: "Inter, sans-serif", fontSize: "15px", fontWeight: 300, color: t.text, lineHeight: 1.6 }}>
              Découvrez comment nous avons transformé les plus grands événements d&apos;Europe.
            </p>
          </div>
        </div>

        {/* Grid */}
        {loading ? skeletonDesktop : items.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "30px", alignItems: "start" }}>
            {[0, 1, 2].map(col => (
              <div key={col} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {items.slice(col * 2, col * 2 + 2).map(item => (
                  <ProjectCard key={item.id} item={item} />
                ))}
              </div>
            ))}
          </div>
        )}

        {/* Button */}
        <div style={{ display: "flex", justifyContent: "center", marginTop: 48 }}>
          <Link to="/inspiration" className="hero-btn-primary" style={{ textDecoration: "none" }}>Plus de Projets & Réalisations</Link>
        </div>
      </div>

      {/* ══ MOBILE ══ */}
      <div className="md:hidden" style={{ padding: "0 0 48px", position: "relative" }}>
        <img src={rose} alt="" aria-hidden style={{ position: "absolute", zIndex: 2, top: "2.5%", left: 0, width: "100%", height: "260px", objectFit: "cover", opacity: 0.5, pointerEvents: "none" }} />

        <div style={{ padding: "20% 6% 32px", position: "relative", zIndex: 3 }}>
          <h2 style={{ margin: "0 0 12px", lineHeight: 1.05 }}>
            <span style={{ color: t.text, fontSize: "36px", fontWeight: 600, textTransform: "uppercase", fontFamily: "Urbanist, sans-serif", display: "block", transition: "color 0.3s" }}>Nos derniers</span>
            <span style={{ color: t.text, fontSize: "36px", fontWeight: 300, textTransform: "uppercase", fontFamily: "Urbanist, sans-serif", display: "block", transition: "color 0.3s" }}>projets</span>
          </h2>
          <p style={{ color: t.muted, fontSize: "14px", fontFamily: "Inter, sans-serif", fontWeight: 300, lineHeight: "21px", margin: 0, maxWidth: "300px", transition: "color 0.3s" }}>
            Découvrez comment nous avons transformé les plus grands événements d&apos;Europe.
          </p>
        </div>

        {loading ? (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px 10px", padding: "0 16px" }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} style={{ borderRadius: 12, background: t.bg2, paddingBottom: "100%", animation: "pulse 1.4s ease-in-out infinite" }} />
            ))}
            <style>{`@keyframes pulse { 0%,100%{opacity:.4} 50%{opacity:.8} }`}</style>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px 10px", padding: "0 16px", alignItems: "start" }}>
            {items.map(item => (
              <ProjectCardMobile key={item.id} item={item} />
            ))}
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "center", marginTop: 36, padding: "0 16px" }}>
          <Link to="/inspiration" className="hero-btn-primary" style={{ textDecoration: "none" }}>Plus d&apos;inspiration</Link>
        </div>
      </div>

    </div>
  );
}