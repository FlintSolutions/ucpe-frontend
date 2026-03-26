import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { api } from "../services/api";
import { ArrowLeft, Clock3 } from "lucide-react";

interface BlogPost {
  id: number;
  slug: string;
  title: string;
  content: string;
  cover_url: string | null;
  tags: string | null;
  seo_title: string | null;
  seo_description: string | null;
  createdAt: string;
  updatedAt: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const API_URL = (import.meta as any).env?.VITE_API_URL ?? "";

function withBase(src?: string | null): string {
  if (!src) return "";
  if (src.startsWith("http")) return src;
  return `${API_URL}${src}`;
}

function useIsMobile() {
  const [v, setV] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const h = () => setV(window.innerWidth < 768);
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, []);

  return v;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function readingTime(html: string) {
  const text = stripHtml(html);
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export default function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { t } = useTheme();
  const isMobile = useIsMobile();

  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;

    api.get<{ success: boolean; data: BlogPost }>(`/api/blog/${slug}`)
      .then((res) => {
        const data = res.data;
        setPost(data);

        document.title = data.seo_title || data.title || "Blog";

        let metaDesc = document.querySelector('meta[name="description"]');
        if (!metaDesc) {
          metaDesc = document.createElement("meta");
          metaDesc.setAttribute("name", "description");
          document.head.appendChild(metaDesc);
        }
        metaDesc.setAttribute(
          "content",
          data.seo_description || stripHtml(data.content).slice(0, 155)
        );

        let canonical = document.querySelector('link[rel="canonical"]');
        if (!canonical) {
          canonical = document.createElement("link");
          canonical.setAttribute("rel", "canonical");
          document.head.appendChild(canonical);
        }
        canonical.setAttribute("href", `${window.location.origin}/blog/${data.slug}`);

        let robots = document.querySelector('meta[name="robots"]');
        if (!robots) {
          robots = document.createElement("meta");
          robots.setAttribute("name", "robots");
          document.head.appendChild(robots);
        }
        robots.setAttribute("content", "index,follow");
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: t.bg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: "32px",
            height: "32px",
            borderRadius: "50%",
            border: `2px solid ${t.line}`,
            borderTopColor: t.text,
            animation: "spin 0.8s linear infinite",
          }}
        />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (notFound || !post) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: t.bg,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "16px",
        }}
      >
        <p style={{ fontSize: "14px", color: t.muted }}>Article introuvable.</p>
        <button
          onClick={() => navigate("/blog")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            background: "none",
            border: `1px solid ${t.line}`,
            borderRadius: "8px",
            padding: "10px 16px",
            color: t.text,
            cursor: "pointer",
            fontSize: "13px",
            fontFamily: "inherit",
          }}
        >
          <ArrowLeft size={14} /> Retour au blog
        </button>
      </div>
    );
  }

  const tagList = post.tags ? post.tags.split(",").map((tag) => tag.trim()).filter(Boolean) : [];
  const readMinutes = readingTime(post.content);

  return (
    <div style={{ minHeight: "100vh", background: t.bg, paddingBottom: "100px" }}>
      <style>{`
        @keyframes fadeUp { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }

        .blog-content h1,
        .blog-content h2,
        .blog-content h3 {
          font-family: Urbanist, sans-serif;
          font-weight: 700;
          color: var(--blog-text);
          line-height: 1.2;
          margin: 1.8em 0 0.6em;
        }

        .blog-content h1 { font-size: 2em; }
        .blog-content h2 { font-size: 1.5em; }
        .blog-content h3 { font-size: 1.25em; }

        .blog-content p { margin: 0 0 1.2em; }
        .blog-content strong { font-weight: 700; }
        .blog-content em { font-style: italic; color: var(--blog-muted); }

        .blog-content blockquote {
          border-left: 3px solid var(--blog-text);
          margin: 1.2em 0;
          padding: 10px 16px;
          background: rgba(127,127,127,0.08);
          border-radius: 0 8px 8px 0;
          color: var(--blog-muted);
          font-style: italic;
        }

        .blog-content ul,
        .blog-content ol {
          padding-left: 1.5em;
          margin: 0 0 1.2em;
        }

        .blog-content li {
          margin: 0.35em 0;
        }

        .blog-content a {
          color: #60a5fa;
          text-decoration: underline;
        }

        .blog-content img {
          max-width: 100%;
          border-radius: 14px;
          margin: 1.4em 0;
        }

        .blog-content hr {
          border: none;
          border-top: 1px solid rgba(127,127,127,0.2);
          margin: 2em 0;
        }
      `}</style>

      {post.cover_url && (
        <div
          style={{
            width: "100%",
            height: isMobile ? "220px" : "420px",
            overflow: "hidden",
            position: "relative",
          }}
        >
          <img
            src={withBase(post.cover_url)}
            alt={post.title}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(to bottom, transparent 40%, rgba(0,0,0,0.3) 100%)",
            }}
          />
        </div>
      )}

      <div
        style={{
          width: isMobile ? "100%" : "72.91%",
          margin: "0 auto",
          padding: isMobile ? "0 16px" : "0",
          boxSizing: "border-box",
        }}
      >
        <div style={{ paddingTop: isMobile ? "16px" : "24px" }}>
          <button
            onClick={() => navigate("/blog")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "none",
              border: "none",
              cursor: "pointer",
              color: t.muted,
              fontSize: "12px",
              fontWeight: 600,
              fontFamily: "inherit",
              padding: 0,
              transition: "color 0.15s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = t.text)}
            onMouseLeave={(e) => (e.currentTarget.style.color = t.muted)}
          >
            <ArrowLeft size={13} />
            Retour au blog
          </button>
        </div>

        <article
          style={{
            paddingTop: isMobile ? "24px" : "36px",
            animation: "fadeUp 0.4s ease",
          }}
        >
          {tagList.length > 0 && (
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "14px" }}>
              {tagList.map((tag) => (
                <span
                  key={tag}
                  style={{
                    padding: "4px 10px",
                    borderRadius: "4px",
                    border: `1px solid ${t.line}`,
                    fontSize: "10px",
                    fontWeight: 700,
                    color: t.muted,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                  }}
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <h1
            style={{
              margin: "0 0 14px",
              fontFamily: "Urbanist, sans-serif",
              fontSize: isMobile ? "28px" : "48px",
              fontWeight: 800,
              color: t.text,
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
            }}
          >
            {post.title}
          </h1>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
              marginBottom: "28px",
            }}
          >
            <span style={{ fontSize: "12px", color: t.muted }}>{formatDate(post.createdAt)}</span>

            <span style={{ fontSize: "12px", color: t.muted, display: "flex", alignItems: "center", gap: "5px" }}>
              <Clock3 size={12} />
              {readMinutes} min de lecture
            </span>

            {post.updatedAt !== post.createdAt && (
              <span style={{ fontSize: "11px", color: t.muted, fontStyle: "italic" }}>
                · Mis à jour le {formatDate(post.updatedAt)}
              </span>
            )}
          </div>

          <div style={{ height: "1px", background: t.line, marginBottom: "28px" }} />

          <div
            className="blog-content"
            style={{
              fontSize: isMobile ? "15px" : "16px",
              color: t.text,
              lineHeight: 1.8,
              fontFamily: "inherit",
              ["--blog-text" as string]: t.text,
              ["--blog-muted" as string]: t.muted,
            }}
            dangerouslySetInnerHTML={{ __html: post.content }}
          />
        </article>
      </div>
    </div>
  );
}