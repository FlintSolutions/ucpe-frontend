// import hero1 from "../assets/hero1.png";
import hero1 from "../assets/hero1.webp";
// import hero2 from "../assets/hero2.png";
import hero2 from "../assets/hero2.webp";
// import hero3 from "../assets/hero3.png";
import hero3 from "../assets/hero3.webp";
// import hero4 from "../assets/hero4.png";
import hero4 from "../assets/hero4.webp";
// import hero5 from "../assets/hero5.png";
import hero5 from "../assets/hero5.webp";
// import hero6 from "../assets/hero6.png";
import hero6 from "../assets/hero6.webp";
// import hero7 from "../assets/hero7.png";
import hero7 from "../assets/hero7.webp";
// import hero8 from "../assets/hero8.png";
import hero8 from "../assets/hero8.webp";
// import hero9 from "../assets/hero9.png";
import hero9 from "../assets/hero9.webp";

const IMG_W = 1350;
const IMG_H = 700;
const COL_GAP = 16;
const ROW_GAP = 16;

const columns = [
  {
    images: [hero1, hero2, hero3],
    positions: ["bottom right", "right center", "top right"],
  },
  {
    images: [hero4, hero5, hero6],
    positions: ["bottom center", "center center", "top center"],
  },
  {
    images: [hero7, hero8, hero9],
    positions: ["bottom left", "left center", "top left"],
  },
];

export default function Hero() {
  const totalW = IMG_W * 3 + COL_GAP * 2;
  const totalH = IMG_H * 3 + ROW_GAP * 2;

  return (
    <div
      className="relative w-full overflow-hidden"
      style={{ height: "990px", background: "#010302" }}
    >
      {/* Layer 1: images grid */}
      <div
        style={{
          position: "absolute",
          width: totalW,
          height: totalH,
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          display: "flex",
          flexDirection: "row",
          gap: COL_GAP,
        }}
      >
        {columns.map((col, ci) => (
          <div
            key={ci}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: ROW_GAP,
              width: IMG_W,
              flexShrink: 0,
              marginTop: ci !== 1 ? "1%" : 0,
            }}
          >
            {col.images.map((img, ii) => (
              <div
                key={ii}
                style={{
                  width: IMG_W,
                  height: IMG_H,
                  flexShrink: 0,
                  backgroundImage: `url(${img})`,
                  backgroundSize: "cover",
                  backgroundPosition: col.positions[ii],
                  borderRadius: 12,
                }}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Layer 2: full section dark overlay */}
      <div
        className="absolute inset-0"
        style={{ background: "#00000066" }}
      />

      {/* Layer 3: centered text content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-8">
        <h1 className="text-white text-[80px] font-bold leading-tight mb-4">
          Location de matériel<br />événementiel
        </h1>
        <p className="text-white/80 text-[20px] max-w-[60%] mb-8">
          Mobilier, son, lumière et structures pour tous vos événements.
          Nous équipons les plus grands événements d'Europe avec fiabilité et expertise.
        </p>
        <div className="flex items-center gap-4">
          <button className="bg-white text-black text-sm font-medium px-6 py-2.5 rounded hover:bg-gray-100 transition-colors">
            Demander un devis
          </button>
          <button className="text-white text-sm font-medium px-6 py-2.5 rounded border border-white/50 hover:bg-white/10 transition-colors">
            Voir le catalogue
          </button>
        </div>
      </div>
    </div>
  );
}