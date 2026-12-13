import { useEffect, useState, type FormEvent } from "react";
import { getOrders, submitBkashPayment, type CakeOrder } from "../lib/accountAPI";

export default function Payment() {
  const [orders, setOrders] = useState<CakeOrder[]>([]);
  const [orderId, setOrderId] = useState("");
  const [txnId, setTxnId] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    void getOrders()
      .then(({ orders: savedOrders }) => {
        const payable = savedOrders.filter((order) => order.status !== "Delivered" && order.status !== "Cancelled");
        setOrders(payable);
        setOrderId(payable[0]?.id ?? "");
      })
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : "Could not load your orders."))
      .finally(() => setLoading(false));
  }, []);

  const selectedOrder = orders.find((order) => order.id === orderId);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!selectedOrder) {
      setError("Select an order first.");
      return;
    }
    const cleanTxnId = txnId.trim();
    if (!/^[a-zA-Z0-9-]{6,100}$/.test(cleanTxnId)) {
      setError("Enter a valid bKash transaction ID.");
      return;
    }
    setSubmitting(true);
    try {
      const { order } = await submitBkashPayment(selectedOrder.id, cleanTxnId);
      setOrders((current) => current.map((item) => item.id === order.id ? order : item));
      setTxnId("");
      setNotice("Payment submitted for Owner verification. Your order is not marked paid until the Owner approves it.");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Payment could not be submitted.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = "w-full px-4 py-3 rounded-2xl border-2 outline-none text-sm font-medium transition-all focus:border-[#D6336C]";
  const inputStyle = { borderColor: "#FFD3E4", background: "#FFF1E1", color: "#4A2E3B", fontFamily: "'Quicksand', sans-serif" };

  return (
    <div style={{ background: "#FFF1E1", minHeight: "80vh" }}>
      <section className="py-14 px-6 text-center" style={{ background: "linear-gradient(160deg, #FFD3E4 0%, #FFF1E1 80%)" }}>
        <h1 className="text-5xl md:text-7xl font-bold mb-2" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>
          Payment
        </h1>
        <p className="text-lg" style={{ color: "#7A5568" }}>Submit your bKash payment for Owner verification</p>
      </section>

      <div className="max-w-xl mx-auto px-6 py-12">
        {loading ? (
          <p role="status" className="text-center" style={{ color: "#7A5568" }}>Loading your orders...</p>
        ) : orders.length === 0 ? (
          <div className="rounded-3xl p-8 text-center" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
            <p className="font-bold" style={{ color: "#4A2E3B" }}>You have no orders awaiting payment.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="rounded-3xl p-6 flex flex-col gap-5" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
            <label className="text-sm font-semibold" style={{ color: "#4A2E3B" }}>
              Select Order
              <select value={orderId} onChange={(event) => setOrderId(event.target.value)} className={`${inputClass} mt-1`} style={inputStyle}>
                {orders.map((order) => (
                  <option key={order.id} value={order.id}>
                    {order.productName} × {order.quantity} — ৳{order.totalPrice.toLocaleString()}
                  </option>
                ))}
              </select>
            </label>

            {selectedOrder && (
              <div className="rounded-2xl p-4 flex justify-between gap-4" style={{ background: "#FFF1E1" }}>
                <div>
                  <p className="font-bold" style={{ color: "#4A2E3B" }}>{selectedOrder.productName}</p>
                  <p className="text-sm" style={{ color: "#7A5568" }}>Payment status: {selectedOrder.paymentStatus || "Not submitted"}</p>
                </div>
                <p className="text-xl font-bold" style={{ color: "#D6336C" }}>৳{selectedOrder.totalPrice.toLocaleString()}</p>
              </div>
            )}

            <div className="rounded-2xl p-4" style={{ background: "#FFD3E4" }}>
              <p className="text-sm font-semibold" style={{ color: "#4A2E3B" }}>bKash → Send Money to:</p>
              <p className="text-xl font-bold mt-1" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>01923820214</p>
              <p className="text-xs mt-2" style={{ color: "#7A5568" }}>Include any applicable cash-out charge. Never share your PIN or OTP.</p>
            </div>

            <input
              type="text"
              className={inputClass}
              style={inputStyle}
              placeholder="Enter bKash Transaction ID"
              aria-label="bKash Transaction ID"
              value={txnId}
              onChange={(event) => setTxnId(event.target.value)}
              maxLength={100}
              required
            />
            {error && <p role="alert" className="text-sm text-center" style={{ color: "#B42318" }}>{error}</p>}
            {notice && <p role="status" className="text-sm text-center" style={{ color: "#27734C" }}>{notice}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 rounded-2xl font-bold text-lg shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ background: "#D6336C", color: "#fff", fontFamily: "'Fredoka', sans-serif" }}
            >
              {submitting ? "Submitting..." : "Submit for Verification"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
