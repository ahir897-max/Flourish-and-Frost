import { useState, useEffect } from "react";
import { type Page } from "../App";
import helloKitty from "@/imports/hello_kitty.jpg";
import { type GalleryPhoto, fetchPhotos } from "@/lib/galleryAPI";
import { createOrder, getProducts, type CakeProduct } from "@/lib/accountAPI";
import { supabase } from "../../utils/supabase/client";

interface Props {
  navigate: (page: Page) => void;
  selectedProductId: string;
}

const flavours = [
  { id: "vanilla", label: "Vanilla", emoji: "🍦" },
  { id: "chocolate", label: "Chocolate", emoji: "🍫" },
  { id: "orange", label: "Orange", emoji: "🍊" },
  { id: "lemon", label: "Lemon", emoji: "🍋" },
  { id: "blueberry", label: "Blueberry", emoji: "🫐" },
  { id: "strawberry-plain", label: "Strawberry (no filling)", emoji: "🍓" },
  { id: "strawberry-filling", label: "Strawberry (with filling)", emoji: "🍓" },
  { id: "black-forest", label: "Black Forest", emoji: "🖤" },
  { id: "white-forest", label: "White Forest", emoji: "🤍" },
  { id: "roshomalai", label: "Roshomalai", emoji: "🌸" },
  { id: "semi-choco", label: "Semi Coated Chocolate", emoji: "🍩" },
  { id: "full-choco", label: "Full Coated Chocolate", emoji: "🍫" },
  { id: "premium-vanilla", label: "Premium Vanilla", emoji: "✨" },
];

const sizes = [
  { id: "4inch", label: "Mini – 4 inch", weight: null },
  { id: "6inch", label: "Classic – 6 inch (1 lb)", weight: 1 },
  { id: "8inch", label: "Grand – 8 inch (2 lb)", weight: 2 },
  { id: "tiered", label: "Tiered – 3 lb & above", weight: 3 },
];

const frostingColors = [
  { name: "Blush Pink", hex: "#FFD3E4" },
  { name: "Lavender", hex: "#E8D5F5" },
  { name: "Mint", hex: "#D0F0E8" },
  { name: "Butter Yellow", hex: "#FFF2C2" },
  { name: "Sage Green", hex: "#D6E8D0" },
  { name: "White", hex: "#FAFAFA" },
];


type OrderType = "regular" | "custom";
type PaymentMethod = "bkash" | "cash";

function getMinDate(orderType: OrderType) {
  const d = new Date();
  d.setDate(d.getDate() + (orderType === "regular" ? 1 : 2));
  return d.toISOString().split("T")[0];
}

function getMaxDate(orderType: OrderType) {
  const d = new Date();
  d.setDate(d.getDate() + (orderType === "regular" ? 1 : 7));
  return d.toISOString().split("T")[0];
}

export default function Order({ navigate, selectedProductId }: Props) {
  const [orderType, setOrderType] = useState<OrderType>("regular");
  const [size, setSize] = useState(selectedProductId || sizes[1].id);
  const [products, setProducts] = useState<CakeProduct[]>([]);
  const [flavour, setFlavour] = useState(flavours[0].id);
  const [quantity, setQuantity] = useState(1);
  const [color, setColor] = useState(frostingColors[0]);
  const [message, setMessage] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("12:00");
  const [inspoPhoto, setInspoPhoto] = useState<string | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryPhotos, setGalleryPhotos] = useState<GalleryPhoto[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [txnId, setTxnId] = useState("");
  const [notes, setNotes] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState("");

  useEffect(() => {
    if (galleryOpen) fetchPhotos().then(setGalleryPhotos).catch(() => {});
  }, [galleryOpen]);

  useEffect(() => {
    void getProducts()
      .then(({ products: availableProducts }) => {
        const activeProducts = availableProducts.filter((product) => product.active);
        setProducts(activeProducts);
        if (!activeProducts.some((product) => product.id === size) && activeProducts[0]) {
          setSize(activeProducts[0].id);
        }
      })
      .catch(() => setOrderError("Cake pricing could not be loaded. Please try again."));
  }, []);

  useEffect(() => {
    if (selectedProductId) setSize(selectedProductId);
  }, [selectedProductId]);

  const sizeOptions = products.length
    ? products.map((product) => ({
        id: product.id,
        label: `${product.name} – ${product.size}${product.weight ? ` (${product.weight})` : ""}`,
        weight: Number.parseFloat(product.weight) || null,
      }))
    : sizes;
  const selectedSize = sizeOptions.find((option) => option.id === size) ?? sizeOptions[0];
  const selectedProduct = products.find((product) => product.id === size);
  const totalPrice = (selectedProduct?.price ?? 0) * quantity;
  const needsAdvance =
    orderType === "custom" && (selectedSize.weight ?? 0) >= 3;

  const handlePlaceOrder = async () => {
    setOrderError("");
    const session = (await supabase.auth.getSession()).data.session;
    if (!session) {
      setOrderError("Please log in before placing your order.");
      navigate("login");
      return;
    }
    if (!date) {
      setOrderError("Please choose a delivery date.");
      return;
    }
    if (!deliveryAddress.trim()) {
      setOrderError("Please enter a delivery address.");
      return;
    }
    if (!selectedProduct) {
      setOrderError("Please select an available cake.");
      return;
    }
    if (paymentMethod === "bkash" && !txnId.trim()) {
      setOrderError("Please enter your bKash transaction ID.");
      return;
    }

    setSubmitting(true);
    try {
      await createOrder({
        productId: selectedProduct.id,
        flavour: flavours.find((item) => item.id === flavour)?.label ?? flavour,
        quantity,
        deliveryDate: date,
        deliveryTime: time,
        deliveryAddress,
        specialInstructions: notes,
        orderType,
        frostingColor: color.name,
        cakeMessage: message,
        inspirationPhotoId: inspoPhoto,
        paymentMethod,
        transactionId: txnId,
      });
      navigate("my-orders");
    } catch (placeError) {
      setOrderError(placeError instanceof Error ? placeError.message : "Could not place your order.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = {
    borderColor: "#FFD3E4",
    background: "#fff",
    color: "#4A2E3B",
    fontFamily: "'Quicksand', sans-serif",
  };
  const inputClass =
    "w-full px-4 py-3 rounded-2xl border-2 outline-none text-sm font-medium transition-all focus:border-[#D6336C]";

  const inspoPhotoUrl = inspoPhoto
    ? galleryPhotos.find((p) => p.id === inspoPhoto)?.url
    : null;

  return (
    <div>
      {/* Header */}
      <section
        className="relative py-14 px-6 text-center overflow-hidden"
        style={{ background: "linear-gradient(160deg, rgba(255,211,228,0.65) 0%, rgba(255,241,225,0.4) 80%)" }}
      >
        <img
          src={helloKitty}
          alt="Hello Kitty decoration"
          className="absolute right-4 bottom-0 pointer-events-none select-none"
          style={{
            height: "160px",
            width: "auto",
            opacity: 0.22,
            mixBlendMode: "multiply",
            objectFit: "contain",
          }}
        />
        <img
          src={helloKitty}
          alt=""
          aria-hidden="true"
          className="absolute left-4 bottom-0 pointer-events-none select-none scale-x-[-1]"
          style={{
            height: "120px",
            width: "auto",
            opacity: 0.15,
            mixBlendMode: "multiply",
            objectFit: "contain",
          }}
        />
        <h1
          className="relative text-5xl md:text-7xl font-bold mb-2"
          style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}
        >
          Build Your Cake
        </h1>
        <p className="relative text-lg" style={{ color: "#7A5568" }}>
          Tell us your dream and we'll make it real 🎂
        </p>
      </section>

      <div className="max-w-5xl mx-auto px-6 py-12 flex flex-col lg:flex-row gap-8 items-start">
        {/* ── FORM ── */}
        <div className="flex-1 flex flex-col gap-6">

          {/* 1. Order type */}
          <div className="rounded-3xl p-6 shadow-sm" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
            <h3 className="font-bold text-lg mb-4" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
              1. Order Type
            </h3>
            <div className="flex gap-3">
              {(["regular", "custom"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => { setOrderType(t); setDate(""); }}
                  className="flex-1 py-3 px-4 rounded-2xl text-sm font-semibold border-2 transition-all"
                  style={{
                    borderColor: orderType === t ? "#D6336C" : "#FFD3E4",
                    background: orderType === t ? "#D6336C" : "#fff",
                    color: orderType === t ? "#fff" : "#4A2E3B",
                  }}
                >
                  {t === "regular" ? "🎂 Regular Design" : "🎨 Custom Design"}
                </button>
              ))}
            </div>
            <div
              className="mt-3 px-4 py-2.5 rounded-2xl text-sm"
              style={{ background: "#FFF1E1", color: "#7A5568" }}
            >
              {orderType === "regular"
                ? "⏰ Regular cakes must be ordered at least 1 day in advance."
                : "⏰ Custom cakes require 2–7 days advance notice depending on design complexity."}
            </div>
          </div>

          {/* 2. Size */}
          <div className="rounded-3xl p-6 shadow-sm" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
            <h3 className="font-bold text-lg mb-4" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
              2. Cake Size
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {sizeOptions.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSize(s.id)}
                  className="py-3 px-4 rounded-2xl text-sm font-semibold border-2 transition-all text-left"
                  style={{
                    borderColor: size === s.id ? "#D6336C" : "#FFD3E4",
                    background: size === s.id ? "#D6336C" : "#fff",
                    color: size === s.id ? "#fff" : "#4A2E3B",
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl px-4 py-3" style={{ background: "#FFF1E1" }}>
              <div>
                <p className="text-sm font-bold" style={{ color: "#4A2E3B" }}>Quantity</p>
                <p className="text-xs" style={{ color: "#7A5568" }}>How many cakes?</p>
              </div>
              <input
                type="number"
                min={1}
                max={20}
                value={quantity}
                onChange={(event) => setQuantity(Math.min(20, Math.max(1, Number(event.target.value) || 1)))}
                className="w-20 px-3 py-2 rounded-xl border-2 text-center font-bold outline-none"
                style={inputStyle}
              />
            </div>
            {needsAdvance && (
              <div
                className="mt-3 px-4 py-3 rounded-2xl text-sm font-semibold flex gap-2"
                style={{ background: "#FFD3E4", color: "#D6336C" }}
              >
                <span>⚠️</span>
                <span>
                  Custom cakes 3 lb and above require a <strong>50% advance payment</strong> via bKash before we start baking.
                </span>
              </div>
            )}
          </div>

          {/* 3. Flavour */}
          <div className="rounded-3xl p-6 shadow-sm" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
            <h3 className="font-bold text-lg mb-4" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
              3. Flavour
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {flavours.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFlavour(f.id)}
                  className="py-2.5 px-3 rounded-2xl text-xs font-semibold border-2 transition-all flex items-center gap-2"
                  style={{
                    borderColor: flavour === f.id ? "#D6336C" : "#FFD3E4",
                    background: flavour === f.id ? "#D6336C" : "#fff",
                    color: flavour === f.id ? "#fff" : "#4A2E3B",
                  }}
                >
                  <span>{f.emoji}</span>
                  <span>{f.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 4. Frosting color */}
          <div className="rounded-3xl p-6 shadow-sm" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
            <h3 className="font-bold text-lg mb-4" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
              4. Frosting Color
            </h3>
            <div className="flex gap-4 flex-wrap">
              {frostingColors.map((c) => (
                <button key={c.name} onClick={() => setColor(c)} title={c.name} className="flex flex-col items-center gap-1">
                  <div
                    className="w-10 h-10 rounded-full transition-all hover:scale-110"
                    style={{
                      background: c.hex,
                      border: color.name === c.name ? "3px solid #D6336C" : "3px solid #e5e5e5",
                      boxShadow: color.name === c.name ? "0 0 0 3px #FFD3E4" : "none",
                    }}
                  />
                  <span className="text-xs" style={{ color: "#7A5568" }}>{c.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 5. Custom message */}
          <div className="rounded-3xl p-6 shadow-sm" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
            <h3 className="font-bold text-lg mb-1" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
              5. Custom Message <span className="text-sm font-normal" style={{ color: "#7A5568" }}>(optional)</span>
            </h3>
            <p className="text-sm mb-3" style={{ color: "#7A5568" }}>We'll pipe this onto your cake in beautiful script.</p>
            <textarea
              className={inputClass}
              style={{ ...inputStyle, resize: "none" }}
              rows={2}
              placeholder='e.g. "Happy Birthday, Mimi! 🎉"'
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={60}
            />
            <p className="text-xs mt-1 text-right" style={{ color: "#7A5568" }}>{message.length}/60</p>
          </div>

          {/* 6. Inspiration from gallery */}
          <div className="rounded-3xl p-6 shadow-sm" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
            <h3 className="font-bold text-lg mb-1" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
              6. Design Inspiration <span className="text-sm font-normal" style={{ color: "#7A5568" }}>(optional)</span>
            </h3>
            <p className="text-sm mb-4" style={{ color: "#7A5568" }}>
              Pick a photo from our gallery as a reference for your design.
            </p>

            {inspoPhotoUrl ? (
              <div className="flex items-center gap-4">
                <img
                  src={inspoPhotoUrl}
                  alt="Inspiration"
                  className="w-20 h-20 rounded-2xl object-cover"
                  style={{ border: "3px solid #D6336C" }}
                />
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-semibold" style={{ color: "#4A2E3B" }}>
                    🐾 Inspiration selected!
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setGalleryOpen(true)}
                      className="text-xs px-3 py-1.5 rounded-xl border-2 font-semibold"
                      style={{ borderColor: "#FFD3E4", color: "#7A5568" }}
                    >
                      Change
                    </button>
                    <button
                      onClick={() => setInspoPhoto(null)}
                      className="text-xs px-3 py-1.5 rounded-xl font-semibold"
                      style={{ background: "#FFD3E4", color: "#D6336C" }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setGalleryOpen(true)}
                className="w-full py-4 rounded-2xl border-2 border-dashed font-semibold text-sm flex items-center justify-center gap-2 transition-all hover:bg-[#FFF1E1]"
                style={{ borderColor: "#FFD3E4", color: "#7A5568" }}
              >
                <span className="text-xl">🖼️</span> Choose from Gallery
              </button>
            )}
          </div>

          {/* 7. Extra notes */}
          <div className="rounded-3xl p-6 shadow-sm" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
            <h3 className="font-bold text-lg mb-1" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
              7. Additional Notes <span className="text-sm font-normal" style={{ color: "#7A5568" }}>(optional)</span>
            </h3>
            <textarea
              className={inputClass}
              style={{ ...inputStyle, resize: "none" }}
              rows={3}
              placeholder="Any design details, allergies, or special requests..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {/* 8. Delivery details */}
          <div className="rounded-3xl p-6 shadow-sm" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
            <h3 className="font-bold text-lg mb-4" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
              8. Delivery Date, Time & Address
            </h3>

            <div
              className="flex items-start gap-3 p-4 rounded-2xl mb-4"
              style={{ background: "#FFF1E1" }}
            >
              <span className="text-xl">🚚</span>
              <div>
                <p className="text-sm font-bold" style={{ color: "#4A2E3B" }}>Delivery Details</p>
                <p className="text-sm" style={{ color: "#7A5568" }}>Choose when and where your cake should arrive.</p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-1">
                <label className="text-xs font-semibold mb-1 block" style={{ color: "#7A5568" }}>
                  Delivery Date
                </label>
                <input
                  type="date"
                  className={inputClass}
                  style={inputStyle}
                  min={getMinDate(orderType)}
                  max={getMaxDate(orderType)}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div className="flex-1">
                <label className="text-xs font-semibold mb-1 block" style={{ color: "#7A5568" }}>
                  Delivery Time
                </label>
                <input
                  type="time"
                  className={inputClass}
                  style={inputStyle}
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </div>
            </div>
            <label className="text-xs font-semibold mt-4 mb-1 block" style={{ color: "#7A5568" }}>
              Delivery Address
            </label>
            <textarea
              className={inputClass}
              style={{ ...inputStyle, resize: "none" }}
              rows={3}
              placeholder="House, road, area and any delivery directions"
              value={deliveryAddress}
              onChange={(event) => setDeliveryAddress(event.target.value)}
              maxLength={500}
            />
            <p className="text-xs mt-2" style={{ color: "#7A5568" }}>
              {orderType === "regular"
                ? "Select a date at least 1 day from today."
                : "Select a date 2–7 days from today based on your design."}
            </p>
          </div>

          {/* 9. Payment method */}
          <div className="rounded-3xl p-6 shadow-sm" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
            <h3 className="font-bold text-lg mb-2" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
              9. Payment Method
            </h3>
            {needsAdvance && (
              <div
                className="mb-4 px-4 py-3 rounded-2xl text-sm font-semibold"
                style={{ background: "#FFD3E4", color: "#D6336C" }}
              >
                ⚠️ A 50% advance via bKash is required for this order before we begin.
              </div>
            )}

            <div className="flex flex-col gap-3">
              {/* bKash */}
              <button
                onClick={() => setPaymentMethod("bkash")}
                className="rounded-2xl p-4 text-left border-2 transition-all"
                style={{
                  borderColor: paymentMethod === "bkash" ? "#D6336C" : "#FFD3E4",
                  background: paymentMethod === "bkash" ? "#FFF1E1" : "#fff",
                }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-xl font-bold"
                    style={{ background: "#E40063", color: "#fff", fontFamily: "'Fredoka', sans-serif" }}
                  >
                    b
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-sm" style={{ color: "#4A2E3B" }}>Pay via bKash — Send Money</p>
                    <p className="text-xs" style={{ color: "#7A5568" }}>
                      {needsAdvance ? "50% advance now, rest on pickup" : "Full payment · Cash out charge applicable"}
                    </p>
                  </div>
                  <div
                    className="w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0"
                    style={{ borderColor: paymentMethod === "bkash" ? "#D6336C" : "#FFD3E4" }}
                  >
                    {paymentMethod === "bkash" && (
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#D6336C" }} />
                    )}
                  </div>
                </div>
                {paymentMethod === "bkash" && (
                  <div className="mt-4 flex flex-col gap-3" onClick={(e) => e.stopPropagation()}>
                    <div className="rounded-xl p-3 flex flex-col gap-1.5" style={{ background: "#FFD3E4" }}>
                      <p className="text-xs font-semibold" style={{ color: "#4A2E3B" }}>
                        bKash → Send Money to:
                      </p>
                      <p className="text-lg font-bold" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>
                        01923820214
                      </p>
                      <div className="rounded-lg px-2 py-1.5 text-xs font-semibold" style={{ background: "#fff", color: "#D6336C" }}>
                        ⚠️ Please include the cash out charge on top of your order amount. The charge is borne by the sender.
                      </div>
                    </div>
                    <input
                      type="text"
                      className={inputClass}
                      style={inputStyle}
                      placeholder="Enter bKash Transaction ID"
                      value={txnId}
                      onChange={(e) => setTxnId(e.target.value)}
                    />
                  </div>
                )}
              </button>

              {/* Cash on pickup */}
              <button
                onClick={() => setPaymentMethod("cash")}
                className="rounded-2xl p-4 text-left border-2 transition-all"
                style={{
                  borderColor: paymentMethod === "cash" ? "#D6336C" : "#FFD3E4",
                  background: paymentMethod === "cash" ? "#FFF1E1" : "#fff",
                  opacity: needsAdvance ? 0.45 : 1,
                  cursor: needsAdvance ? "not-allowed" : "pointer",
                }}
                disabled={needsAdvance}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl"
                    style={{ background: "#FFF1E1", border: "2px solid #F2B705" }}
                  >
                    💵
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-sm" style={{ color: "#4A2E3B" }}>
                      Cash on Pickup {needsAdvance && <span className="font-normal text-xs">(not available — advance required)</span>}
                    </p>
                    <p className="text-xs" style={{ color: "#7A5568" }}>Pay the full amount when you collect your cake</p>
                  </div>
                  <div
                    className="w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0"
                    style={{ borderColor: paymentMethod === "cash" ? "#D6336C" : "#FFD3E4" }}
                  >
                    {paymentMethod === "cash" && (
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#D6336C" }} />
                    )}
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* ── ORDER SUMMARY ── */}
        <div
          className="w-full lg:w-80 rounded-3xl p-6 shadow-lg sticky top-6 flex flex-col gap-4"
          style={{ background: "#fff", border: "2px solid #D6336C" }}
        >
          <h3 className="text-2xl font-bold text-center" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>
            🎂 Your Order
          </h3>

          {inspoPhotoUrl && (
            <img
              src={inspoPhotoUrl}
              alt="Inspiration"
              className="w-full h-32 object-cover rounded-2xl"
              style={{ border: "2px solid #FFD3E4" }}
            />
          )}

          <div className="w-10 h-10 rounded-full mx-auto" style={{ background: color.hex, border: "3px solid #D6336C" }} />

          <div className="flex flex-col gap-2.5 text-sm">
            {[
              { label: "Type", val: orderType === "regular" ? "Regular Design" : "Custom Design" },
              { label: "Size", val: selectedSize?.label ?? "—" },
              { label: "Flavour", val: flavours.find((f) => f.id === flavour)?.label ?? "—" },
              { label: "Quantity", val: String(quantity) },
              { label: "Color", val: color.name },
              { label: "Message", val: message || "—" },
              { label: "Delivery", val: date ? `${date} at ${time}` : "—" },
              { label: "Payment", val: paymentMethod === "bkash" ? "bKash" : "Cash on pickup" },
            ].map(({ label, val }) => (
              <div key={label} className="flex justify-between gap-2">
                <span style={{ color: "#7A5568" }}>{label}</span>
                <span className="text-right font-semibold" style={{ color: "#4A2E3B" }}>{val}</span>
              </div>
            ))}
          </div>

          {needsAdvance && (
            <div className="rounded-2xl px-3 py-2 text-xs font-semibold" style={{ background: "#FFD3E4", color: "#D6336C" }}>
              ⚠️ 50% advance via bKash required
            </div>
          )}

          <div className="flex justify-between items-center pt-3" style={{ borderTop: "1px solid #FFD3E4" }}>
            <span className="font-semibold" style={{ color: "#4A2E3B" }}>Total</span>
            <span className="text-2xl font-bold" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>৳{totalPrice.toLocaleString()}</span>
          </div>
          {orderError && <p role="alert" className="text-xs text-center" style={{ color: "#B42318" }}>{orderError}</p>}

          <button
            onClick={() => void handlePlaceOrder()}
            disabled={submitting || !selectedProduct}
            className="w-full py-3 rounded-2xl font-bold text-lg transition-all hover:scale-105 active:scale-95 shadow-md disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100"
            style={{ background: "#D6336C", color: "#fff", fontFamily: "'Fredoka', sans-serif" }}
          >
            {submitting ? "Placing Order..." : "Place Order →"}
          </button>

          <div className="flex items-center gap-2 text-xs" style={{ color: "#7A5568" }}>
            <div className="flex-1 h-px" style={{ background: "#FFD3E4" }} />
            or
            <div className="flex-1 h-px" style={{ background: "#FFD3E4" }} />
          </div>

          <a
            href="https://wa.me/8801402182214"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all hover:scale-105 active:scale-95 shadow-sm"
            style={{ background: "#25D366", color: "#fff", fontFamily: "'Fredoka', sans-serif" }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
            Order via WhatsApp
          </a>
        </div>
      </div>

      {/* ── Gallery picker modal ── */}
      {galleryOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center px-4 py-6"
          style={{ background: "rgba(74, 46, 59, 0.55)", backdropFilter: "blur(4px)" }}
          onClick={() => setGalleryOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-3xl p-6 flex flex-col gap-5 shadow-2xl max-h-[85vh] overflow-y-auto"
            style={{ background: "#fff" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-bold" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>
                🖼️ Pick Inspiration
              </h3>
              <button
                onClick={() => setGalleryOpen(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-lg"
                style={{ background: "#FFD3E4", color: "#D6336C" }}
              >
                ✕
              </button>
            </div>
            <p className="text-sm" style={{ color: "#7A5568" }}>
              Choose a photo from our gallery as a design reference. We'll do our best to match your vision!
            </p>
            {galleryPhotos.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-10 text-center">
                <span className="text-5xl">🐱</span>
                <p className="font-bold" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>No photos in the gallery yet</p>
                <p className="text-sm" style={{ color: "#7A5568" }}>Ask Tamanna to upload some cake photos first!</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {galleryPhotos.map((photo) => (
                  <button
                    key={photo.id}
                    onClick={() => { setInspoPhoto(photo.id); setGalleryOpen(false); }}
                    className="relative rounded-2xl overflow-hidden transition-all hover:scale-105 flex flex-col"
                    style={{ border: inspoPhoto === photo.id ? "3px solid #D6336C" : "3px solid transparent" }}
                  >
                    <img
                      src={photo.url}
                      alt={photo.name}
                      className="w-full object-cover"
                      style={{ height: "120px", display: "block" }}
                    />
                    {photo.name && (
                      <p className="text-xs px-1 py-1 font-medium truncate text-left" style={{ color: "#7A5568" }}>{photo.name}</p>
                    )}
                    {inspoPhoto === photo.id && (
                      <div
                        className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center text-xs"
                        style={{ background: "#D6336C", color: "#fff" }}
                      >
                        🐾
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
