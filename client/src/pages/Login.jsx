import { useNavigate } from "react-router-dom";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import {
  LogIn,
  TreePine,
  AlertCircle,
} from "lucide-react";

export default function Login() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const onNavigate = navigate;
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setErrorMsg("");

    try {
      await login(email.trim(), password);
      onNavigate("/");
    } catch (err) {
      console.error("Login error:", err);
      setErrorMsg(err.response?.data?.error?.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8 space-y-5">
      {/* Brand Header */}
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white mx-auto shadow-lg shadow-emerald-600/30">
          <TreePine className="w-6 h-6" />
        </div>
<h1 className="text-2xl font-black text-slate-900 tracking-tight">{t("pages.login.title")}</h1>
          <p className="text-xs text-slate-500 font-medium">
            {t("pages.login.subtitle")}
        </p>
      </div>

      {/* Main Login Form */}
      <div className="glass-panel rounded-3xl shadow-2xl p-6 sm:p-7 space-y-5">
        {errorMsg && (
          <div className="p-3 bg-rose-500/15 backdrop-blur-md border border-rose-500/30 text-rose-950 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-150">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
              Email Address
            </label>
            <input
              id="input-login-email"
              type="email"
              required
              placeholder="e.g. volunteer@greenpulse.eco"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900 shadow-2xs"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider">
                Password
              </label>
            </div>
            <input
              id="input-login-password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900 shadow-2xs"
            />
          </div>

          <button
            id="btn-login-submit"
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-lg shadow-emerald-600/25 active:scale-98 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? "Signing In..." : "Sign In to Eco Link"}</span>
          </button>
        </form>

        <div className="pt-1 text-center text-xs text-slate-500 font-medium">
          Don't have an account?{" "}
          <button
            onClick={() => onNavigate("/register")}
            className="font-black text-emerald-800 hover:text-emerald-950 underline underline-offset-2"
          >
            Register here
          </button>
        </div>
      </div>
    </div>
  );
}
