import { useState, useEffect, useRef } from "react";
// import Wedding from "../assets/Wedding.jpg";
import Wedding from "../assets/Wedding.webp";
// import fest from "../assets/fest.jpg";
import fest from "../assets/fest.webp";
import salon from "../assets/salon.webp";
// import gala from "../assets/gala.jpg";
import gala from "../assets/gala.webp";
// import entreprise from "../assets/entreprise.png";
import entreprise from "../assets/entreprise.webp";

const DURATION = 4000; // ms per slide

const slides = [
  { title: "Mariage", bg: Wedding },
  { title: "Soirée Gala", bg: gala },
  { title: "Soirée Entreprise", bg: entreprise },
  { title: "Salon & Exposition", bg: salon },
  { title: "Festival", bg: fest },
];

const Section4 = () => {
  const [current, setCurrent] = useState(0);
  const [progress, setProgress] = useState(0);
  // eslint-disable-next-line react-hooks/purity
  const startTimeRef = useRef<number>(Date.now());
  const rafRef = useRef<number>(0);

  const goTo = (index: number) => {
    setCurrent(index);
  // eslint-disable-next-line react-hooks/purity
    startTimeRef.current = Date.now();
    setProgress(0);
  };

  const prev = () => goTo(current === 0 ? slides.length - 1 : current - 1);
  const next = () => goTo(current === slides.length - 1 ? 0 : current + 1);

  useEffect(() => {
    const tick = () => {
      const elapsed = Date.now() - startTimeRef.current;
      const p = Math.min(elapsed / DURATION, 1);
      setProgress(p);

      if (p >= 1) {
        setCurrent((i) => (i === slides.length - 1 ? 0 : i + 1));
        startTimeRef.current = Date.now();
        setProgress(0);
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [current]);

  return (
    <div className="w-full" style={{ background: "#010302" }}>

      {/* Title above carousel */}
      <div className="max-w-[1400px] mx-auto pt-24 pb-10">
        <h2 className="text-white font-bold text-center" style={{ fontSize: "60px", lineHeight: 1.1 }}>
          Vingt ans de savoir-faire événementiel
        </h2>
      </div>

      {/* Carousel */}
      <div className="relative w-full overflow-hidden" style={{ height: "600px" }}>

        {/* Slides */}
        {slides.map((slide, i) => (
          <div
            key={i}
            className="absolute inset-0 transition-opacity duration-700"
            style={{
              backgroundImage: `url(${slide.bg})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              opacity: i === current ? 1 : 0,
              zIndex: i === current ? 1 : 0,
            }}
          >
            <div className="absolute inset-0 bg-black/40" />
          </div>
        ))}

        {/* Slide title */}
        <div className="absolute inset-0 flex items-center justify-center" style={{ zIndex: 2 }}>
          <h2 className="text-white font-bold text-center" style={{ fontSize: "60px", lineHeight: 1.1 }}>
            {slides[current].title}
          </h2>
        </div>

        {/* Bottom bar */}
        <div className="absolute bottom-8 left-0 right-0" style={{ zIndex: 2 }}>
          <div className="max-w-[1400px] mx-auto flex items-center justify-between">

            {/* Indicators with loading bar */}
            <div className="flex items-center gap-3">
              {slides.map((_, i) => (
                <button
                  key={i}
                  onClick={() => goTo(i)}
                  className="relative overflow-hidden"
                  style={{
                    width: "40px",
                    height: "4px",
                    borderRadius: "2px",
                    background: "rgba(255,255,255,0.25)",
                  }}
                >
                  {/* loading fill */}
                  <span
                    className="absolute top-0 left-0 h-full"
                    style={{
                      width: i === current ? `${progress * 100}%` : i < current ? "100%" : "0%",
                      background: "white",
                      borderRadius: "2px",
                      transition: i === current ? "none" : "width 0.3s",
                    }}
                  />
                </button>
              ))}
            </div>

            {/* Prev / Next buttons */}
            <div className="flex items-center gap-3">
              <button
                onClick={prev}
                className="px-5 py-2.5 rounded-xl border border-white/40 text-white text-sm font-medium hover:bg-white/10 transition-colors flex items-center gap-2"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
                Précédent
              </button>
              <button
                onClick={next}
                className="px-5 py-2.5 rounded-xl border border-white/40 text-white text-sm font-medium hover:bg-white/10 transition-colors flex items-center gap-2"
              >
                Suivant
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>

          </div>
        </div>

      </div>

      {/* Padding below carousel */}
      <div className="pb-24" />

    </div>
  );
};

export default Section4;