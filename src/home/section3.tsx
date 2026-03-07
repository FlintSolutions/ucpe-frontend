// import bg from "../assets/section3.png";
import bg from "../assets/section3.webp";

const Section3 = () => {
  return (
    <div
      className="relative w-full h-[500px]"
      style={{
        backgroundImage: `url(${bg})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="absolute inset-0 bg-black/50" />

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-8">
        <h2 className="text-white text-[80px] font-bold leading-tight mb-4">
          À propos de nous
        </h2>
        <p className="text-white/80 text-[20px] max-w-[40%]">
          Depuis plus de vingt ans, UCPE équipe les plus beaux événements de France et
          d'Europe. Notre expertise couvre les événements corporate, les mariages
          prestigieux et les grands festivals.
        </p>
      </div>
    </div>
  );
};

export default Section3;