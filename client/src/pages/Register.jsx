import { useNavigate } from "react-router-dom";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import {
  UserPlus,
  TreePine,
  Building2,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
} from "lucide-react";

export default function Register() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const onNavigate = navigate;
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const validate = () => {
    const errs = {};
    if (!name.trim() || name.trim().length < 3 || !/^[A-Za-z\s]+$/.test(name.trim())) {
      errs.name = "Name must be at least 3 characters (alphabets/spaces only)";
    }
    if (!phone.trim() || !/^(09|\+?959)[0-9]{7,9}$/.test(phone.trim())) {
      errs.phone = "ဖုန်းနံပါတ် ပုံစံ မမှန်ကန်ပါ (e.g. 09xxxxxxxx)";
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = "Email format is invalid";
    }
    if (!password || password.length < 6 || !/^(?=.*[A-Za-z])(?=.*\d).{6,}$/.test(password)) {
      errs.password = "Password must be min 6 characters with 1 letter and 1 number";
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    setTouched({ name: true, phone: true, email: true, password: true });
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await register({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        password,
      });

      setSuccessMsg("Welcome to Eco Link! Redirecting to events map...");
      setTimeout(() => {
        onNavigate("/");
      }, 1200);
    } catch (err) {
      console.error("Registration error:", err);
      setErrorMsg(err.response?.data?.error?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-8 space-y-5">
      {/* Brand Header */}
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white mx-auto shadow-lg shadow-emerald-600/30">
          <TreePine className="w-6 h-6" />
        </div>
<h1 className="text-2xl font-black text-slate-900 tracking-tight">{t("pages.register.title")}</h1>
          <p className="text-xs text-slate-500 font-medium">
            {t("pages.register.subtitle")}
        </p>
      </div>

      <div className="glass-panel rounded-3xl shadow-2xl p-6 sm:p-7 space-y-5">
        {errorMsg && (
          <div className="p-3 bg-rose-500/15 backdrop-blur-md border border-rose-500/30 text-rose-950 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-150">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-500/15 backdrop-blur-md border border-emerald-500/30 text-emerald-950 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-150">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Full Name */}
          <div>
            <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
              Full Name *
            </label>
            <input
              id="input-register-name"
              type="text"
              required
              placeholder="e.g. Maya Chen"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => setTouched({ ...touched, name: true })}
              className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900 shadow-2xs"
            />
            {touched.name && errors.name && (
              <p className="text-rose-500 text-[10px] mt-1 font-medium">{errors.name}</p>
            )}
          </div>

          {/* Phone Number */}
          <div>
            <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
              Phone Number *
            </label>
            <input
              id="input-register-phone"
              type="tel"
              required
              placeholder="e.g. 09123456789"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onBlur={() => setTouched({ ...touched, phone: true })}
              className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900 shadow-2xs"
            />
            {touched.phone && errors.phone && (
              <p className="text-rose-500 text-[10px] mt-1 font-medium">{errors.phone}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
              Email Address *
            </label>
            <input
              id="input-register-email"
              type="email"
              required
              placeholder="e.g. maya@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched({ ...touched, email: true })}
              className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900 shadow-2xs"
            />
            {touched.email && errors.email && (
              <p className="text-rose-500 text-[10px] mt-1 font-medium">{errors.email}</p>
            )}
          </div>

          {/* Password */}
          <div>
            <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
              Password *
            </label>
            <div className="relative">
              <input
                id="input-register-password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setTouched({ ...touched, password: true })}
                className="w-full px-3.5 py-2.5 pr-10 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900 shadow-2xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {touched.password && errors.password && (
              <p className="text-rose-500 text-[10px] mt-1 font-medium">{errors.password}</p>
            )}
          </div>

          <button
            id="btn-register-submit"
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-lg shadow-emerald-600/25 active:scale-98 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <UserPlus className="w-4 h-4" />
            <span>{loading ? "Creating Account..." : "Create Account"}</span>
          </button>
        </form>

        {/* Org Application Pointer */}
        <div className="flex items-start gap-2 p-3 glass-card-subtle rounded-2xl text-[11px] leading-relaxed">
          <Building2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <p className="text-slate-600 font-medium">
            Representing an organization? Sign up first, then{" "}
            <button
              onClick={() => onNavigate("/apply-org")}
              className="font-black text-emerald-800 hover:text-emerald-950 underline underline-offset-2"
            >
              apply for organization status
            </button>{" "}
            from your profile to unlock event publishing.
          </p>
        </div>

        <div className="pt-1 text-center text-xs text-slate-500 font-medium">
          Already registered?{" "}
          <button
            onClick={() => onNavigate("/login")}
            className="font-black text-emerald-800 hover:text-emerald-950 underline underline-offset-2"
          >
            Log in here
          </button>
        </div>
      </div>
    </div>
  );
}
