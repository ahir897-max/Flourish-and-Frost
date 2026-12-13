import { useState } from "react";
import { type Page } from "../App";
import logoImg from "../imports/WhatsApp_Image_2026-09-15_at_9.11.33_PM__1_.jpeg";
import type { Account } from "../lib/accountAPI";

interface Props {
  current: Page;
  navigate: (page: Page) => void;
  account: Account | null;
}

const links: { label: string; page: Page }[] = [
  { label: "Home", page: "home" },
  { label: "About", page: "about" },
  { label: "Gallery", page: "gallery" },
  { label: "Order", page: "order" },
  { label: "Pricing", page: "pricing" },
  { label: "Find Us", page: "location" },
];

export default function Nav({ current, navigate, account }: Props) {
  const [open, setOpen] = useState(false);

  const go = (page: Page) => {
    navigate(page);
    setOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <nav
      className="sticky top-0 z-50 px-6 py-3 flex items-center justify-between shadow-sm"
      style={{ background: "rgba(255, 241, 225, 0.92)", backdropFilter: "blur(12px)", borderBottom: "1.5px solid #FFD3E4" }}
    >
      {/* Logo */}
      <button
        onClick={() => go("home")}
        className="flex items-center gap-2 transition-transform hover:scale-105"
      >
        <img
          src={logoImg}
          alt="Flourish and Frost"
          className="w-9 h-9 rounded-xl object-cover"
          style={{ border: "2px solid #FFD3E4" }}
        />
        <span
          className="text-xl font-bold"
          style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}
        >
          Flourish & Frost
        </span>
      </button>

      {/* Desktop nav */}
      <div className="hidden md:flex items-center gap-1">
        {links.map(({ label, page }) => (
          <button
            key={page}
            onClick={() => go(page)}
            className="px-4 py-2 rounded-2xl text-sm font-semibold transition-all hover:bg-[#FFD3E4]"
            style={{
              background: current === page ? "#FFD3E4" : "transparent",
              color: current === page ? "#D6336C" : "#4A2E3B",
            }}
          >
            {label}
          </button>
        ))}
        <button
          onClick={() => go("payment")}
          className="ml-2 px-4 py-2 rounded-2xl text-sm font-semibold transition-all hover:opacity-90"
          style={{ background: current === "payment" ? "#4A2E3B" : "#D6336C", color: "#fff" }}
        >
          Pay
        </button>
        <button
          onClick={() => go("login")}
          className="ml-1 px-4 py-2 rounded-2xl text-sm font-semibold border-2 transition-all hover:bg-[#FFD3E4]"
          style={{
            borderColor: "#D6336C",
            color: "#D6336C",
            background: current === "login" ? "#FFD3E4" : "transparent",
          }}
        >
          Account
        </button>
        {account?.role === "CUSTOMER" && (
          <button
            onClick={() => go("my-orders")}
            className="ml-1 px-3 py-2 rounded-2xl text-sm font-semibold transition-all hover:bg-[#FFD3E4]"
            style={{ color: "#D6336C", background: current === "my-orders" ? "#FFD3E4" : "transparent" }}
          >
            My Orders
          </button>
        )}
        {account?.role === "OWNER" && (
          <button
            onClick={() => go("admin")}
            className="ml-1 px-3 py-2 rounded-2xl text-sm font-semibold transition-all hover:opacity-90"
            style={{ color: "#fff", background: "#4A2E3B" }}
          >
            Owner
          </button>
        )}
      </div>

      {/* Hamburger */}
      <button
        className="md:hidden flex flex-col gap-1.5 p-2"
        onClick={() => setOpen(!open)}
        aria-label="Toggle menu"
      >
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-6 h-0.5 rounded-full transition-all"
            style={{ background: "#D6336C" }}
          />
        ))}
      </button>

      {/* Mobile menu */}
      {open && (
        <div
          className="absolute top-full left-0 right-0 flex flex-col gap-1 p-4 md:hidden shadow-lg"
          style={{ background: "#FFF1E1", borderBottom: "1.5px solid #FFD3E4" }}
        >
          {[
            ...links,
            { label: "Pay", page: "payment" as Page },
            { label: "Account", page: "login" as Page },
            ...(account?.role === "CUSTOMER" ? [{ label: "My Orders", page: "my-orders" as Page }] : []),
            ...(account?.role === "OWNER" ? [{ label: "Owner", page: "admin" as Page }] : []),
          ].map(({ label, page }) => (
            <button
              key={page}
              onClick={() => go(page)}
              className="py-3 px-4 rounded-2xl text-sm font-semibold text-left transition-all hover:bg-[#FFD3E4]"
              style={{
                background: current === page ? "#FFD3E4" : "transparent",
                color: current === page ? "#D6336C" : "#4A2E3B",
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </nav>
  );
}
