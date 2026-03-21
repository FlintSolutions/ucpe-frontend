import { useTheme } from "../context/ThemeContext";
import rose from "../assets/rose.webp";
// import img1 from "../assets/section5/img1.png";
import img1 from "../assets/section5/img1.webp";
// import img2 from "../assets/section5/img2.png";
import img2 from "../assets/section5/img2.webp";
// import img3 from "../assets/section5/img3.png";
import img3 from "../assets/section5/img3.webp";
// import img4 from "../assets/section5/img4.png";
import img4 from "../assets/section5/img4.webp";
// import img5 from "../assets/section5/img5.png";
import img5 from "../assets/section5/img5.webp";
// import img6 from "../assets/section5/img6.png";
import img6 from "../assets/section5/img6.webp";
import { Link } from "react-router-dom";

const PROJECTS = [
    { title: "Soirée d'entreprise", desc: "Décoration lumineuse tendance et moderne", tag: "# Décoration" },
    { title: "Street marketing", desc: "Total covering de véhicules promotionnels", tag: "# Signalétique" },
    { title: "Animation centre commercial", desc: "Une production professionnelle au cœur d'un centre commercial", tag: "# Production" },
    { title: "Le Palais des Congrès de Paris", desc: "Du transport à l'organisation", tag: "# Accueil" },
    { title: "Soirée d'entreprise", desc: "Une ambiance cosy et lumineuse", tag: "# Accueil" },
    { title: "Soirée de Gala au grand palais", desc: "Une production a la hauteur de ce lieu mythique", tag: "# Technique" },
];

const imgs = [img1, img2, img3, img4, img5, img6];

function ProjectCard({
    title, desc, tag, img,
    style,
}: {
    title: string; desc: string; tag: string;
    img: string;
    style?: React.CSSProperties;
}) {
    return (
        <div style={{
            position: "relative",
            borderRadius: 16,
            overflow: "hidden",
            width: "100%",
            ...style,
        }}>
            <img
                src={img}
                alt={title}
                style={{ width: "100%", height: "auto", display: "block" }}
            />
            <div style={{
                position: "absolute",
                inset: 0,
                background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.15) 55%, transparent 100%)",
            }} />
            <div style={{
                position: "absolute",
                left: 20,
                right: 20,
                bottom: 20,
                display: "flex",
                flexDirection: "column",
                gap: 4,
            }}>
                <p style={{
                    margin: 0,
                    fontFamily: "Urbanist, sans-serif",
                    fontSize: "30px",
                    fontWeight: 700,
                    color: "#fff",
                    lineHeight: 1.3,
                }}>
                    {title}
                </p>
                <p style={{
                    margin: 0,
                    fontFamily: "Inter, sans-serif",
                    fontSize: "13px",
                    fontWeight: 400,
                    color: "rgba(255,255,255,0.85)",
                    lineHeight: 1.5,
                }}>
                    {desc}
                </p>
                <div style={{
                    marginTop: 8,
                    display: "inline-flex",
                    alignSelf: "flex-start",
                    padding: "4px 12px",
                    borderRadius: 6,
                    border: "1px solid rgba(255,255,255,0.25)",
                    backdropFilter: "blur(4px)",
                }}>
                    <span style={{
                        fontFamily: "Inter, sans-serif",
                        fontSize: "13px",
                        fontWeight: 600,
                        color: "#fff",
                    }}>
                        {tag}
                    </span>
                </div>
            </div>
        </div>
    );
}

// ── Mobile card — fixed size image, text strictly below, no overlay ─────────
function ProjectCardMobile({
    title, desc, tag, img,
}: {
    title: string; desc: string; tag: string; img: string;
}) {
    const { t } = useTheme();
    return (
        <div style={{ width: "100%", display: "flex", flexDirection: "column" }}>
            {/* Image — fixed height, no overflow, no position:relative with absolute children */}
            <div style={{ borderRadius: 12, overflow: "hidden", width: "100%", height: "140px", flexShrink: 0 }}>
                <img
                    src={img}
                    alt={title}
                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                />
            </div>
            {/* Text — strictly below, never overlapping */}
            <div style={{ padding: "8px 2px 4px", display: "flex", flexDirection: "column", gap: 3 }}>
                <span style={{
                    display: "inline-block",
                    padding: "2px 7px",
                    borderRadius: 4,
                    border: `1px solid ${t.line}`,
                    fontFamily: "Inter, sans-serif",
                    fontSize: "10px",
                    fontWeight: 600,
                    color: t.muted,
                    alignSelf: "flex-start",
                    marginBottom: 2,
                }}>
                    {tag}
                </span>
                <p style={{
                    margin: 0,
                    fontFamily: "Urbanist, sans-serif",
                    fontSize: "13px",
                    fontWeight: 700,
                    color: t.text,
                    lineHeight: 1.25,
                }}>
                    {title}
                </p>
                <p style={{
                    margin: 0,
                    fontFamily: "Inter, sans-serif",
                    fontSize: "11px",
                    fontWeight: 400,
                    color: t.muted,
                    lineHeight: 1.45,
                }}>
                    {desc}
                </p>
            </div>
        </div>
    );
}

export default function Section5() {
    const { t } = useTheme();

    return (
        <div style={{ width: "100%", backgroundColor: t.bg }}>

            {/* ══════════════════════════════════════
                DESKTOP
            ══════════════════════════════════════ */}
            <div className="hidden md:block" style={{ width: "72.91%", margin: "0 auto", padding: "60px 0 80px" }}>

                {/* ── Hero banner ── */}
                <div style={{
                    position: "relative",
                    width: "100%",
                    height: 280,
                    borderRadius: 20,
                    overflow: "hidden",
                    marginBottom: 48,
                }}>
                    {/* Rose image at 50% opacity */}
                    <img
                        src={rose}
                        alt="Nos derniers projets"
                        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", opacity: 0.5 }}
                    />

                    {/* Text — t.text color, no overlay needed */}
                    <div style={{
                        position: "absolute",
                        inset: 0,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 12,
                        textAlign: "center",
                        padding: "0 40px",
                    }}>
                        <span style={{
                            fontFamily: "Inter, sans-serif",
                            fontSize: "13px",
                            fontWeight: 700,
                            textTransform: "uppercase",
                            letterSpacing: "0.12em",
                            color: t.text,
                        }}>
                            Réalisations
                        </span>
                        <h2 style={{
                            margin: 0,
                            fontFamily: "Urbanist, sans-serif",
                            fontSize: "42px",
                            fontWeight: 300,
                            textTransform: "uppercase",
                            lineHeight: 1.03,
                            color: t.text,
                        }}>
                            Nos derniers{" "}
                            <span style={{ fontWeight: 600 }}>projets</span>
                        </h2>
                        <p style={{
                            margin: 0,
                            maxWidth: 480,
                            fontFamily: "Inter, sans-serif",
                            fontSize: "15px",
                            fontWeight: 300,
                            color: t.text,
                            lineHeight: 1.6,
                        }}>
                            Découvrez comment nous avons transformé les plus grands événements d&apos;Europe.
                        </p>
                    </div>
                </div>

                {/* ── Pinterest grid — 3 cols ── */}
                <div style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 1fr",
                    gap: "30px",
                    alignItems: "start",
                }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        <ProjectCard title={PROJECTS[0].title} desc={PROJECTS[0].desc} tag={PROJECTS[0].tag} img={imgs[0]} />
                        <ProjectCard title={PROJECTS[1].title} desc={PROJECTS[1].desc} tag={PROJECTS[1].tag} img={imgs[1]} />
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        <ProjectCard title={PROJECTS[2].title} desc={PROJECTS[2].desc} tag={PROJECTS[2].tag} img={imgs[2]} />
                        <ProjectCard title={PROJECTS[3].title} desc={PROJECTS[3].desc} tag={PROJECTS[3].tag} img={imgs[3]} />
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        <ProjectCard title={PROJECTS[4].title} desc={PROJECTS[4].desc} tag={PROJECTS[4].tag} img={imgs[4]} />
                        <ProjectCard title={PROJECTS[5].title} desc={PROJECTS[5].desc} tag={PROJECTS[5].tag} img={imgs[5]} />
                    </div>
                </div>

                {/* ── Button ── */}
                <div style={{ display: "flex", justifyContent: "center", marginTop: 48 }}>
                    {/* <button className="hero-btn-primary">Plus d&apos;inspiration</button> */}
                    <Link to="/inspiration" className="hero-btn-primary" style={{ textDecoration: "none" }}>Plus d&apos;inspiration</Link>

                </div>

            </div>

            {/* ══════════════════════════════════════
                MOBILE
            ══════════════════════════════════════ */}
            <div className="md:hidden" style={{ padding: "0 0 48px", position: "relative" }}>

                {/* Rose image — user controls placement via top/left */}
                <img
                    src={rose}
                    alt=""
                    aria-hidden
                    style={{
                        position: "absolute",
                        zIndex: 2,
                        top: "2.5%",
                        left: 0,
                        width: "100%",
                        height: "260px",
                        objectFit: "cover",
                        opacity: 0.5,
                        pointerEvents: "none",
                    }}
                />

                {/* Title block */}
                <div style={{
                    padding: "20% 6% 32px", position: "relative",
                    zIndex: 3,
                }}>

                    <h2 style={{ margin: "0 0 12px", lineHeight: 1.05 }}>
                        <span style={{ color: t.text, fontSize: "36px", fontWeight: 600, textTransform: "uppercase", fontFamily: "Urbanist, sans-serif", display: "block", transition: "color 0.3s" }}>Nos derniers</span>
                        <span style={{ color: t.text, fontSize: "36px", fontWeight: 300, textTransform: "uppercase", fontFamily: "Urbanist, sans-serif", display: "block", transition: "color 0.3s" }}>projets</span>
                    </h2>
                    <p style={{ color: t.muted, fontSize: "14px", fontFamily: "Inter, sans-serif", fontWeight: 300, lineHeight: "21px", margin: 0, maxWidth: "300px", transition: "color 0.3s" }}>
                        Découvrez comment nous avons transformé les plus grands événements d&apos;Europe.
                    </p>
                </div>

                {/* 2-col grid — fixed height images, text below */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px 10px", padding: "0 16px", alignItems: "start" }}>
                    {PROJECTS.map((p, i) => (
                        <ProjectCardMobile key={i} title={p.title} desc={p.desc} tag={p.tag} img={imgs[i]} />
                    ))}
                </div>

                {/* Button */}
                <div style={{ display: "flex", justifyContent: "center", marginTop: 36, padding: "0 16px" }}>
                    {/* <button className="hero-btn-primary">Plus d&apos;inspiration</button> */}
                    <Link to="/inspiration" className="hero-btn-primary" style={{ textDecoration: "none" }}>Plus d&apos;inspiration</Link>

                </div>

            </div>

        </div>
    );
}