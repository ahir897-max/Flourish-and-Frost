import { useEffect, useState } from "react";
import { type Page } from "../App";
import pricingBgImg from "../imports/31736372372623098.jpg";
import {
  getCurrentAccount,
  getPricingDetails,
  getProducts,
  savePricingDetails,
  saveProducts,
  type CakeProduct,
} from "../lib/accountAPI";

interface Props {
  navigate: (page: Page) => void;
  onSelectProduct: (id: string) => void;
}

interface PriceRow {
  id: string;
  label: string;
  price: string;
}

interface AddonRow {
  id: string;
  label: string;
  price: string;
}

const initialPrices: PriceRow[] = [
  { id: "4inch", label: "Mini – 4 inch", price: "" },
  { id: "6inch", label: "Classic – 6 inch (1 lb)", price: "" },
  { id: "8inch", label: "Grand – 8 inch (2 lb)", price: "" },
  { id: "tiered", label: "Tiered – 3 lb & above", price: "" },
];

const initialAddons: AddonRow[] = [
  { id: "design", label: "Customization / Design charge", price: "" },
  { id: "filling", label: "Strawberry filling", price: "" },
  { id: "fondant", label: "Fondant decorations", price: "" },
  { id: "gold", label: "Gold leaf accents", price: "" },
  { id: "topper", label: "Edible image topper", price: "" },
  { id: "message", label: "Custom message piped", price: "" },
];

const sizes = [
  {
    name: "Mini",
    id: "4inch",
    inch: "4 inch",
    weight: null,
    serves: "Serves 4–6",
    desc: "Sweet and petite — perfect for a small celebration or a lovely gift.",
    accent: false,
  },
  {
    name: "Classic",
    id: "6inch",
    inch: "6 inch",
    weight: "1 lb",
    serves: "Serves 8–10",
    desc: "Our most loved size. Ideal for birthdays and everyday celebrations.",
    accent: true,
  },
  {
    name: "Grand",
    id: "8inch",
    inch: "8 inch",
    weight: "2 lb",
    serves: "Serves 14–18",
    desc: "A showstopper for bigger gatherings and milestone moments.",
    accent: false,
  },
  {
    name: "Tiered",
    id: "tiered",
    inch: "Custom",
    weight: "3 lb+",
    serves: "Serves 30+",
    desc: "Two or three tiers, fully bespoke. Perfect for weddings and large events.",
    accent: false,
  },
];

const initialFlavours = [
  { id: "vanilla", name: "Vanilla", emoji: "🍦", price: "" },
  { id: "chocolate", name: "Chocolate", emoji: "🍫", price: "" },
  { id: "orange", name: "Orange", emoji: "🍊", price: "" },
  { id: "lemon", name: "Lemon", emoji: "🍋", price: "" },
  { id: "blueberry", name: "Blueberry", emoji: "🫐", price: "" },
  { id: "strawberry", name: "Strawberry (with or without filling)", emoji: "🍓", price: "" },
  { id: "black-forest", name: "Black Forest", emoji: "🖤", price: "" },
  { id: "white-forest", name: "White Forest", emoji: "🤍", price: "" },
  { id: "roshomalai", name: "Roshomalai", emoji: "🌸", price: "" },
  { id: "semi-choco", name: "Semi Coated Chocolate", emoji: "🍩", price: "" },
  { id: "full-choco", name: "Full Coated Chocolate", emoji: "🍫", price: "" },
  { id: "premium-vanilla", name: "Premium Vanilla", emoji: "✨", price: "" },
];

function EditablePrice({
  row,
  editing,
  onChange,
  dark,
}: {
  row: PriceRow | AddonRow;
  editing: boolean;
  onChange: (id: string, val: string) => void;
  dark?: boolean;
}) {
  return (
    <div
      className="flex items-center justify-between gap-4 px-4 py-3 rounded-2xl"
      style={{ background: dark ? "rgba(255,255,255,0.12)" : "#FFF1E1" }}
    >
      <span className="text-sm font-medium flex-1" style={{ color: dark ? "#fff" : "#4A2E3B" }}>
        {row.label}
      </span>
      {editing ? (
        <div className="flex items-center gap-1">
          <span className="text-sm font-bold" style={{ color: dark ? "#F2B705" : "#D6336C" }}>৳</span>
          <input
            type="text"
            value={row.price}
            onChange={(e) => onChange(row.id, e.target.value)}
            placeholder="—"
            className="w-20 px-2 py-1 rounded-xl border-2 outline-none text-sm font-bold text-center"
            style={{
              borderColor: dark ? "#F2B705" : "#FFD3E4",
              background: dark ? "rgba(255,255,255,0.15)" : "#fff",
              color: dark ? "#fff" : "#D6336C",
              fontFamily: "'Quicksand', sans-serif",
            }}
          />
        </div>
      ) : (
        <span className="font-bold text-sm" style={{ color: dark ? "#F2B705" : "#D6336C" }}>
          {row.price ? `৳${row.price}` : <span className="opacity-40">Not set</span>}
        </span>
      )}
    </div>
  );
}

export default function Pricing({ navigate, onSelectProduct }: Props) {
  const [prices, setPrices] = useState<PriceRow[]>(initialPrices);
  const [addons, setAddons] = useState<AddonRow[]>(initialAddons);
  const [flavours, setFlavours] = useState(initialFlavours);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [products, setProducts] = useState<CakeProduct[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    void getProducts().then(({ products: savedProducts }) => {
      setProducts(savedProducts);
      setPrices((current) => current.map((row) => {
        const product = savedProducts.find((item) => item.id === row.id);
        return product ? { ...row, price: String(product.price) } : row;
      }));
    }).catch(() => {});
    void getPricingDetails().then((details) => {
      setAddons(details.addons);
      setFlavours(details.flavours);
    }).catch(() => {});
    void getCurrentAccount().then((account) => setIsAdmin(account.role === "OWNER")).catch(() => setIsAdmin(false));
  }, []);

  const updatePrice = (id: string, val: string) =>
    setPrices((prev) => prev.map((r) => (r.id === id ? { ...r, price: val } : r)));
  const updateAddon = (id: string, val: string) =>
    setAddons((prev) => prev.map((r) => (r.id === id ? { ...r, price: val } : r)));
  const updateFlavourPrice = (id: string, val: string) =>
    setFlavours((prev) => prev.map((f) => (f.id === id ? { ...f, price: val } : f)));

  const handleSave = async () => {
    setSaveError("");
    try {
      const updatedProducts = products.map((product) => {
        const price = prices.find((row) => row.id === product.id)?.price;
        return price === undefined ? product : { ...product, price: Number(price) || 0 };
      });
      const [{ products: savedProducts }, savedDetails] = await Promise.all([
        saveProducts(updatedProducts),
        savePricingDetails({ addons, flavours }),
      ]);
      setProducts(savedProducts);
      setAddons(savedDetails.addons);
      setFlavours(savedDetails.flavours);
      setEditing(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save prices.");
    }
  };

  return (
    <div style={{ background: "#FFF1E1" }}>
      {/* Header */}
      <section
        className="relative py-14 px-6 text-center overflow-hidden"
        style={{ background: "linear-gradient(160deg, #FFD3E4 0%, #FFF1E1 80%)" }}
      >
        {/* Hello Kitty with cake — left */}
        <img
          src={pricingBgImg}
          alt=""
          aria-hidden="true"
          className="absolute bottom-0 left-0 w-40 md:w-56 pointer-events-none select-none"
          style={{
            mixBlendMode: "multiply",
            opacity: 0.88,
            maskImage: "radial-gradient(ellipse 85% 90% at 35% 80%, black 30%, transparent 75%)",
            WebkitMaskImage: "radial-gradient(ellipse 85% 90% at 35% 80%, black 30%, transparent 75%)",
          }}
        />
        {/* Hello Kitty with cake — right (mirrored) */}
        <img
          src={pricingBgImg}
          alt=""
          aria-hidden="true"
          className="absolute bottom-0 right-0 w-40 md:w-56 pointer-events-none select-none"
          style={{
            mixBlendMode: "multiply",
            opacity: 0.88,
            transform: "scaleX(-1)",
            maskImage: "radial-gradient(ellipse 85% 90% at 35% 80%, black 30%, transparent 75%)",
            WebkitMaskImage: "radial-gradient(ellipse 85% 90% at 35% 80%, black 30%, transparent 75%)",
          }}
        />
        <div className="relative z-10">
        <h1 className="text-5xl md:text-7xl font-bold mb-2" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>
          Pricing
        </h1>
        <p className="text-lg max-w-md mx-auto" style={{ color: "#7A5568" }}>
          All prices are estimates — your final quote is confirmed after design review.
        </p>

        <div className="mt-5 flex items-center justify-center gap-3">
          {isAdmin && (!editing ? (
            <button
              onClick={() => setEditing(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-semibold border-2 transition-all hover:bg-[#FFD3E4]"
              style={{ borderColor: "#D6336C", color: "#D6336C", background: "transparent" }}
            >
              ✏️ Edit Prices
            </button>
          ) : (
            <div className="flex gap-3">
              <button
                onClick={handleSave}
                className="px-6 py-2.5 rounded-2xl text-sm font-bold shadow-md transition-all hover:scale-105"
                style={{ background: "#D6336C", color: "#fff", fontFamily: "'Fredoka', sans-serif" }}
              >
                Save Prices
              </button>
              <button
                onClick={() => setEditing(false)}
                className="px-5 py-2.5 rounded-2xl text-sm font-semibold border-2 transition-all"
                style={{ borderColor: "#FFD3E4", color: "#7A5568", background: "transparent" }}
              >
                Cancel
              </button>
            </div>
          ))}
          {saved && (
            <span className="text-sm font-semibold" style={{ color: "#D6336C" }}>
              🐾 Prices saved!
            </span>
          )}
          {saveError && <span role="alert" className="text-sm font-semibold" style={{ color: "#B42318" }}>{saveError}</span>}
        </div>
        </div>
      </section>

      {/* Two-column layout */}
      <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">

        {/* LEFT — Pricing + Flavours */}
        <div className="flex flex-col gap-6">

          {/* Pricing table */}
          <div
            className="rounded-3xl p-7 shadow-sm"
            style={{
              background: "#fff",
              border: "2px solid #FFD3E4",
              outline: editing ? "2.5px dashed #F2B705" : "none",
            }}
          >
            <h2 className="text-2xl font-bold mb-5" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
              🎂 Cake Prices
            </h2>
            <div className="flex flex-col gap-2">
              {prices.map((row) => (
                <EditablePrice key={row.id} row={row} editing={editing} onChange={updatePrice} />
              ))}
            </div>
          </div>

          {/* Add-ons / charges */}
          <div
            className="rounded-3xl p-7 shadow-sm"
            style={{
              background: "#D6336C",
              outline: editing ? "2.5px dashed #F2B705" : "none",
            }}
          >
            <h2 className="text-2xl font-bold mb-5" style={{ fontFamily: "'Fredoka', sans-serif", color: "#fff" }}>
              ✨ Extras & Customization
            </h2>
            <div className="flex flex-col gap-2">
              {addons.map((row) => (
                <EditablePrice key={row.id} row={row} editing={editing} onChange={updateAddon} dark />
              ))}
            </div>
          </div>

          {/* Flavours */}
          <div
            className="rounded-3xl p-7 shadow-sm"
            style={{
              background: "#fff",
              border: "2px solid #FFD3E4",
              outline: editing ? "2.5px dashed #F2B705" : "none",
            }}
          >
            <h2 className="text-2xl font-bold mb-5" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
              🍰 Available Flavours
            </h2>
            <div className="flex flex-col gap-2">
              {flavours.map((f) => (
                <div key={f.id} className="flex items-center gap-3 px-4 py-2.5 rounded-2xl" style={{ background: "#FFF1E1" }}>
                  <span className="text-xl">{f.emoji}</span>
                  <span className="text-sm font-semibold flex-1" style={{ color: "#4A2E3B" }}>{f.name}</span>
                  {editing ? (
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-bold" style={{ color: "#D6336C" }}>৳</span>
                      <input
                        type="text"
                        value={f.price}
                        onChange={(e) => updateFlavourPrice(f.id, e.target.value)}
                        placeholder="—"
                        className="w-20 px-2 py-1 rounded-xl border-2 outline-none text-sm font-bold text-center"
                        style={{ borderColor: "#FFD3E4", background: "#fff", color: "#D6336C", fontFamily: "'Quicksand', sans-serif" }}
                      />
                    </div>
                  ) : (
                    <span className="text-sm font-bold" style={{ color: "#D6336C" }}>
                      {f.price ? `৳${f.price}` : <span className="opacity-40 font-normal text-xs">Not set</span>}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT — Sizes */}
        <div className="flex flex-col gap-5">
          <h2 className="text-2xl font-bold" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
            📐 Cake Sizes
          </h2>
          {sizes.map((s) => (
            <div
              key={s.name}
              className="rounded-3xl p-6 shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5"
              style={{
                background: s.accent ? "#D6336C" : "#fff",
                border: s.accent ? "none" : "2px solid #FFD3E4",
                color: s.accent ? "#fff" : "#4A2E3B",
              }}
            >
              {s.accent && (
                <div
                  className="text-xs font-bold px-3 py-1 rounded-full self-start inline-block mb-3"
                  style={{ background: "#F2B705", color: "#4A2E3B" }}
                >
                  ✨ Most popular
                </div>
              )}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-3xl font-bold" style={{ fontFamily: "'Fredoka', sans-serif" }}>
                    {s.name}
                  </h3>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <span
                      className="text-sm font-semibold px-3 py-1 rounded-full"
                      style={{ background: s.accent ? "rgba(255,255,255,0.2)" : "#FFD3E4", color: s.accent ? "#fff" : "#D6336C" }}
                    >
                      📏 {s.inch}
                    </span>
                    {s.weight && (
                      <span
                        className="text-sm font-semibold px-3 py-1 rounded-full"
                        style={{ background: s.accent ? "rgba(255,255,255,0.2)" : "#FFD3E4", color: s.accent ? "#fff" : "#D6336C" }}
                      >
                        ⚖️ {s.weight}
                      </span>
                    )}
                    <span
                      className="text-sm font-semibold px-3 py-1 rounded-full"
                      style={{ background: s.accent ? "#F2B705" : "#FFF1E1", color: "#4A2E3B" }}
                    >
                      👥 {s.serves}
                    </span>
                  </div>
                </div>
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0"
                  style={{ background: s.accent ? "rgba(255,255,255,0.2)" : "#FFF1E1" }}
                >
                  🎂
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed opacity-90">{s.desc}</p>
              <button
                onClick={() => {
                  onSelectProduct(s.id);
                  navigate("order");
                }}
                className="mt-4 w-full py-3 rounded-2xl font-bold transition-all hover:scale-105 active:scale-95"
                style={{
                  background: s.accent ? "#fff" : "#D6336C",
                  color: s.accent ? "#D6336C" : "#fff",
                  fontFamily: "'Fredoka', sans-serif",
                }}
              >
                Order This Size
              </button>
            </div>
          ))}

          {/* Note */}
          <div className="rounded-3xl p-5" style={{ background: "#FFD3E4" }}>
            <span className="text-2xl">🐾</span>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: "#4A2E3B" }}>
              <strong>Custom sizes available!</strong> Need something in between? Just reach out — we'll work out the perfect size and price together.
            </p>
          </div>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="max-w-3xl mx-auto px-6 pb-16 text-center">
        <div className="rounded-3xl p-6" style={{ background: "#4A2E3B" }}>
          <p className="text-sm leading-relaxed" style={{ color: "#FFD3E4" }}>
            <strong style={{ color: "#F2B705" }}>A note on pricing:</strong> All prices are starting estimates. Customization, sculpted elements, and rush orders may affect the final quote. We'll always confirm the total before you pay — no surprises, just cake. 🎂
          </p>
        </div>
      </div>
    </div>
  );
}
