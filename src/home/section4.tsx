import { useTheme } from "../context/ThemeContext";
// import rose from "../assets/rose.png";
// import rose from "../assets/rose.png";
import rose from "../assets/rose.webp";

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
          //  mixBlendMode: 'plus-lighter' ,
          position: "absolute",
          top: 0,
          left: -500,
          width: 983,
          height: "auto",
        }}
      />

      {/* Rose — bottom right */}
      <img
        src={rose}
        alt=""
        style={{
          position: "absolute",
          bottom: 0,
          right: -500,
          width: 983,
          height: "auto",
        }}
      />

    </div>
  );
};

export default Section4;