import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
import * as kv from "./kv_store.tsx";

const app = new Hono();
const route = "/make-server-6aa5e583";
const ownerEmail = "tamannaankona896@gmail.com";
const orderStatuses = new Set(["Pending", "Confirmed", "Rejected", "Preparing", "Ready", "Delivered", "Cancelled"]);
const paymentStatuses = new Set(["Pending Verification", "Verified", "Rejected"]);
const galleryBucket = "gallery-photos";
const galleryTypes = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const maxGalleryBytes = 20 * 1024 * 1024;

const defaultProducts = [
  { id: "4inch", name: "Mini", size: "4 inch", weight: "", price: 700, active: true },
  { id: "6inch", name: "Classic", size: "6 inch", weight: "1 lb", price: 1200, active: true },
  { id: "8inch", name: "Grand", size: "8 inch", weight: "2 lb", price: 2200, active: true },
  { id: "tiered", name: "Tiered", size: "Custom", weight: "3 lb+", price: 3500, active: true },
];

const defaultPricingDetails = {
  addons: [
    { id: "design", label: "Customization / Design charge", price: "" },
    { id: "filling", label: "Strawberry filling", price: "" },
    { id: "fondant", label: "Fondant decorations", price: "" },
    { id: "gold", label: "Gold leaf accents", price: "" },
    { id: "topper", label: "Edible image topper", price: "" },
    { id: "message", label: "Custom message piped", price: "" },
  ],
  flavours: [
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
  ],
};

app.use("*", logger(console.log));
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization", "apikey"],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

const serviceClient = () =>
  createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

async function currentUser(c: any) {
  const authorization = c.req.header("Authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data, error } = await serviceClient().auth.getUser(token);
  if (error || !data.user?.email) return null;
  return data.user;
}

function authorizedRoleForEmail(email?: string | null) {
  const normalized = email?.toLowerCase();
  if (normalized === ownerEmail) return "OWNER";
  return "CUSTOMER";
}

async function roleForUser(user: any) {
  const authorizedRole = authorizedRoleForEmail(user.email);
  const key = `role:${user.id}`;
  const saved = await kv.get(key);

  // The backend allowlist is authoritative. Public registration can never
  // choose or submit a role, and changing email metadata cannot grant access.
  const role = authorizedRole === "CUSTOMER" ? "CUSTOMER" : authorizedRole;
  if (saved?.role !== role || saved?.email !== user.email) {
    await kv.set(key, {
      userId: user.id,
      email: user.email,
      role,
      updatedAt: new Date().toISOString(),
    });
  }
  return role;
}

async function requireUser(c: any) {
  const user = await currentUser(c);
  if (!user) return { response: c.json({ error: "Authentication required." }, 401) };
  return { user };
}

async function requireAdmin(c: any) {
  const auth = await requireUser(c);
  if (!auth.user) return auth;
  if (await roleForUser(auth.user) !== "OWNER") {
    return { response: c.json({ error: "Owner access required." }, 403) };
  }
  return auth;
}

function validGalleryPath(path: string) {
  return /^[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i.test(path);
}

async function writeGalleryMeta(path: string, meta: Record<string, unknown>) {
  const blob = new Blob([JSON.stringify(meta)], { type: "application/json" });
  const { error } = await serviceClient().storage
    .from(galleryBucket)
    .upload(`${path}.meta.json`, blob, { upsert: true, contentType: "application/json" });
  if (error) throw new Error(error.message);
}

async function getProducts() {
  const products = await kv.get("catalog:products");
  if (Array.isArray(products)) return products;
  await kv.set("catalog:products", defaultProducts);
  return defaultProducts;
}

app.get(`${route}/health`, (c) => c.json({ status: "ok" }));

app.get(`${route}/me`, async (c) => {
  const auth = await requireUser(c);
  if (!auth.user) return auth.response;
  const role = await roleForUser(auth.user);
  return c.json({
    id: auth.user.id,
    email: auth.user.email,
    name: auth.user.user_metadata?.name ?? auth.user.user_metadata?.full_name ?? "",
    role,
  });
});

app.get(`${route}/products`, async (c) => c.json({ products: await getProducts() }));

app.get(`${route}/pricing-details`, async (c) => {
  const details = (await kv.get("catalog:pricing-details")) ?? defaultPricingDetails;
  return c.json(details);
});

app.get(`${route}/settings`, async (c) => {
  const settings = (await kv.get("website:settings")) ?? {
    bakeryName: "Flourish & Frost",
    phone: "01923820214",
    address: "40, Dolkhola Road, Khulna",
    announcement: "",
  };
  return c.json({ settings });
});

app.put(`${route}/products`, async (c) => {
  const auth = await requireAdmin(c);
  if (!auth.user) return auth.response;
  const body = await c.req.json().catch(() => null);
  if (!Array.isArray(body?.products) || body.products.length > 100) {
    return c.json({ error: "A valid product list is required." }, 400);
  }
  const products = body.products.map((product: any) => ({
    id: String(product.id || crypto.randomUUID()).slice(0, 80),
    name: String(product.name || "").trim().slice(0, 100),
    size: String(product.size || "").trim().slice(0, 100),
    weight: String(product.weight || "").trim().slice(0, 50),
    price: Math.max(0, Number(product.price) || 0),
    active: product.active !== false,
  }));
  if (products.some((product: any) => !product.name || !product.size || !product.price)) {
    return c.json({ error: "Every product needs a name, size, and price." }, 400);
  }
  await kv.set("catalog:products", products);
  return c.json({ products });
});

app.put(`${route}/pricing-details`, async (c) => {
  const auth = await requireAdmin(c);
  if (!auth.user) return auth.response;
  const body = await c.req.json().catch(() => null);
  if (!Array.isArray(body?.addons) || !Array.isArray(body?.flavours)) {
    return c.json({ error: "Valid add-on and flavour price lists are required." }, 400);
  }
  const cleanPrice = (value: unknown) => String(value ?? "").trim().slice(0, 50);
  const details = {
    addons: body.addons.slice(0, 100).map((item: any) => ({
      id: String(item.id || "").slice(0, 80),
      label: String(item.label || "").trim().slice(0, 120),
      price: cleanPrice(item.price),
    })),
    flavours: body.flavours.slice(0, 100).map((item: any) => ({
      id: String(item.id || "").slice(0, 80),
      name: String(item.name || "").trim().slice(0, 120),
      emoji: String(item.emoji || "").slice(0, 20),
      price: cleanPrice(item.price),
    })),
  };
  if (
    details.addons.some((item: any) => !item.id || !item.label) ||
    details.flavours.some((item: any) => !item.id || !item.name)
  ) {
    return c.json({ error: "Every add-on and flavour needs a valid name." }, 400);
  }
  await kv.set("catalog:pricing-details", details);
  return c.json(details);
});

app.post(`${route}/orders`, async (c) => {
  const auth = await requireUser(c);
  if (!auth.user) return auth.response;
  if (await roleForUser(auth.user) !== "CUSTOMER") {
    return c.json({ error: "Customer account required to place an order." }, 403);
  }
  const body = await c.req.json().catch(() => null);
  const products = await getProducts();
  const product = products.find((item: any) => item.id === body?.productId && item.active);
  const quantity = Math.floor(Number(body?.quantity));
  if (!product) return c.json({ error: "Please select an available cake." }, 400);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
    return c.json({ error: "Quantity must be between 1 and 20." }, 400);
  }
  if (!body?.flavour || !body?.deliveryDate || !String(body?.deliveryAddress || "").trim()) {
    return c.json({ error: "Flavour, delivery date, and delivery address are required." }, 400);
  }
  const paymentMethod = body.paymentMethod === "bkash" ? "bkash" : "cash";
  const transactionId = String(body.transactionId || "").trim().slice(0, 100);
  if (paymentMethod === "bkash" && !/^[a-zA-Z0-9-]{6,100}$/.test(transactionId)) {
    return c.json({ error: "Enter a valid bKash transaction ID." }, 400);
  }
  const deliveryDate = new Date(`${body.deliveryDate}T00:00:00`);
  if (Number.isNaN(deliveryDate.valueOf()) || deliveryDate < new Date(new Date().toDateString())) {
    return c.json({ error: "Please choose a valid future delivery date." }, 400);
  }

  const now = new Date().toISOString();
  const order = {
    id: crypto.randomUUID(),
    customerId: auth.user.id,
    customerName: auth.user.user_metadata?.name ?? auth.user.user_metadata?.full_name ?? "",
    customerEmail: auth.user.email,
    productId: product.id,
    productName: product.name,
    cakeSize: [product.size, product.weight].filter(Boolean).join(" / "),
    flavour: String(body.flavour).slice(0, 100),
    quantity,
    unitPrice: product.price,
    totalPrice: product.price * quantity,
    deliveryDate: String(body.deliveryDate),
    deliveryTime: String(body.deliveryTime || "").slice(0, 20),
    deliveryAddress: String(body.deliveryAddress).trim().slice(0, 500),
    specialInstructions: String(body.specialInstructions || "").trim().slice(0, 2000),
    orderType: body.orderType === "custom" ? "custom" : "regular",
    frostingColor: String(body.frostingColor || "").slice(0, 100),
    cakeMessage: String(body.cakeMessage || "").slice(0, 100),
    inspirationPhotoId: String(body.inspirationPhotoId || "").slice(0, 200),
    paymentMethod,
    transactionId,
    paymentStatus: paymentMethod === "bkash" ? "Pending Verification" : "Pay on Delivery",
    paymentSubmittedAt: paymentMethod === "bkash" ? now : null,
    paymentVerifiedAt: null,
    status: "Pending",
    createdAt: now,
    updatedAt: now,
  };
  await kv.set(`order:${auth.user.id}:${now}:${order.id}`, order);
  return c.json({ order }, 201);
});

app.get(`${route}/orders`, async (c) => {
  const auth = await requireUser(c);
  if (!auth.user) return auth.response;
  const role = await roleForUser(auth.user);
  const prefix = role !== "CUSTOMER" ? "order:" : `order:${auth.user.id}:`;
  const orders = await kv.getByPrefix(prefix);
  orders.sort((a: any, b: any) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return c.json({ orders });
});

app.patch(`${route}/orders/:id`, async (c) => {
  const auth = await requireAdmin(c);
  if (!auth.user) return auth.response;
  const body = await c.req.json().catch(() => null);
  if (!orderStatuses.has(body?.status)) return c.json({ error: "Invalid order status." }, 400);
  const orders = await kv.getByPrefix("order:");
  const order = orders.find((item: any) => item.id === c.req.param("id"));
  if (!order) return c.json({ error: "Order not found." }, 404);
  if (body.status === "Delivered" && order.paymentMethod === "bkash" && order.paymentStatus !== "Verified") {
    return c.json({ error: "Verify the bKash payment before marking this order delivered." }, 400);
  }
  const updated = { ...order, status: body.status, updatedAt: new Date().toISOString() };
  const matches = await serviceClient()
    .from("kv_store_6aa5e583")
    .select("key")
    .like("key", `order:${order.customerId}:%:${order.id}`)
    .maybeSingle();
  if (!matches.data?.key) return c.json({ error: "Order not found." }, 404);
  await kv.set(matches.data.key, updated);
  return c.json({ order: updated });
});

app.post(`${route}/orders/:id/payment`, async (c) => {
  const auth = await requireUser(c);
  if (!auth.user) return auth.response;
  if (await roleForUser(auth.user) !== "CUSTOMER") {
    return c.json({ error: "Customer account required." }, 403);
  }
  const body = await c.req.json().catch(() => null);
  const transactionId = String(body?.transactionId || "").trim().slice(0, 100);
  if (!/^[a-zA-Z0-9-]{6,100}$/.test(transactionId)) {
    return c.json({ error: "Enter a valid bKash transaction ID." }, 400);
  }
  const rows = await serviceClient()
    .from("kv_store_6aa5e583")
    .select("key, value")
    .like("key", `order:${auth.user.id}:%`)
    .eq("value->>id", c.req.param("id"))
    .maybeSingle();
  if (rows.error || !rows.data) return c.json({ error: "Order not found." }, 404);
  const order = rows.data.value;
  if (order.status === "Delivered" || order.status === "Cancelled") {
    return c.json({ error: "Payment cannot be submitted for this order." }, 400);
  }
  const now = new Date().toISOString();
  const updated = {
    ...order,
    paymentMethod: "bkash",
    transactionId,
    paymentStatus: "Pending Verification",
    paymentSubmittedAt: now,
    paymentVerifiedAt: null,
    updatedAt: now,
  };
  await kv.set(rows.data.key, updated);
  return c.json({ order: updated });
});

app.patch(`${route}/orders/:id/payment`, async (c) => {
  const auth = await requireAdmin(c);
  if (!auth.user) return auth.response;
  const body = await c.req.json().catch(() => null);
  if (!paymentStatuses.has(body?.paymentStatus)) {
    return c.json({ error: "Invalid payment verification status." }, 400);
  }
  const rows = await serviceClient()
    .from("kv_store_6aa5e583")
    .select("key, value")
    .like("key", "order:%")
    .eq("value->>id", c.req.param("id"))
    .maybeSingle();
  if (rows.error || !rows.data) return c.json({ error: "Order not found." }, 404);
  const order = rows.data.value;
  if (order.paymentMethod !== "bkash") {
    return c.json({ error: "Only submitted bKash payments require manual verification." }, 400);
  }
  const updated = {
    ...order,
    paymentStatus: body.paymentStatus,
    paymentVerifiedAt: body.paymentStatus === "Verified" ? new Date().toISOString() : null,
    paymentVerifiedBy: auth.user.id,
    updatedAt: new Date().toISOString(),
  };
  await kv.set(rows.data.key, updated);
  return c.json({ order: updated });
});

app.post(`${route}/admin/gallery`, async (c) => {
  const auth = await requireAdmin(c);
  if (!auth.user) return auth.response;
  const body = await c.req.parseBody();
  const file = body.file;
  if (!(file instanceof File)) return c.json({ error: "An image file is required." }, 400);
  if (!galleryTypes.has(file.type) || file.size > maxGalleryBytes) {
    return c.json({ error: "Use a JPG, PNG, or WEBP image no larger than 20 MB." }, 400);
  }
  let submitted: any = {};
  try {
    submitted = JSON.parse(String(body.meta || "{}"));
  } catch {
    return c.json({ error: "Invalid photo metadata." }, 400);
  }
  const id = `${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${id}.${extension}`;
  const { error: uploadError } = await serviceClient().storage
    .from(galleryBucket)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) return c.json({ error: uploadError.message }, 400);

  const { data: publicData } = serviceClient().storage.from(galleryBucket).getPublicUrl(path);
  const record = {
    id,
    name: String(submitted.name || file.name.replace(/\.[^.]+$/, "")).slice(0, 120),
    url: publicData.publicUrl,
    path,
    size: file.size,
    category: String(submitted.category || "regular").slice(0, 80),
    flavour: String(submitted.flavour || "").slice(0, 100),
    cake_size: String(submitted.cake_size || "").slice(0, 100),
    price: String(submitted.price || "").slice(0, 50),
    uploaded_at: new Date().toISOString(),
  };
  try {
    await writeGalleryMeta(path, record);
  } catch (metaError) {
    await serviceClient().storage.from(galleryBucket).remove([path]);
    return c.json({ error: metaError instanceof Error ? metaError.message : "Metadata upload failed." }, 500);
  }
  return c.json({ photo: record }, 201);
});

app.patch(`${route}/admin/gallery/:id`, async (c) => {
  const auth = await requireAdmin(c);
  if (!auth.user) return auth.response;
  const body = await c.req.json().catch(() => null);
  const path = String(body?.path || "");
  if (!validGalleryPath(path)) return c.json({ error: "Invalid photo path." }, 400);
  const record = {
    id: c.req.param("id"),
    name: String(body?.name || "").slice(0, 120),
    url: String(body?.url || ""),
    path,
    size: Number(body?.size) || 0,
    category: String(body?.category || "regular").slice(0, 80),
    flavour: String(body?.flavour || "").slice(0, 100),
    cake_size: String(body?.cake_size || "").slice(0, 100),
    price: String(body?.price || "").slice(0, 50),
    uploaded_at: String(body?.uploaded_at || new Date().toISOString()),
  };
  await writeGalleryMeta(path, record);
  return c.json({ photo: record });
});

app.post(`${route}/admin/gallery/delete`, async (c) => {
  const auth = await requireAdmin(c);
  if (!auth.user) return auth.response;
  const body = await c.req.json().catch(() => null);
  const path = String(body?.path || "");
  if (!validGalleryPath(path)) return c.json({ error: "Invalid photo path." }, 400);
  const { error } = await serviceClient().storage.from(galleryBucket).remove([path, `${path}.meta.json`]);
  if (error) return c.json({ error: error.message }, 400);
  return c.json({ success: true });
});

app.get(`${route}/admin/customers`, async (c) => {
  const auth = await requireAdmin(c);
  if (!auth.user) return auth.response;
  const { data, error } = await serviceClient().auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) return c.json({ error: error.message }, 500);
  const customers = await Promise.all(data.users.map(async (user: any) => ({
    id: user.id,
    email: user.email,
    name: user.user_metadata?.name ?? user.user_metadata?.full_name ?? "",
    role: await roleForUser(user),
    createdAt: user.created_at,
    lastSignInAt: user.last_sign_in_at,
    deactivated: Boolean(user.banned_until && new Date(user.banned_until) > new Date()),
  })));
  return c.json({ customers });
});

app.patch(`${route}/admin/customers/:id`, async (c) => {
  const auth = await requireAdmin(c);
  if (!auth.user) return auth.response;
  const body = await c.req.json().catch(() => null);
  if (typeof body?.deactivated !== "boolean") return c.json({ error: "Invalid account state." }, 400);
  const { data: target } = await serviceClient().auth.admin.getUserById(c.req.param("id"));
  if (!target.user) return c.json({ error: "Customer not found." }, 404);
  if (await roleForUser(target.user) !== "CUSTOMER") {
    return c.json({ error: "Allowlisted administrator accounts cannot be deactivated here." }, 403);
  }
  const { error } = await serviceClient().auth.admin.updateUserById(target.user.id, {
    ban_duration: body.deactivated ? "876000h" : "none",
  });
  if (error) return c.json({ error: error.message }, 500);
  return c.json({ success: true });
});

app.get(`${route}/admin/reports`, async (c) => {
  const auth = await requireAdmin(c);
  if (!auth.user) return auth.response;
  const orders = await kv.getByPrefix("order:");
  const delivered = orders.filter((order: any) => order.status === "Delivered");
  return c.json({
    totalOrders: orders.length,
    pendingOrders: orders.filter((order: any) => order.status === "Pending").length,
    deliveredOrders: delivered.length,
    pendingPayments: orders.filter((order: any) => order.paymentStatus === "Pending Verification").length,
    revenue: delivered.reduce((sum: number, order: any) => sum + Number(order.totalPrice || 0), 0),
  });
});

app.get(`${route}/admin/settings`, async (c) => {
  const auth = await requireAdmin(c);
  if (!auth.user) return auth.response;
  const settings = (await kv.get("website:settings")) ?? {
    bakeryName: "Flourish & Frost",
    phone: "01923820214",
    address: "40, Dolkhola Road, Khulna",
    announcement: "",
  };
  return c.json({ settings });
});

app.put(`${route}/admin/settings`, async (c) => {
  const auth = await requireAdmin(c);
  if (!auth.user) return auth.response;
  const body = await c.req.json().catch(() => null);
  const settings = {
    bakeryName: String(body?.bakeryName || "").trim().slice(0, 100),
    phone: String(body?.phone || "").trim().slice(0, 50),
    address: String(body?.address || "").trim().slice(0, 300),
    announcement: String(body?.announcement || "").trim().slice(0, 500),
  };
  if (!settings.bakeryName || !settings.phone || !settings.address) {
    return c.json({ error: "Bakery name, phone, and address are required." }, 400);
  }
  await kv.set("website:settings", settings);
  return c.json({ settings });
});

Deno.serve(app.fetch);
