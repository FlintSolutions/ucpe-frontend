import { useTheme } from "../context/ThemeContext";
import Navbar from "../component/Navbar";
import Footer from "../home/Footer";
import { useEffect, useRef, useState } from "react";

const BASE_WIDTH = 1440;
const MOBILE_BREAKPOINT = 768;

function ZoomLayout({ children }: { children: React.ReactNode }) {
  const { t } = useTheme();
  const [zoom, setZoom] = useState(1);
  const [isMobile, setIsMobile] = useState(false);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scaledHeight, setScaledHeight] = useState<number | undefined>(undefined);

  useEffect(() => {
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.overflowX = "hidden";
    document.documentElement.style.overflowX = "hidden";
    document.body.style.maxWidth = "100vw";
    document.documentElement.style.maxWidth = "100vw";
    const update = () => {
      const mobile = window.innerWidth < MOBILE_BREAKPOINT;
      setIsMobile(mobile);
      setZoom(mobile ? 1 : window.innerWidth / BASE_WIDTH);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isMobile) { setScaledHeight(undefined); return; }
    const el = innerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScaledHeight(el.scrollHeight * zoom));
    ro.observe(el);
    return () => ro.disconnect();
  }, [zoom, isMobile]);

  return (
    <div style={{
      height: scaledHeight,
      backgroundColor: t.bg,
      transition: "background-color 0.3s ease",
      overflowY: "hidden",
      overflowX: "hidden",
      maxWidth: "100vw",
    }}>
      <div ref={innerRef} style={{
        width: isMobile ? "100%" : `${BASE_WIDTH}px`,
        zoom: isMobile ? 1 : zoom,
        transformOrigin: "top left",
        backgroundColor: t.bg,
        transition: "background-color 0.3s ease",
      }}>
        {children}
      </div>
    </div>
  );
}

const MentionsLegalesPage = () => {
  const { t } = useTheme();

  const sectionStyle: React.CSSProperties = {
    marginBottom: 32,
  };

  const titleStyle: React.CSSProperties = {
    fontSize: 16,
    fontWeight: 700,
    color: t.text,
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  };

  const textStyle: React.CSSProperties = {
    fontSize: 14,
    fontWeight: 400,
    color: t.text,
    lineHeight: "24px",
    margin: 0,
  };

  const flintStyle: React.CSSProperties = {
    color: "#E3458F",
    fontWeight: 600,
    textDecoration: "none",
  };

  return (
    <ZoomLayout>
      <Navbar />
      <div style={{ paddingTop: "80px", paddingBottom: "80px", backgroundColor: t.bg, minHeight: "100vh" }}>
        <div style={{  width: "72.91%", margin: "0 auto" }}>

          {/* Page title */}
          <h1 style={{ fontSize: 32, fontWeight: 800, color: t.text, marginBottom: 8, letterSpacing: "0.04em" }}>
            MENTIONS LÉGALES
          </h1>
          <p style={{ ...textStyle, fontWeight: 600, marginBottom: 40 }}>ucpe.fr</p>

          <p style={{ ...textStyle, marginBottom: 40 }}>
            Conformément aux dispositions des articles 6-III de la loi n°2004-575 du 21 juin 2004 pour la confiance dans l'économie numérique, ucpe.fr vous informe des mentions légales suivantes :
          </p>

          {/* Éditeur */}
          <div style={sectionStyle}>
            <p style={titleStyle}>Éditeur du site web</p>
            <p style={textStyle}>
              UCPE Le site ucpe.fr appartient à Monsieur Fabrice DENEUCHATEL : 9 Allée des Devodes, 91160 Saulx-les-Chartreux
            </p>
          </div>

          {/* Immatriculation */}
          <div style={sectionStyle}>
            <p style={titleStyle}>Immatriculation</p>
            <p style={textStyle}>Numéro de SIRET : 450 276 704 00050</p>
          </div>

          {/* Directeur */}
          <div style={sectionStyle}>
            <p style={titleStyle}>Directeur de la publication</p>
            <p style={textStyle}>
              Monsieur Fabrice DENEUCHATEL — Première mise en ligne le lundi 25 Novembre 2019
            </p>
          </div>

          {/* Contact */}
          <div style={sectionStyle}>
            <p style={titleStyle}>Contact direct</p>
            <p style={textStyle}>
              E-mail : fabrice@ucpe.fr<br />
              Tél : 09 52 36 68 69<br />
              Fax : 09 57 36 68 69
            </p>
          </div>

          {/* CNIL */}
          <div style={sectionStyle}>
            <p style={titleStyle}>Déclaration à la CNIL</p>
            <p style={textStyle}>
              Depuis 2006, les sites internet n'ont plus besoin d'être déclarés en tant que tel à la CNIL. Les traitements de données personnelles ou nominatives collectées sur ce site par le biais de formulaires en ligne : nom, prénom, adresse, numéro de téléphone, adresse électronique font l'objet d'une dérogation définie dans la « Délibération n°2006-138 du 09/05/2006 décidant de la dispense de déclaration des traitements constitués à des fins d'information ou de communication externe ». Ce site ne dispose donc pas de numéro de déclaration CNIL.
            </p>
          </div>

          {/* Propriété intellectuelle */}
          <div style={sectionStyle}>
            <p style={titleStyle}>Propriété intellectuelle</p>
            <p style={{ ...textStyle, marginBottom: 16 }}>
              Le contenu (textes, logo, illustrations, images, vidéos et sons) dont le site ucpe.fr est composé, est la propriété exclusive de Monsieur Fabrice DENEUCHATEL, propriétaire de ucpe.fr. Le logiciel, l'architecture, la structure technique et les codes sources (PHP, HTML, Javascript, CSS), ayant permis la création du site ucpe.fr, sont la propriété exclusive de Monsieur Fabrice DENEUCHATEL. Toute représentation totale ou partielle du site ucpe.fr et de son contenu, par quelques procédés que ce soient, sans l'autorisation préalable expresse de Monsieur Fabrice DENEUCHATEL est interdite et constituerait une contrefaçon sanctionnée par les articles L.335-2 et suivants du Code de la propriété intellectuelle.
            </p>
            <p style={{ ...textStyle, marginBottom: 12 }}>Néanmoins, par principe sont autorisés, sans accord express préalable :</p>
            <ul style={{ ...textStyle, paddingLeft: 20, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
              <li>
                La citation, respectant le droit moral de l'auteur par l'indication de son nom et de la source. La citation est nécessairement courte, cette notion s'appréciant tant par rapport à la publication dont elle est extraite que par rapport à celle dans laquelle elle est introduite. La citation illustre un propos et ne doit pas concurrencer la publication à laquelle elle est empruntée. La multiplication des citations, aboutissant à une anthologie, est considérée comme une œuvre dérivée, et donc soumise à l'accord préalable de l'auteur ou de l'ayant droit.
              </li>
              <li>
                La création d'un lien, à la condition impérative que ce lien ouvre une nouvelle fenêtre du navigateur et que la page atteinte par le lien ne soit pas imbriquée à l'intérieur d'autres pages, en particulier par voie de cadres (ou frames), appartenant au site appelant que cette ou ces page(s) apparaisse(nt) dans une page entière sous l'URL http://ucpe.fr.
              </li>
            </ul>
            <p style={{ ...textStyle, marginTop: 16, marginBottom: 12 }}>Dans les autres cas :</p>
            <ul style={{ ...textStyle, paddingLeft: 20, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
              <li>Si vous souhaitez afficher le logo de ucpe.fr.</li>
              <li>Si le contenu du site ucpe.fr doit s'intégrer dans la navigation de votre site, en particulier par voie de cadres (ou frames).</li>
              <li>Si l'accès aux pages contenant le lien vers le site ucpe.fr n'est pas gratuit.</li>
            </ul>
            <p style={{ ...textStyle, marginTop: 16, marginBottom: 12 }}>
              Vous devez impérativement demander l'autorisation expresse de Monsieur Fabrice DENEUCHATEL, propriétaire du site ucpe.fr :
            </p>
            <ul style={{ ...textStyle, paddingLeft: 20, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
              <li>Par mail : fabrice [at] ucpe.fr</li>
              <li>Ou en écrivant à ucpe.fr par courrier à l'adresse suivante :</li>
              <li>UCPE 17 avenue Salvador Allende 91160 Saulx-les-Chartreux France</li>
            </ul>
          </div>

          {/* Webdesign */}
          <div style={sectionStyle}>
            <p style={titleStyle}>Webdesign</p>
            <p style={textStyle}>
              <a href="https://flint.ma" target="_blank" rel="noopener noreferrer" style={flintStyle}>
                Flint Solutions
              </a>
            </p>
          </div>

          {/* Développement */}
          <div style={{ ...sectionStyle, marginBottom: 0 }}>
            <p style={titleStyle}>Développement</p>
            <p style={textStyle}>
              <a href="https://flint.ma" target="_blank" rel="noopener noreferrer" style={flintStyle}>
                Flint Solutions
              </a>
            </p>
          </div>

        </div>
      </div>
      <Footer />
    </ZoomLayout>
  );
};

export default MentionsLegalesPage;