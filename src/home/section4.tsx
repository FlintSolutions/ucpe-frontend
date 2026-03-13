import { useTheme } from "../context/ThemeContext";
import rose from "../assets/rose.webp";
// import mainimg from "../assets/section4/mainimg.png";
import mainimg from "../assets/section4/mainimg.webp";

const ACCENT = "#E3177B";

const Section4 = () => {
  const { t } = useTheme();

  return (
    <div style={{
      position: "relative",
      width: "100%",
      background: t.bg,
      height: 996,
      paddingTop: 100,
      overflowX: "hidden",
    }}>

      {/* Rose — top left */}
      <img
        src={rose}
        alt=""
        style={{
          position: "absolute",
          top: 20,
          left: -550,
          width: 983,
          height: "auto",
        }}
      />

      <div style={{ width: "100%", height: "100%", position: "relative" }}>
        <div>

          {/* Headline */}
          <div style={{ width: 653, left: "50%", transform: "translateX(-50%)", top: 37, position: "absolute", textAlign: "center" }}>
            <span style={{ color: t.text, fontSize: 50, fontWeight: 300, textTransform: "uppercase", lineHeight: "51.47px", wordWrap: "break-word" }}>
              Vingt ans de savoir-faire{" "}
            </span>
            <span style={{ color: t.text, fontSize: 50, fontWeight: 700, textTransform: "uppercase", lineHeight: "51.47px", wordWrap: "break-word" }}>
              événementiel
            </span>
          </div>

          {/* Sub-description */}
          <div style={{ width: 599, left: "50%", transform: "translateX(-50%)", top: 159, position: "absolute", textAlign: "center" }}>
            <span style={{ color: t.text, fontSize: 16, fontWeight: 300, lineHeight: "24px", wordWrap: "break-word" }}>
              Nous avons équipé plus de{" "}
            </span>
            <span style={{ color: t.text, fontSize: 16, fontWeight: 700, lineHeight: "24px", wordWrap: "break-word" }}>
              trois mille événements
            </span>
            <span style={{ color: t.text, fontSize: 16, fontWeight: 300, lineHeight: "24px", wordWrap: "break-word" }}>
              {" "}en France et en Europe. Notre inventaire compte plus de dix mille références de matériel professionnel, livré et installé dans toute la région avec une précision sans faille.
            </span>
          </div>

          {/* UCPE badge */}
          <div
            style={{
              width: 45,
              height: 14,
              left: "50%",
              transform: "translateX(-50%)",
              top: 0,
              position: "absolute",
              background: ACCENT,
              borderRadius: 6,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontSize: 12,
              fontWeight: 700,
              textTransform: "uppercase",
              lineHeight: 1,
            }}
          >
            UCPE
          </div>

          {/* Main image */}
          <img
            src={mainimg}
            alt=""
            style={{
              position: "absolute",
              left: "50%",
              transform: "translateX(-50%)",
              top: 280,
              width: 570.55,
              height: "auto",
              borderRadius: 8,
            }}
          />

          {/* SVG 1 */}
          <svg
            style={{ position: "absolute", top: "34.5%", left: "28%" }}
            width="92" height="14" viewBox="0 0 92 14" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="77.5" width="14" height="14" rx="3" fill="#E3177B" />
            <path d="M84.5 8H0" stroke="#E3177B" />
          </svg>


          {/* SVG 2 */}
          <svg
            style={{ position: "absolute", top: "56%", left: "28%" }}
            width="344" height="43" viewBox="0 0 344 43" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="329.5" width="14" height="14" rx="3" fill="#E3177B" />
            <path d="M333 12L308.858 36.1421C305.107 39.8929 300.02 42 294.716 42H0" stroke="#E3177B" />
          </svg>


          {/* SVG 3 */}
          <svg
            style={{ position: "absolute", top: "39%", right: "27.7%" }}
            width="167" height="14" viewBox="0 0 167 14" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect width="14" height="14" rx="3" fill="#E3177B" />
            <path d="M8.5 7H166.5" stroke="#E3177B" />
          </svg>


          {/* SVG 4 */}
          <svg
            style={{ position: "absolute", top: "59%", right: "27.7%"  }}
            width="105" height="50" viewBox="0 0 105 50" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect y="36" width="14" height="14" rx="3" fill="#E3177B" />
            <path d="M11.5 39.5L44.6421 6.35787C48.3929 2.60714 53.4799 0.5 58.7843 0.5H104.5" stroke="#E3177B" />
          </svg>


          {/* Text 1 */}
          <div style={{ position: "absolute", top: "34%", left: "25%", color: t.text, fontSize: 16, fontWeight: 300, lineHeight: "24px" }}>
            Luxe
          </div>

          {/* Text 2 */}
          <div style={{ position: "absolute", top: "59%", left: "22.5%", color: t.text, fontSize: 16, fontWeight: 300, lineHeight: "24px" }}>
            Créativité
          </div>

          {/* Text 3 */}
          <div style={{ position: "absolute", top: "38.1%", right: "22.1%", color: t.text, fontSize: 16, fontWeight: 300, lineHeight: "24px" }}>
            Perfection
          </div>

          {/* Text 4 */}
          <div style={{ position: "absolute", top: "57.5%", right: "23.4%", color: t.text, fontSize: 16, fontWeight: 300, lineHeight: "24px" }}>
            Qualité
          </div>

        </div>
      </div>

      {/* Rose — bottom right */}
      <img
        src={rose}
        alt=""
        style={{
          position: "absolute",
          bottom: -60,
          right: -550,
          width: 983,
          height: "auto",
        }}
      />

    </div>
  );
};

export default Section4;