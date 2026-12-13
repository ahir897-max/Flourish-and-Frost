import { useEffect, useRef, useState } from "react";
import { getCurrentAccount, getOrders, type CakeOrder } from "../lib/accountAPI";
import { type Page } from "../App";

interface Props {
  navigate: (page: Page) => void;
}

export default function MyOrders({ navigate }: Props) {
  const [orders, setOrders] = useState<CakeOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const knownOrderStates = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    void Promise.all([getCurrentAccount(), getOrders()])
      .then(([account, { orders: savedOrders }]) => {
        if (account.role !== "CUSTOMER") throw new Error("Customer account required.");
        setOrders(savedOrders);
        knownOrderStates.current = new Map(savedOrders.map((order) => [order.id, `${order.status}:${order.paymentStatus}`]));
      })
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : "Could not load orders."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void getOrders().then(({ orders: latestOrders }) => {
        const changed = latestOrders.filter((order) => {
          const previous = knownOrderStates.current.get(order.id);
          return previous && previous !== `${order.status}:${order.paymentStatus}`;
        });
        knownOrderStates.current = new Map(latestOrders.map((order) => [order.id, `${order.status}:${order.paymentStatus}`]));
        setOrders(latestOrders);
        if (changed.length > 0) setNotice("Your order or payment status was updated by the Owner.");
      }).catch(() => {});
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div style={{ background: "#FFF1E1", minHeight: "80vh" }}>
      <section className="py-14 px-6 text-center" style={{ background: "linear-gradient(160deg, #FFD3E4 0%, #FFF1E1 80%)" }}>
        <h1 className="text-5xl md:text-7xl font-bold mb-2" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>
          Customer Dashboard
        </h1>
        <p className="text-lg" style={{ color: "#7A5568" }}>Your profile, cake history and order status</p>
      </section>

      <div className="max-w-4xl mx-auto px-6 py-12">
        {notice && <p role="status" className="mb-5 text-center font-semibold" style={{ color: "#27734C" }}>{notice}</p>}
        {!loading && !error && (
          <h2 className="text-2xl font-bold mb-5" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
            My Orders
          </h2>
        )}
        {loading && <p role="status" className="text-center" style={{ color: "#7A5568" }}>Loading your orders...</p>}
        {error && (
          <div className="rounded-3xl p-8 text-center" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
            <p role="alert" className="mb-4" style={{ color: "#B42318" }}>{error}</p>
            <button onClick={() => navigate("login")} className="px-5 py-2.5 rounded-2xl font-bold" style={{ background: "#D6336C", color: "#fff" }}>
              Log in
            </button>
          </div>
        )}
        {!loading && !error && orders.length === 0 && (
          <div className="rounded-3xl p-10 text-center" style={{ background: "#fff", border: "2px dashed #FFD3E4" }}>
            <div className="text-5xl mb-4">🎂</div>
            <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>No orders yet...</h2>
            <p className="text-sm mb-5" style={{ color: "#7A5568" }}>Your cake orders will appear here after you place one.</p>
            <button onClick={() => navigate("pricing")} className="px-6 py-3 rounded-2xl font-bold" style={{ background: "#D6336C", color: "#fff" }}>
              Browse Cakes
            </button>
          </div>
        )}
        <div className="flex flex-col gap-5">
          {orders.map((order) => (
            <article key={order.id} className="rounded-3xl p-6 shadow-sm" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-xl font-bold" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>{order.productName}</h2>
                  <p className="text-xs" style={{ color: "#7A5568" }}>Ordered {new Date(order.createdAt).toLocaleDateString()}</p>
                </div>
                <span className="px-3 py-1.5 rounded-full text-xs font-bold" style={{ background: "#FFD3E4", color: "#D6336C" }}>{order.status}</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <div><p style={{ color: "#7A5568" }}>Size</p><p className="font-semibold">{order.cakeSize}</p></div>
                <div><p style={{ color: "#7A5568" }}>Flavour</p><p className="font-semibold">{order.flavour}</p></div>
                <div><p style={{ color: "#7A5568" }}>Quantity</p><p className="font-semibold">{order.quantity}</p></div>
                <div><p style={{ color: "#7A5568" }}>Total</p><p className="font-bold" style={{ color: "#D6336C" }}>৳{order.totalPrice.toLocaleString()}</p></div>
              </div>
              <div className="mt-4 pt-4 text-sm" style={{ borderTop: "1px solid #FFD3E4" }}>
                <p><span style={{ color: "#7A5568" }}>Delivery:</span> <strong>{order.deliveryDate}{order.deliveryTime ? ` at ${order.deliveryTime}` : ""}</strong></p>
                <p className="mt-1"><span style={{ color: "#7A5568" }}>Address:</span> {order.deliveryAddress}</p>
                <p className="mt-1">
                  <span style={{ color: "#7A5568" }}>Payment:</span>{" "}
                  {order.paymentMethod === "bkash"
                    ? `bKash · ${order.paymentStatus || "Pending Verification"}`
                    : "Cash on delivery"}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
