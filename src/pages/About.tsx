import aboutHeroImg from "../imports/169236898494710592.jpg";
import aboutTeamImg from "../imports/WhatsApp_Image_2026-09-15_at_9.47.18_PM.jpeg";

export default function About() {
  return (
    <div className="flex flex-col gap-0">
      {/* Story hero */}
      <section
        className="relative py-20 px-6 overflow-hidden"
        style={{ background: "linear-gradient(160deg, #FFD3E4 0%, #FFF1E1 70%)" }}
      >
        {/* Hello Kitty — bottom right */}
        <img
          src={aboutHeroImg}
          alt=""
          aria-hidden="true"
          className="absolute bottom-0 right-0 w-44 md:w-60 pointer-events-none select-none"
          style={{
            mixBlendMode: "multiply",
            opacity: 0.85,
            maskImage: "radial-gradient(ellipse 85% 90% at 60% 80%, black 30%, transparent 75%)",
            WebkitMaskImage: "radial-gradient(ellipse 85% 90% at 60% 80%, black 30%, transparent 75%)",
          }}
        />
        {/* Hello Kitty — top left (mirrored) */}
        <img
          src={aboutHeroImg}
          alt=""
          aria-hidden="true"
          className="absolute top-0 left-0 w-32 md:w-44 pointer-events-none select-none"
          style={{
            mixBlendMode: "multiply",
            opacity: 0.6,
            transform: "scaleX(-1)",
            maskImage: "radial-gradient(ellipse 85% 90% at 40% 20%, black 30%, transparent 72%)",
            WebkitMaskImage: "radial-gradient(ellipse 85% 90% at 40% 20%, black 30%, transparent 72%)",
          }}
        />
        <div className="max-w-3xl mx-auto text-center relative z-10">
          <div className="flex justify-center gap-1 mb-4">
            <span className="text-3xl">🐾</span>
          </div>
          <h1
            className="text-5xl md:text-7xl font-bold mb-6"
            style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}
          >
            Our Story
          </h1>
          <p className="text-lg leading-relaxed" style={{ color: "#7A5568" }}>
            A little bit of flour, a lot of heart, and one very opinionated cat.
          </p>
        </div>
      </section>

      {/* Main story */}
      <section className="py-16 px-6" style={{ background: "#FFF1E1" }}>
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div>
            <img
              src={aboutTeamImg}
              alt="Tamanna holding a beautifully decorated custom cake"
              className="w-full rounded-3xl shadow-lg object-cover"
              style={{ border: "4px solid #FFD3E4", height: "420px" }}
            />
          </div>
          <div className="flex flex-col gap-5">
            <h2 className="text-3xl font-bold" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
              Hi, I'm Tamanna — and this is my little sugar world.
            </h2>
            <p className="leading-relaxed" style={{ color: "#7A5568" }}>
              I started baking cakes from my home kitchen in 2022, and it quickly became something I couldn't stop thinking about — the way a simple cake can make a birthday feel magical, a wedding unforgettable, or a Tuesday just a bit sweeter.
            </p>
            <p className="leading-relaxed" style={{ color: "#7A5568" }}>
              Every Flourish & Frost cake is made entirely by hand, from scratch. No shortcuts, no mixes. All my cakes are whipped cream based — light, soft, and never too heavy. I source everything from my local baking store, and my inspiration from the people I bake for. If you send me a mood board, a memory, or even just a color you love — I'll turn it into something beautiful.
            </p>
            <p className="leading-relaxed" style={{ color: "#7A5568" }}>
              The brand started as a joke between me and my best friend — "your cakes flourish and your frosting is frosty-perfect." The name stuck. The cat came later.
            </p>
            <div
              className="flex items-center gap-3 rounded-2xl p-4"
              style={{ background: "#FFD3E4" }}
            >
              <span className="text-3xl">💌</span>
              <p className="text-sm font-semibold" style={{ color: "#4A2E3B" }}>
                Every order gets a handwritten note — no exceptions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Meet our mascot */}
      <section className="py-16 px-6" style={{ background: "#fff" }}>
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-4" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>
            Meet Mochi
          </h2>
          <p className="mb-10 text-lg" style={{ color: "#7A5568" }}>
            Our official taste-tester, quality inspector, and the real creative director around here.
          </p>

          {/* Cat illustration */}
          <div className="relative inline-block">
            <div
              className="w-52 h-52 rounded-full flex items-center justify-center mx-auto shadow-xl"
              style={{ background: "linear-gradient(135deg, #FFD3E4, #FFF1E1)", border: "5px solid #D6336C" }}
            >
              {/* SVG cat illustration */}
              <svg viewBox="0 0 120 120" width="120" height="120" fill="none" xmlns="http://www.w3.org/2000/svg">
                {/* Body */}
                <ellipse cx="60" cy="80" rx="30" ry="28" fill="#FFD3E4" />
                {/* Head */}
                <circle cx="60" cy="52" r="26" fill="#FFD3E4" />
                {/* Left ear */}
                <polygon points="36,30 28,10 48,28" fill="#D6336C" />
                <polygon points="38,29 32,15 46,28" fill="#FFB3C8" />
                {/* Right ear */}
                <polygon points="84,30 92,10 72,28" fill="#D6336C" />
                <polygon points="82,29 88,15 74,28" fill="#FFB3C8" />
                {/* Face */}
                <circle cx="50" cy="50" r="5" fill="#4A2E3B" />
                <circle cx="70" cy="50" r="5" fill="#4A2E3B" />
                <circle cx="52" cy="49" r="2" fill="#fff" />
                <circle cx="72" cy="49" r="2" fill="#fff" />
                {/* Nose */}
                <ellipse cx="60" cy="58" rx="4" ry="3" fill="#D6336C" />
                {/* Mouth */}
                <path d="M57 61 Q60 65 63 61" stroke="#4A2E3B" strokeWidth="1.5" fill="none" strokeLinecap="round" />
                {/* Whiskers left */}
                <line x1="30" y1="57" x2="53" y2="59" stroke="#4A2E3B" strokeWidth="1" opacity="0.5" />
                <line x1="30" y1="61" x2="53" y2="61" stroke="#4A2E3B" strokeWidth="1" opacity="0.5" />
                {/* Whiskers right */}
                <line x1="90" y1="57" x2="67" y2="59" stroke="#4A2E3B" strokeWidth="1" opacity="0.5" />
                <line x1="90" y1="61" x2="67" y2="61" stroke="#4A2E3B" strokeWidth="1" opacity="0.5" />
                {/* Chef hat */}
                <rect x="44" y="28" width="32" height="6" rx="3" fill="#fff" />
                <rect x="50" y="10" width="20" height="20" rx="8" fill="#fff" />
                {/* Gold star on hat */}
                <text x="56" y="24" fontSize="10" fill="#F2B705">★</text>
                {/* Paws */}
                <ellipse cx="40" cy="100" rx="10" ry="8" fill="#FFD3E4" stroke="#D6336C" strokeWidth="1.5" />
                <ellipse cx="80" cy="100" rx="10" ry="8" fill="#FFD3E4" stroke="#D6336C" strokeWidth="1.5" />
                {/* Paw toes */}
                <circle cx="36" cy="96" r="3" fill="#FFB3C8" />
                <circle cx="40" cy="94" r="3" fill="#FFB3C8" />
                <circle cx="44" cy="96" r="3" fill="#FFB3C8" />
                <circle cx="76" cy="96" r="3" fill="#FFB3C8" />
                <circle cx="80" cy="94" r="3" fill="#FFB3C8" />
                <circle cx="84" cy="96" r="3" fill="#FFB3C8" />
              </svg>
            </div>
            {/* Gold accent */}
            <div className="absolute -top-2 -right-2 text-2xl">✨</div>
            <div className="absolute -bottom-2 -left-2 text-2xl">🐾</div>
          </div>

          <p className="mt-8 text-base italic" style={{ color: "#7A5568" }}>
            "Mochi showed up on the kitchen windowsill one rainy afternoon and never left. She has strong opinions about vanilla extract quantities."
          </p>
          <p className="mt-2 font-semibold" style={{ color: "#D6336C", fontFamily: "'Fredoka', sans-serif" }}>
            — Tamanna, Head Baker
          </p>
        </div>
      </section>
    </div>
  );
}
