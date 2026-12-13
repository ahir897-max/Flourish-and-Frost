import { useEffect, useMemo, useState } from "react";
import {
  Navigate,
  Outlet,
  createBrowserRouter,
  useLocation,
  useNavigate,
  useOutletContext,
} from "react-router";
import Nav from "./components/Nav";
import Home from "./pages/Home";
import About from "./pages/About";
import Location from "./pages/Location";
import Order from "./pages/Order";
import Gallery from "./pages/Gallery";
import Pricing from "./pages/Pricing";
import Payment from "./pages/Payment";
import Login from "./pages/Login";
import MyOrders from "./pages/MyOrders";
import AdminDashboard from "./pages/AdminDashboard";
import { useAccount } from "./lib/useAccount";
import { getPublicSettings, type Account, type WebsiteSettings } from "./lib/accountAPI";
import { type Page } from "./App";

const pagePaths: Record<Page, string> = {
  home: "/home",
  about: "/about",
  location: "/location",
  order: "/order",
  gallery: "/gallery",
  pricing: "/pricing",
  payment: "/payment",
  login: "/customer/login",
  signup: "/customer/signup",
  "my-orders": "/customer",
  admin: "/admin",
};

function pageFromPath(pathname: string): Page {
  if (pathname === "/admin") return "admin";
  if (pathname === "/admin/login") return "login";
  if (pathname === "/customer") return "my-orders";
  if (pathname === "/customer/signup") return "signup";
  if (pathname === "/customer/login") return "login";
  const match = (Object.entries(pagePaths) as [Page, string][]).find(([, path]) => path === pathname);
  return match?.[0] ?? "home";
}

interface AppRouteContext {
  account: Account | null;
  accountLoading: boolean;
  selectedProductId: string;
  setSelectedProductId: (id: string) => void;
  navigatePage: (page: Page) => void;
}

function useAppRouteContext() {
  return useOutletContext<AppRouteContext>();
}

function LoadingAccount() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center" style={{ background: "#FFF1E1", color: "#7A5568" }}>
      <p role="status">Restoring your secure session...</p>
    </div>
  );
}

function RootLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedProductId, setSelectedProductId] = useState("6inch");
  const [settings, setSettings] = useState<WebsiteSettings>({
    bakeryName: "Flourish & Frost",
    phone: "01923820214",
    address: "40, Dolkhola Road, Khulna",
    announcement: "",
  });
  const { account, loading: accountLoading } = useAccount();

  useEffect(() => {
    void getPublicSettings().then(({ settings: savedSettings }) => setSettings(savedSettings)).catch(() => {});
  }, []);

  const navigatePage = useMemo(
    () => (page: Page) => {
      void navigate(pagePaths[page]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [navigate],
  );

  const context: AppRouteContext = {
    account,
    accountLoading,
    selectedProductId,
    setSelectedProductId,
    navigatePage,
  };

  return (
    <div style={{ minHeight: "100%", background: "transparent", fontFamily: "'Quicksand', sans-serif" }}>
      <Nav current={pageFromPath(location.pathname)} navigate={navigatePage} account={account} />
      <main>
        <Outlet context={context} />
      </main>
      <footer className="py-10 px-6 text-center mt-0" style={{ background: "#4A2E3B", color: "#FFD3E4" }}>
        <div className="flex justify-center gap-4 mb-3 text-2xl">
          <span>🐾</span><span>🎂</span><span>🐾</span>
        </div>
        <p className="text-lg font-bold" style={{ fontFamily: "'Fredoka', sans-serif", color: "#FFD3E4" }}>
          {settings.bakeryName}
        </p>
        <p className="text-sm mt-1 opacity-70">{settings.address} · {settings.phone}</p>
        <p className="text-xs mt-4 opacity-50">Made with 🧈 and a whole lot of love · © 2026 Flourish & Frost</p>
      </footer>
    </div>
  );
}

function SessionLanding() {
  const { account, accountLoading, navigatePage } = useAppRouteContext();
  if (accountLoading) return <LoadingAccount />;
  if (account?.role === "OWNER") return <Navigate to="/admin" replace />;
  if (account?.role === "CUSTOMER") return <Navigate to="/customer" replace />;
  return <Home navigate={navigatePage} />;
}

function OwnerRoute() {
  const { account, accountLoading, navigatePage } = useAppRouteContext();
  if (accountLoading) return <LoadingAccount />;
  if (!account) return <Navigate to="/customer/login" replace />;
  if (account.role !== "OWNER") return <Navigate to="/customer" replace />;
  return <AdminDashboard navigate={navigatePage} />;
}

function CustomerRoute() {
  const { account, accountLoading, navigatePage } = useAppRouteContext();
  if (accountLoading) return <LoadingAccount />;
  if (!account) return <Navigate to="/customer/login" replace />;
  if (account.role !== "CUSTOMER") return <Navigate to="/admin" replace />;
  return <MyOrders navigate={navigatePage} />;
}

function CustomerPaymentRoute() {
  const { account, accountLoading } = useAppRouteContext();
  if (accountLoading) return <LoadingAccount />;
  if (!account) return <Navigate to="/customer/login" replace />;
  if (account.role !== "CUSTOMER") return <Navigate to="/admin" replace />;
  return <Payment />;
}

function HomePage() {
  return <Home navigate={useAppRouteContext().navigatePage} />;
}

function OrderPage() {
  const { navigatePage, selectedProductId } = useAppRouteContext();
  return <Order navigate={navigatePage} selectedProductId={selectedProductId} />;
}

function PricingPage() {
  const { navigatePage, setSelectedProductId } = useAppRouteContext();
  return <Pricing navigate={navigatePage} onSelectProduct={setSelectedProductId} />;
}

function CustomerLoginPage({ initialMode }: { initialMode: "login" | "signup" }) {
  const { account, navigatePage } = useAppRouteContext();
  return <Login navigate={navigatePage} isAdmin={account?.role === "OWNER"} initialMode={initialMode} />;
}

export const router = createBrowserRouter([
  {
    path: "/",
    Component: RootLayout,
    children: [
      { index: true, Component: SessionLanding },
      { path: "home", Component: HomePage },
      { path: "about", Component: About },
      { path: "location", Component: Location },
      { path: "gallery", Component: Gallery },
      { path: "pricing", Component: PricingPage },
      { path: "order", Component: OrderPage },
      { path: "payment", Component: CustomerPaymentRoute },
      { path: "customer/login", element: <CustomerLoginPage initialMode="login" /> },
      { path: "customer/signup", element: <CustomerLoginPage initialMode="signup" /> },
      { path: "customer", Component: CustomerRoute },
      { path: "admin/login", element: <Navigate to="/customer/login" replace /> },
      { path: "admin", Component: OwnerRoute },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);
