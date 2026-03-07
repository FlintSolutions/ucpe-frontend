import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import s1 from "../assets/section2_1.webp";
import s2 from "../assets/section2_2.webp";
import s3 from "../assets/section2_3.webp";
import s4 from "../assets/section2_4.webp";
import s5 from "../assets/section2_5.webp";

gsap.registerPlugin(ScrollTrigger);

const Section2 = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const card1Ref = useRef<HTMLDivElement>(null);
  const card2Ref = useRef<HTMLDivElement>(null);
  const card3Ref = useRef<HTMLDivElement>(null);
  const card4Ref = useRef<HTMLDivElement>(null);
  const card5Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(headerRef.current, {
        scrollTrigger: { trigger: headerRef.current, start: "top 88%", once: true },
        y: 30,
        autoAlpha: 0,
        duration: 1,
        ease: "power2.out",
      });

      gsap.from(
        [card1Ref.current, card2Ref.current, card3Ref.current, card4Ref.current, card5Ref.current],
        {
          scrollTrigger: { trigger: card1Ref.current, start: "top 88%", once: true },
          y: 50,
          autoAlpha: 0,
          duration: 0.9,
          ease: "power2.out",
          stagger: 0.1,
          immediateRender: false,
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={sectionRef} className="w-full" style={{ background: "#010302" }}>
      <div className="max-w-[1400px] mx-auto py-28 flex flex-col items-center gap-20">

        {/* Header */}
        <div ref={headerRef} className="max-w-[768px] flex flex-col items-center gap-6 text-center" style={{ willChange: "transform, opacity" }}>
          <h2 className="text-white text-6xl font-bold leading-[72px]">
            Équipements pour tous les événements
          </h2>
          <p className="text-white/70 text-xl leading-8">
            Parcourez notre inventaire complet et trouvez exactement ce dont vous avez besoin.
          </p>
        </div>

        {/* Cards grid */}
        <div className="w-full flex justify-start items-start gap-8">

          {/* LEFT: Mobilier */}
          <div
            ref={card1Ref}
            className="w-[540px] shrink-0 self-stretch p-12 rounded-lg flex flex-col justify-center items-start gap-8 relative overflow-hidden"
            style={{ backgroundImage: `url(${s1})`, backgroundSize: "cover", backgroundPosition: "center", willChange: "transform, opacity" }}
          >
            <div className="absolute inset-0 bg-black/50 rounded-lg" />
            <div className="relative flex flex-col gap-6">
              <h3 className="text-white text-5xl font-bold leading-tight">Mobilier</h3>
              <p className="text-white/60 text-base leading-6">
                Assises, présentoirs, tables, séparations, luminaires, backstage, sol, jeux, déco et accueil.
              </p>
            </div>
            <button className="relative px-3 py-1.5 rounded-md border border-white/20 text-white text-lg font-medium hover:bg-white/10 transition-colors">
              Explorer
            </button>
          </div>

          {/* RIGHT: 2×2 grid */}
          <div className="flex-1 flex flex-col gap-8" style={{ height: "704px" }}>

            {/* Top row */}
            <div className="flex gap-8 flex-1">
              <div
                ref={card2Ref}
                className="flex-1 p-6 rounded-lg flex flex-col justify-between relative overflow-hidden"
                style={{ backgroundImage: `url(${s2})`, backgroundSize: "cover", backgroundPosition: "center" }}
              >
                <div className="absolute inset-0 bg-black/50 rounded-lg" />
                <div className="relative flex flex-col gap-2">
                  <h3 className="text-white text-3xl font-bold leading-tight">Technique</h3>
                  <p className="text-white/70 text-lg leading-7">
                    Scène, son, vidéo, informatique, éclairage & effet, structure.
                  </p>
                </div>
                <button className="relative self-start px-3 py-1.5 rounded-md border border-white/20 text-white text-lg font-medium hover:bg-white/10 transition-colors">
                  Explorer
                </button>
              </div>

              <div
                ref={card3Ref}
                className="flex-1 p-6 rounded-lg flex flex-col justify-between relative overflow-hidden"
                style={{ backgroundImage: `url(${s3})`, backgroundSize: "cover", backgroundPosition: "center" }}
              >
                <div className="absolute inset-0 bg-black/50 rounded-lg" />
                <div className="relative flex flex-col gap-2">
                  <h3 className="text-white text-3xl font-bold leading-tight">Signalétique et stands</h3>
                  <p className="text-white/70 text-lg leading-7">
                    Fond de scène, plv - ilv, signalétique, agencement, cadres alu modulaire, idées scéno.
                  </p>
                </div>
                <button className="relative self-start px-3 py-1.5 rounded-md border border-white/20 text-white text-lg font-medium hover:bg-white/10 transition-colors">
                  Explorer
                </button>
              </div>
            </div>

            {/* Bottom row */}
            <div className="flex gap-8 flex-1">
              <div
                ref={card4Ref}
                className="flex-1 p-6 rounded-lg flex flex-col justify-between relative overflow-hidden"
                style={{ backgroundImage: `url(${s4})`, backgroundSize: "cover", backgroundPosition: "center" }}
              >
                <div className="absolute inset-0 bg-black/50 rounded-lg" />
                <div className="relative flex flex-col gap-6">
                  <h3 className="text-white text-3xl font-bold leading-tight">Tentes et chauffage</h3>
                  <p className="text-white/70 text-lg leading-7">
                    Chauffages, tentes et accessoires tentes.
                  </p>
                </div>
                <button className="relative self-start px-3 py-1.5 rounded-md border border-white/20 text-white text-lg font-medium hover:bg-white/10 transition-colors">
                  Explorer
                </button>
              </div>

              <div
                ref={card5Ref}
                className="flex-1 p-6 rounded-lg flex flex-col justify-between relative overflow-hidden"
                style={{ backgroundImage: `url(${s5})`, backgroundSize: "cover", backgroundPosition: "center" }}
              >
                <div className="absolute inset-0 bg-black/50 rounded-lg" />
                <div className="relative flex flex-col gap-6">
                  <h3 className="text-white text-3xl font-bold leading-tight">Écologique</h3>
                  <p className="text-white/70 text-lg leading-7">
                    Gamme recyclée, gamme bois, gamme récup', gamme recyclable.
                  </p>
                </div>
                <button className="relative self-start px-3 py-1.5 rounded-md border border-white/20 text-white text-lg font-medium hover:bg-white/10 transition-colors">
                  Explorer
                </button>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default Section2;