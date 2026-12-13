import { useEffect, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../../utils/supabase/client";
import { type Page } from "../App";
import { getCurrentAccount } from "../lib/accountAPI";

type Mode = "login" | "signup" | "guest";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function friendlyAuthError(message: string) {
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials")) {
    return "The email or password you entered is incorrect.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Please confirm your email before logging in.";
  }
  if (normalized.includes("user already registered")) {
    return "An account with this email already exists. Try logging in instead.";
  }
  if (normalized.includes("rate limit") || normalized.includes("rate_limit") || normalized.includes("too many")) {
    return "Too many attempts. Please wait a moment and try again.";
  }

  return message;
}

interface Props {
  navigate: (page: Page) => void;
  isAdmin: boolean;
  initialMode: "login" | "signup";
}

export default function Login({ navigate, isAdmin, initialMode }: Props) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [user, setUser] = useState<User | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [recoveringPassword, setRecoveringPassword] = useState(
    () => window.location.hash.includes("type=recovery") || window.location.search.includes("type=recovery"),
  );

  useEffect(() => {
    let active = true;

    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setError(friendlyAuthError(sessionError.message));
      setUser(data.session?.user ?? null);
      setCheckingSession(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY") setRecoveringPassword(true);
      setUser(session?.user ?? null);
      setCheckingSession(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const resetFeedback = () => {
    setError("");
    setNotice("");
  };

  const changeMode = (nextMode: Mode) => {
    setMode(nextMode);
    setPassword("");
    setConfirmPassword("");
    resetFeedback();
  };

  const validate = () => {
    const cleanEmail = email.trim();

    if (mode === "signup" && name.trim().length < 2) {
      return "Please enter your full name.";
    }
    if (!emailPattern.test(cleanEmail)) {
      return "Please enter a valid email address.";
    }
    if (password.length < 8) {
      return "Password must be at least 8 characters.";
    }
    if (mode === "signup" && password !== confirmPassword) {
      return "Passwords do not match.";
    }

    return "";
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resetFeedback();

    if (mode === "guest") {
      setNotice("You can continue browsing as a guest. Log in when you are ready to order.");
      return;
    }

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    const cleanEmail = email.trim().toLowerCase();
    const reservedAdminEmails = ["tamannaankona896@gmail.com"];

    try {
      if (mode === "signup") {
        if (reservedAdminEmails.includes(cleanEmail)) {
          throw new Error("This email cannot be registered here. Please log in instead.");
        }
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              name: name.trim(),
              full_name: name.trim(),
            },
          },
        });

        if (signUpError) throw signUpError;

        if (data.session) {
          setUser(data.user);
        } else {
          setNotice("Account created. Check your email to confirm your account, then log in.");
          setMode("login");
          setPassword("");
          setConfirmPassword("");
        }
      } else {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (signInError) throw signInError;
        const account = await getCurrentAccount();
        setUser(data.user);
        setPassword("");
        navigate(account.role === "OWNER" ? "admin" : "my-orders");
      }
    } catch (authError) {
      const message = authError instanceof Error ? authError.message : "Authentication failed. Please try again.";
      setError(friendlyAuthError(message));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    resetFeedback();
    setSubmitting(true);
    const { error: signOutError } = await supabase.auth.signOut();
    setSubmitting(false);

    if (signOutError) {
      setError(friendlyAuthError(signOutError.message));
      return;
    }

    setUser(null);
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setMode("login");
  };

  const handleForgotPassword = async () => {
    resetFeedback();
    const cleanEmail = email.trim().toLowerCase();
    if (!emailPattern.test(cleanEmail)) {
      setError("Enter your email address first, then select Forgot password.");
      return;
    }
    setSubmitting(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${window.location.origin}/customer/login`,
    });
    setSubmitting(false);
    if (resetError) {
      setError(friendlyAuthError(resetError.message));
      return;
    }
    setNotice("Password reset email sent. Open its secure link to choose a new password.");
  };

  const handlePasswordUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resetFeedback();
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setSubmitting(false);
    if (updateError) {
      setError(friendlyAuthError(updateError.message));
      return;
    }
    setPassword("");
    setConfirmPassword("");
    setRecoveringPassword(false);
    setNotice("Password updated successfully. You can continue to your account.");
  };

  const inputClass = "w-full px-4 py-3 rounded-2xl border-2 outline-none text-sm font-medium transition-all focus:border-[#D6336C]";
  const inputStyle = { borderColor: "#FFD3E4", background: "#FFF1E1", color: "#4A2E3B", fontFamily: "'Quicksand', sans-serif" };

  if (checkingSession) {
    return (
      <div style={{ background: "#FFF1E1", minHeight: "80vh" }} className="flex items-center justify-center px-6 py-20">
        <p role="status" style={{ color: "#7A5568" }}>Loading your account...</p>
      </div>
    );
  }

  if (recoveringPassword) {
    return (
      <div style={{ background: "#FFF1E1", minHeight: "80vh" }} className="flex items-center justify-center px-6 py-16">
        <form onSubmit={handlePasswordUpdate} className="max-w-sm w-full flex flex-col gap-4">
          <h1 className="text-4xl font-bold text-center" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>Choose a new password</h1>
          <input type="password" autoComplete="new-password" className={inputClass} style={inputStyle} placeholder="New password" aria-label="New password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          <input type="password" autoComplete="new-password" className={inputClass} style={inputStyle} placeholder="Confirm new password" aria-label="Confirm new password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
          {error && <p role="alert" className="text-sm text-center" style={{ color: "#B42318" }}>{error}</p>}
          <button type="submit" disabled={submitting} className="w-full py-3.5 rounded-2xl font-bold text-lg disabled:opacity-60" style={{ background: "#D6336C", color: "#fff" }}>{submitting ? "Updating..." : "Update password"}</button>
        </form>
      </div>
    );
  }

  if (user) {
    const displayName = typeof user.user_metadata?.name === "string" ? user.user_metadata.name : "";

    return (
      <div style={{ background: "#FFF1E1", minHeight: "80vh" }} className="flex flex-col items-center justify-center px-6 py-20">
        <div className="max-w-md w-full flex flex-col items-center gap-6">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center text-4xl shadow-md"
            style={{ background: "#FFD3E4", border: "3px solid #D6336C" }}
          >
            🐱
          </div>
          <div className="text-center">
            <h2 className="text-3xl font-bold" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>
              Welcome back{displayName ? `, ${displayName}` : ""}!
            </h2>
            <p className="mt-1" style={{ color: "#7A5568" }}>{user.email}</p>
          </div>

          <div
            className="w-full rounded-3xl p-10 flex flex-col items-center gap-4 text-center"
            style={{ background: "#fff", border: "2px dashed #FFD3E4" }}
          >
            <svg viewBox="0 0 80 80" width="72" height="72" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="40" cy="45" r="22" fill="#FFD3E4" />
              <polygon points="22,28 14,10 30,26" fill="#D6336C" />
              <polygon points="58,28 66,10 50,26" fill="#D6336C" />
              <circle cx="33" cy="42" r="4" fill="#4A2E3B" />
              <circle cx="47" cy="42" r="4" fill="#4A2E3B" />
              <circle cx="34.5" cy="41" r="1.5" fill="#fff" />
              <circle cx="48.5" cy="41" r="1.5" fill="#fff" />
              <ellipse cx="40" cy="50" rx="3" ry="2" fill="#D6336C" />
              <path d="M37 54 Q40 51 43 54" stroke="#4A2E3B" strokeWidth="1.5" fill="none" strokeLinecap="round" />
              <line x1="18" y1="47" x2="33" y2="50" stroke="#4A2E3B" strokeWidth="1" opacity="0.4" />
              <line x1="18" y1="51" x2="33" y2="51" stroke="#4A2E3B" strokeWidth="1" opacity="0.4" />
              <line x1="62" y1="47" x2="47" y2="50" stroke="#4A2E3B" strokeWidth="1" opacity="0.4" />
              <line x1="62" y1="51" x2="47" y2="51" stroke="#4A2E3B" strokeWidth="1" opacity="0.4" />
              <ellipse cx="40" cy="64" rx="14" ry="10" fill="#FFD3E4" />
              <circle cx="33" cy="63" r="3" fill="#FFB3C8" />
              <circle cx="40" cy="62" r="3" fill="#FFB3C8" />
              <circle cx="47" cy="63" r="3" fill="#FFB3C8" />
            </svg>

            <h3 className="text-xl font-bold" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
              No orders yet...
            </h3>
            <p className="text-sm" style={{ color: "#7A5568" }}>
              Mochi's a little sad. Your cake history will appear here once you place your first order!
            </p>
            <div className="flex gap-2 text-xl mt-1">
              <span>🐾</span><span>🎂</span><span>🐾</span>
            </div>
          </div>

          {error && <p role="alert" className="text-sm text-center" style={{ color: "#B42318" }}>{error}</p>}
          <button
            type="button"
            onClick={handleLogout}
            disabled={submitting}
            className="text-sm py-2 px-4 rounded-full border transition-all hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-60"
            style={{ borderColor: "#FFD3E4", color: "#7A5568" }}
          >
            {submitting ? "Signing out..." : "Sign out"}
          </button>
          <div className="flex gap-3">
            {!isAdmin && (
              <button type="button" onClick={() => navigate("my-orders")} className="px-4 py-2 rounded-full text-sm font-semibold" style={{ background: "#FFD3E4", color: "#D6336C" }}>
                Customer Dashboard
              </button>
            )}
            {isAdmin && (
              <button type="button" onClick={() => navigate("admin")} className="px-4 py-2 rounded-full text-sm font-semibold" style={{ background: "#4A2E3B", color: "#fff" }}>
                Owner Dashboard
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: "#FFF1E1", minHeight: "80vh" }} className="flex items-center justify-center px-6 py-16">
      <div className="max-w-sm w-full flex flex-col items-center gap-6">
        <div
          className="w-20 h-20 rounded-full flex items-center justify-center text-4xl shadow-md"
          style={{ background: "#FFD3E4", border: "3px solid #D6336C" }}
        >
          🐱
        </div>

        <div className="text-center">
          <h1 className="text-4xl font-bold" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>
            {mode === "login" ? "Welcome back!" : mode === "signup" ? "Join us!" : "Ordering as Guest"}
          </h1>
          <p className="text-sm mt-1" style={{ color: "#7A5568" }}>
            {mode === "login" ? "So glad you're here 🐾" : mode === "signup" ? "Let's get you set up 🎂" : "Quick and easy, no account needed"}
          </p>
        </div>

        {mode !== "guest" && (
          <div className="flex w-full rounded-2xl p-1" style={{ background: "#FFD3E4" }}>
            {(["login", "signup"] as const).map((nextMode) => (
              <button
                type="button"
                key={nextMode}
                onClick={() => navigate(nextMode === "login" ? "login" : "signup")}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold capitalize transition-all"
                style={{
                  background: mode === nextMode ? "#fff" : "transparent",
                  color: mode === nextMode ? "#D6336C" : "#7A5568",
                  boxShadow: mode === nextMode ? "0 2px 8px rgba(0,0,0,0.08)" : "none",
                }}
              >
                {nextMode === "login" ? "Log In" : "Sign Up"}
              </button>
            ))}
          </div>
        )}

        <form className="w-full flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          {mode === "signup" && (
            <input
              type="text"
              name="name"
              autoComplete="name"
              className={inputClass}
              style={inputStyle}
              placeholder="Full name"
              aria-label="Full name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={submitting}
              required
            />
          )}
          <input
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            className={inputClass}
            style={inputStyle}
            placeholder="Email address"
            aria-label="Email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={submitting}
            required
          />
          {mode !== "guest" && (
            <input
              type="password"
              name="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              className={inputClass}
              style={inputStyle}
              placeholder="Password"
              aria-label="Password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={submitting}
              required
            />
          )}
          {mode === "signup" && (
            <input
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              className={inputClass}
              style={inputStyle}
              placeholder="Confirm password"
              aria-label="Confirm password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              disabled={submitting}
              required
            />
          )}

          {error && <p role="alert" className="text-sm text-center" style={{ color: "#B42318" }}>{error}</p>}
          {notice && <p role="status" className="text-sm text-center" style={{ color: "#27734C" }}>{notice}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-2xl font-bold text-lg transition-all hover:scale-105 active:scale-95 shadow-md disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100"
            style={{ background: "#D6336C", color: "#fff", fontFamily: "'Fredoka', sans-serif" }}
          >
            {submitting ? "Please wait..." : mode === "login" ? "Log In" : mode === "signup" ? "Create Account" : "Continue as Guest"}
          </button>

          {mode !== "guest" && (
            <>
            {mode === "login" && (
              <button type="button" onClick={() => void handleForgotPassword()} disabled={submitting} className="text-sm text-center font-semibold" style={{ color: "#D6336C" }}>
                Forgot password?
              </button>
            )}
            <button
              type="button"
              onClick={() => changeMode("guest")}
              className="w-full py-3 rounded-2xl font-semibold text-sm border-2 transition-all hover:opacity-80"
              style={{ borderColor: "#FFD3E4", color: "#7A5568", background: "transparent" }}
            >
              Continue browsing as guest
            </button>
            </>
          )}
          {mode === "guest" && (
            <button
              type="button"
              onClick={() => changeMode("login")}
              className="text-sm text-center"
              style={{ color: "#D6336C" }}
            >
              ← Back to log in
            </button>
          )}
        </form>

        <div className="flex gap-2 text-lg opacity-50">
          <span>🐾</span><span>🐾</span><span>🐾</span>
        </div>
      </div>
    </div>
  );
}
