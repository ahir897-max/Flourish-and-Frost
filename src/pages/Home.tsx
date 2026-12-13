import { type Page } from "../App";
import helloKittyImg from "../imports/384635624448194478.jpg";
import logoImg from "../imports/WhatsApp_Image_2026-09-15_at_9.11.33_PM__1_.jpeg";

interface Props {
  navigate: (page: Page) => void;
}

export default function Home({ navigate }: Props) {
  return (
    <div className="flex flex-col gap-0">
      {/* Hero */}
      <section
        className="relative min-h-[92vh] flex flex-col items-center justify-center text-center px-6 py-20 overflow-hidden"
        style={{ background: "linear-gradient(160deg, #FFD3E4 0%, #FFF1E1 60%)" }}
      >
        {/* Decorative blobs */}
        <div className="absolute top-8 left-8 w-32 h-32 rounded-full opacity-40" style={{ background: "#FFD3E4" }} />
        <div className="absolute bottom-16 right-10 w-48 h-48 rounded-full opacity-30" style={{ background: "#FFD3E4" }} />
        <div className="absolute top-1/2 left-4 w-16 h-16 rounded-full opacity-20" style={{ background: "#D6336C" }} />

        {/* Hello Kitty — left */}
        <img
          src={helloKittyImg}
          alt=""
          aria-hidden="true"
          className="absolute bottom-0 left-0 w-44 md:w-64 pointer-events-none select-none"
          style={{
            mixBlendMode: "multiply",
            opacity: 0.75,
            maskImage: "radial-gradient(ellipse 80% 90% at 40% 80%, black 30%, transparent 75%)",
            WebkitMaskImage: "radial-gradient(ellipse 80% 90% at 40% 80%, black 30%, transparent 75%)",
          }}
        />
        {/* Hello Kitty — right (mirrored) */}
        <img
          src={helloKittyImg}
          alt=""
          aria-hidden="true"
          className="absolute bottom-0 right-0 w-44 md:w-64 pointer-events-none select-none"
          style={{
            mixBlendMode: "multiply",
            opacity: 0.75,
            transform: "scaleX(-1)",
            maskImage: "radial-gradient(ellipse 80% 90% at 40% 80%, black 30%, transparent 75%)",
            WebkitMaskImage: "radial-gradient(ellipse 80% 90% at 40% 80%, black 30%, transparent 75%)",
          }}
        />


        {/* Logo */}
        <div className="relative mb-2">
          <img
            src={logoImg}
            alt="Flourish and Frost logo"
            className="w-48 h-48 md:w-56 md:h-56 rounded-3xl object-cover shadow-xl mx-auto"
            style={{ border: "4px solid #FFD3E4" }}
          />
        </div>

        <h1
          className="text-6xl md:text-8xl font-bold mb-4 leading-tight"
          style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}
        >
          Flourish & Frost
        </h1>
        <p className="text-xl md:text-2xl mb-8 max-w-md" style={{ color: "#7A5568", fontFamily: "'Quicksand', sans-serif", fontWeight: 600 }}>
          Handcrafted cakes made with love, whiskers, and a whole lot of butter 🐾
        </p>
        <button
          onClick={() => navigate("order")}
          className="px-10 py-4 text-lg font-bold rounded-full shadow-lg transition-all duration-200 hover:scale-105 active:scale-95"
          style={{ background: "#D6336C", color: "#fff", fontFamily: "'Fredoka', sans-serif", letterSpacing: "0.02em" }}
        >
          Place an Order
        </button>

        {/* Gold paw divider */}
        <div className="absolute bottom-6 flex gap-4" style={{ color: "#F2B705" }}>
          <span className="text-xl opacity-60">🐾</span>
          <span className="text-xl opacity-40">🐾</span>
          <span className="text-xl opacity-60">🐾</span>
        </div>
      </section>

      {/* Highlights row */}
      <section className="py-16 px-6" style={{ background: "#FFF1E1" }}>
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: "🌸", title: "Fresh Daily", desc: "Every cake is baked fresh to order — no sitting on a shelf. Ever." },
            { icon: "🎨", title: "Custom Designs", desc: "Your dream cake, sketched and sculpted just for you. We make it happen." },
            { icon: "🏠", title: "Self Pickup", desc: "Pick up your cake fresh from our kitchen at your chosen date and time." },
          ].map((item) => (
            <div
              key={item.title}
              className="flex flex-col items-center text-center p-8 rounded-3xl shadow-sm hover:shadow-md transition-shadow"
              style={{ background: "#fff", border: "2px solid #FFD3E4" }}
            >
              <span className="text-5xl mb-4">{item.icon}</span>
              <h3 className="text-xl font-bold mb-2" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: "#7A5568" }}>
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Order tracking widget */}
      <section className="py-12 px-6" style={{ background: "#FFD3E4" }}>
        <div className="max-w-md mx-auto">
          <div className="rounded-3xl p-8 shadow-md" style={{ background: "#fff", border: "2px solid #D6336C" }}>
            <div className="flex items-center gap-3 mb-6">
              <span className="text-3xl">📦</span>
              <h2 className="text-2xl font-bold" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
                Track Your Order
              </h2>
            </div>
            <div className="rounded-2xl p-4 mb-4" style={{ background: "#FFF1E1" }}>
              <p className="text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: "#7A5568" }}>
                Delivery address on file
              </p>
              <p className="font-semibold" style={{ color: "#4A2E3B" }}>
                40, Dolkhola Road
              </p>
              <p className="text-sm" style={{ color: "#7A5568" }}>Khulna</p>
            </div>
            <div className="flex items-center gap-3 mb-4">
              <div className="flex-1 h-2 rounded-full" style={{ background: "#FFD3E4" }}>
                <div className="h-2 rounded-full" style={{ background: "#D6336C", width: "65%" }} />
              </div>
              <span className="text-sm font-semibold" style={{ color: "#D6336C" }}>In progress</span>
            </div>
            <p className="text-sm" style={{ color: "#7A5568" }}>
              🐾 Your custom birthday cake is being decorated. Estimated delivery: <strong>Tomorrow, 11 AM</strong>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
