import { useCallback, useEffect, useRef, useState } from "react";
import {
  getCurrentAccount,
  getCustomers,
  getOrders,
  getProducts,
  getReports,
  getSettings,
  saveProducts,
  saveSettings,
  setCustomerDeactivated,
  updateOrderStatus,
  updatePaymentStatus,
  type AdminCustomer,
  type AdminReports,
  type CakeOrder,
  type CakeProduct,
  type WebsiteSettings,
} from "../lib/accountAPI";
import { type Page } from "../App";
import { supabase } from "../../utils/supabase/client";

interface Props {
  navigate: (page: Page) => void;
}

type Tab = "orders" | "products" | "gallery" | "customers" | "reports" | "settings";
const statuses: CakeOrder["status"][] = ["Pending", "Confirmed", "Rejected", "Preparing", "Ready", "Delivered", "Cancelled"];
const emptySettings: WebsiteSettings = { bakeryName: "", phone: "", address: "", announcement: "" };

export default function AdminDashboard({ navigate }: Props) {
  const [tab, setTab] = useState<Tab>("orders");
  const [orders, setOrders] = useState<CakeOrder[]>([]);
  const [products, setProducts] = useState<CakeProduct[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [reports, setReports] = useState<AdminReports | null>(null);
  const [settings, setSettings] = useState<WebsiteSettings>(emptySettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const knownOrderIds = useRef<Set<string>>(new Set());

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const account = await getCurrentAccount();
      if (account.role !== "OWNER") throw new Error("Owner access required.");
      const [ordersData, productsData, customersData, reportsData, settingsData] = await Promise.all([
        getOrders(), getProducts(), getCustomers(), getReports(), getSettings(),
      ]);
      setOrders(ordersData.orders);
      knownOrderIds.current = new Set(ordersData.orders.map((order) => order.id));
      setProducts(productsData.products);
      setCustomers(customersData.customers);
      setReports(reportsData);
      setSettings(settingsData.settings);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load the dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void getOrders().then(({ orders: latestOrders }) => {
        const newOrders = latestOrders.filter((order) => !knownOrderIds.current.has(order.id));
        knownOrderIds.current = new Set(latestOrders.map((order) => order.id));
        setOrders(latestOrders);
        if (newOrders.length > 0) {
          setNotice(`${newOrders.length} new customer order${newOrders.length === 1 ? "" : "s"} received.`);
        }
      }).catch(() => {});
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const showSaved = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2500);
  };

  const changeStatus = async (order: CakeOrder, status: CakeOrder["status"]) => {
    setError("");
    try {
      const { order: updated } = await updateOrderStatus(order.id, status);
      setOrders((current) => current.map((item) => item.id === updated.id ? updated : item));
      showSaved("Order status updated.");
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update the order.");
    }
  };

  const changePaymentStatus = async (
    order: CakeOrder,
    paymentStatus: "Pending Verification" | "Verified" | "Rejected",
  ) => {
    setError("");
    try {
      const { order: updated } = await updatePaymentStatus(order.id, paymentStatus);
      setOrders((current) => current.map((item) => item.id === updated.id ? updated : item));
      showSaved("Payment verification updated.");
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update the payment.");
    }
  };

  const persistProducts = async () => {
    setSaving(true);
    setError("");
    try {
      const { products: savedProducts } = await saveProducts(products);
      setProducts(savedProducts);
      showSaved("Products and pricing saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save products.");
    } finally {
      setSaving(false);
    }
  };

  const toggleCustomer = async (customer: AdminCustomer) => {
    setError("");
    try {
      await setCustomerDeactivated(customer.id, !customer.deactivated);
      setCustomers((current) => current.map((item) => item.id === customer.id ? { ...item, deactivated: !item.deactivated } : item));
      showSaved(customer.deactivated ? "Customer account reactivated." : "Customer account deactivated.");
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update the customer.");
    }
  };

  const persistSettings = async () => {
    setSaving(true);
    setError("");
    try {
      const { settings: savedSettings } = await saveSettings(settings);
      setSettings(savedSettings);
      showSaved("Website settings saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass = "w-full px-3 py-2 rounded-xl border-2 outline-none text-sm focus:border-[#D6336C]";
  const inputStyle = { borderColor: "#FFD3E4", background: "#FFF1E1", color: "#4A2E3B" };

  return (
    <div style={{ background: "#FFF1E1", minHeight: "80vh" }}>
      <section className="py-12 px-6 text-center" style={{ background: "linear-gradient(160deg, #FFD3E4 0%, #FFF1E1 80%)" }}>
        <h1 className="text-4xl md:text-6xl font-bold" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>Admin Dashboard</h1>
        <p className="mt-2" style={{ color: "#7A5568" }}>Flourish & Frost management</p>
        <button
          type="button"
          onClick={() => void supabase.auth.signOut().then(() => navigate("home"))}
          className="mt-4 px-4 py-2 rounded-full text-sm font-semibold border-2 transition-all hover:bg-[#FFD3E4]"
          style={{ borderColor: "#D6336C", color: "#D6336C" }}
        >
          Secure Logout
        </button>
      </section>

      <div className="max-w-6xl mx-auto px-6 py-10">
        {loading && <p role="status" className="text-center" style={{ color: "#7A5568" }}>Loading dashboard...</p>}
        {error && (
          <div role="alert" className="mb-5 rounded-2xl p-4 text-sm text-center" style={{ background: "#fff", border: "2px solid #FFD3E4", color: "#B42318" }}>
            {error} {error.includes("access") || error.includes("log in") ? <button className="font-bold underline" onClick={() => navigate("login")}>Go to login</button> : null}
          </div>
        )}
        {notice && <p role="status" className="mb-5 text-center font-semibold" style={{ color: "#27734C" }}>{notice}</p>}
        {!loading && !error.includes("access") && !error.includes("log in") && (
          <>
            <div className="flex gap-2 overflow-x-auto pb-3 mb-6">
              {(["orders", "products", "gallery", "customers", "reports", "settings"] as Tab[]).map((item) => (
                <button key={item} onClick={() => setTab(item)} className="px-4 py-2.5 rounded-2xl text-sm font-bold capitalize whitespace-nowrap" style={{ background: tab === item ? "#D6336C" : "#FFD3E4", color: tab === item ? "#fff" : "#D6336C" }}>
                  {item}
                </button>
              ))}
            </div>

            {tab === "orders" && (
              <div className="flex flex-col gap-4">
                {orders.map((order) => (
                  <div key={order.id} className="rounded-3xl p-5" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
                    <div className="flex flex-wrap justify-between gap-3">
                      <div>
                        <h2 className="font-bold text-lg">{order.productName} × {order.quantity}</h2>
                        <p className="text-sm" style={{ color: "#7A5568" }}>{order.customerName || order.customerEmail} · {order.customerEmail}</p>
                      </div>
                      <p className="font-bold" style={{ color: "#D6336C" }}>৳{order.totalPrice.toLocaleString()}</p>
                    </div>
                    <div className="mt-3 grid md:grid-cols-3 gap-2 text-sm">
                      <p><strong>{order.cakeSize}</strong> · {order.flavour}</p>
                      <p>Delivery: <strong>{order.deliveryDate}</strong></p>
                      <p>{order.deliveryAddress}</p>
                    </div>
                    {order.specialInstructions && <p className="mt-3 text-sm rounded-xl p-3" style={{ background: "#FFF1E1" }}>{order.specialInstructions}</p>}
                    <div className="mt-4 flex flex-wrap gap-3">
                      <label className="text-xs font-semibold" style={{ color: "#7A5568" }}>
                        Order status
                        <select value={order.status} onChange={(event) => void changeStatus(order, event.target.value as CakeOrder["status"])} className="mt-1 block px-3 py-2 rounded-xl border-2 text-sm font-semibold" style={inputStyle}>
                          {statuses.map((status) => <option key={status}>{status}</option>)}
                        </select>
                      </label>
                      {order.paymentMethod === "bkash" && (
                        <label className="text-xs font-semibold" style={{ color: "#7A5568" }}>
                          bKash payment · TxnID: {order.transactionId || "Missing"}
                          <select
                            value={order.paymentStatus || "Pending Verification"}
                            onChange={(event) => void changePaymentStatus(order, event.target.value as "Pending Verification" | "Verified" | "Rejected")}
                            className="mt-1 block px-3 py-2 rounded-xl border-2 text-sm font-semibold"
                            style={inputStyle}
                          >
                            <option>Pending Verification</option>
                            <option>Verified</option>
                            <option>Rejected</option>
                          </select>
                        </label>
                      )}
                    </div>
                  </div>
                ))}
                {orders.length === 0 && <p className="text-center py-10" style={{ color: "#7A5568" }}>No customer orders yet.</p>}
              </div>
            )}

            {tab === "products" && (
              <div className="rounded-3xl p-6" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
                <div className="flex justify-between items-center mb-5">
                  <h2 className="text-2xl font-bold" style={{ fontFamily: "'Fredoka', sans-serif" }}>Cake Products & Pricing</h2>
                  <button onClick={() => setProducts((current) => [...current, { id: crypto.randomUUID(), name: "", size: "", weight: "", price: 0, active: true }])} className="px-4 py-2 rounded-xl font-bold text-sm" style={{ background: "#FFD3E4", color: "#D6336C" }}>Add Product</button>
                </div>
                <div className="flex flex-col gap-3">
                  {products.map((product, index) => (
                    <div key={product.id} className="grid grid-cols-2 md:grid-cols-6 gap-2 p-3 rounded-2xl" style={{ background: "#FFF1E1" }}>
                      {(["name", "size", "weight"] as const).map((field) => (
                        <input key={field} value={product[field]} placeholder={field} onChange={(event) => setProducts((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: event.target.value } : item))} className={inputClass} style={{ ...inputStyle, background: "#fff" }} />
                      ))}
                      <input type="number" min="1" value={product.price || ""} placeholder="Price" onChange={(event) => setProducts((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, price: Number(event.target.value) } : item))} className={inputClass} style={{ ...inputStyle, background: "#fff" }} />
                      <button onClick={() => setProducts((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, active: !item.active } : item))} className="rounded-xl text-sm font-semibold" style={{ background: product.active ? "#D0F0E8" : "#FFD3E4", color: "#4A2E3B" }}>{product.active ? "Active" : "Inactive"}</button>
                      <button onClick={() => setProducts((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="rounded-xl text-sm font-semibold" style={{ color: "#B42318" }}>Delete</button>
                    </div>
                  ))}
                </div>
                <button disabled={saving} onClick={() => void persistProducts()} className="mt-5 px-6 py-3 rounded-2xl font-bold disabled:opacity-60" style={{ background: "#D6336C", color: "#fff" }}>{saving ? "Saving..." : "Save Products"}</button>
              </div>
            )}

            {tab === "gallery" && (
              <div className="rounded-3xl p-6" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
                <h2 className="text-2xl font-bold" style={{ fontFamily: "'Fredoka', sans-serif" }}>Gallery Photos</h2>
                <p className="mt-2 text-sm" style={{ color: "#7A5568" }}>Upload, edit, and permanently delete gallery photos and their metadata.</p>
                <button onClick={() => navigate("gallery")} className="mt-5 px-6 py-3 rounded-2xl font-bold" style={{ background: "#D6336C", color: "#fff" }}>Manage Gallery</button>
              </div>
            )}

            {tab === "customers" && (
              <div className="rounded-3xl overflow-hidden" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
                {customers.map((customer) => (
                  <div key={customer.id} className="p-4 flex flex-wrap items-center justify-between gap-3" style={{ borderBottom: "1px solid #FFD3E4" }}>
                    <div><p className="font-bold">{customer.name || "Customer"}</p><p className="text-sm" style={{ color: "#7A5568" }}>{customer.email} · {customer.role}</p></div>
                    {customer.role === "CUSTOMER" && <button onClick={() => void toggleCustomer(customer)} className="px-3 py-2 rounded-xl text-xs font-bold" style={{ background: customer.deactivated ? "#D0F0E8" : "#FFD3E4", color: customer.deactivated ? "#27734C" : "#B42318" }}>{customer.deactivated ? "Reactivate" : "Deactivate"}</button>}
                  </div>
                ))}
              </div>
            )}

            {tab === "reports" && reports && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  ["Total Orders", reports.totalOrders],
                  ["Pending", reports.pendingOrders],
                  ["Delivered", reports.deliveredOrders],
                  ["Pending Payments", reports.pendingPayments],
                  ["Revenue", `৳${reports.revenue.toLocaleString()}`],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-3xl p-6 text-center" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
                    <p className="text-sm" style={{ color: "#7A5568" }}>{label}</p><p className="text-3xl font-bold mt-2" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>{value}</p>
                  </div>
                ))}
              </div>
            )}

            {tab === "settings" && (
              <div className="max-w-2xl rounded-3xl p-6 flex flex-col gap-4" style={{ background: "#fff", border: "2px solid #FFD3E4" }}>
                <h2 className="text-2xl font-bold" style={{ fontFamily: "'Fredoka', sans-serif" }}>Website Settings</h2>
                {(["bakeryName", "phone", "address", "announcement"] as const).map((field) => (
                  <label key={field} className="text-sm font-semibold capitalize">{field.replace(/([A-Z])/g, " $1")}
                    <input value={settings[field]} onChange={(event) => setSettings((current) => ({ ...current, [field]: event.target.value }))} className={`${inputClass} mt-1`} style={inputStyle} />
                  </label>
                ))}
                <button disabled={saving} onClick={() => void persistSettings()} className="self-start px-6 py-3 rounded-2xl font-bold disabled:opacity-60" style={{ background: "#D6336C", color: "#fff" }}>{saving ? "Saving..." : "Save Settings"}</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
