import { useEffect, useState } from "react";

function highlight(xml: string): string {
  return xml
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/(&lt;\?[^?]*\?&gt;)/g, '<span class="xml-decl">$1</span>')
    .replace(/(&lt;\/?[\w:-]+)((?:\s+[\w:-]+="[^"]*")*)/g, (_, tag, attrs) => {
      const hAttrs = attrs.replace(
        /([\w:-]+)=("[^"]*")/g,
        '<span class="xml-attr">$1</span>=<span class="xml-val">$2</span>'
      );
      return `<span class="xml-tag">${tag}</span>${hAttrs}`;
    });
}

function formatXml(xml: string): string {
  let depth = 0, out = "", i = 0;
  const indent = () => "  ".repeat(depth);
  xml = xml.trim();
  while (i < xml.length) {
    if (xml[i] === "<") {
      const end = xml.indexOf(">", i);
      const tag = xml.slice(i, end + 1);
      const isClose = tag.startsWith("</");
      const isSelf = tag.endsWith("/>");
      const isDecl = tag.startsWith("<?");
      const isComment = tag.startsWith("<!--");
      if (isClose) depth = Math.max(0, depth - 1);
      out += (out ? "\n" : "") + indent() + tag;
      if (!isClose && !isSelf && !isDecl && !isComment) depth++;
      i = end + 1;
    } else {
      const end = xml.indexOf("<", i);
      const text = (end === -1 ? xml.slice(i) : xml.slice(i, end)).trim();
      if (text) out += text;
      i = end === -1 ? xml.length : end;
    }
  }
  return out;
}

const BACKEND_URL = import.meta.env.VITE_API_URL + "/sitemap.xml";

export default function SitemapViewer() {
  const [xml, setXml] = useState("");
  const [urlCount, setUrlCount] = useState(0);
  const [fetchTime, setFetchTime] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const fetchSitemap = async () => {
    setLoading(true);
    setError("");
    setXml("");
    const t0 = performance.now();
    try {
      const res = await fetch(BACKEND_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
      const text = await res.text();
      setFetchTime(Math.round(performance.now() - t0));
      setXml(formatXml(text));
      setUrlCount((text.match(/<loc>/g) ?? []).length);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSitemap(); }, []);

  const handleCopy = () => {
    navigator.clipboard.writeText(xml).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <div style={{ maxWidth: 860, margin: "2rem auto", padding: "0 1rem" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <h1 style={{ fontSize: 18, fontWeight: 500, margin: 0 }}>sitemap.xml</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={handleCopy} disabled={!xml}>
            {copied ? "✓ Copied" : "Copy"}
          </button>
          <button onClick={fetchSitemap} disabled={loading}>
            {loading ? "Loading…" : "Reload"}
          </button>
        </div>
      </div>

      {error && (
        <div style={{ background: "#fff0f0", border: "1px solid #f5c1c1", borderRadius: 8, padding: "10px 14px", fontSize: 13, color: "#a32d2d", marginBottom: 10 }}>
          {error} — check your backend is running and CORS is enabled.
        </div>
      )}

      <div style={{ background: "#f7f7f5", border: "1px solid #e0e0d8", borderRadius: 12, overflow: "auto", maxHeight: 560 }}>
        <pre
          style={{ margin: 0, padding: "1.25rem", fontFamily: "monospace", fontSize: 13, lineHeight: 1.65, whiteSpace: "pre" }}
          dangerouslySetInnerHTML={{ __html: xml ? highlight(xml) : loading ? "Fetching…" : "" }}
        />
      </div>

      {xml && (
        <div style={{ marginTop: 8, display: "flex", justifyContent: "space-between", fontSize: 12, color: "#888" }}>
          <span>{urlCount} URLs</span>
          <span>{fetchTime} ms</span>
        </div>
      )}

      <style>{`
        .xml-tag  { color: #5b8dd9; }
        .xml-attr { color: #c7894f; }
        .xml-val  { color: #5a9e6f; }
        .xml-decl { color: #999; }
      `}</style>
    </div>
  );
}