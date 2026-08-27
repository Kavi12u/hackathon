import { useNavigate } from "react-router-dom";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import api from "../lib/api";
import {
  Building2,
  Globe,
  Mail,
  User,
  FileText,
  Send,
  AlertCircle,
  CheckCircle2,
  Clock,
} from "lucide-react";

const ORG_TYPES = [
  { value: "forestry", label: "Forestry Department" },
  { value: "city_committee", label: "City Committee" },
  { value: "ngo", label: "NGO" },
  { value: "other", label: "Other" },
];

export default function ApplyOrg() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, isAuthenticated, isOrg, refreshUser } = useAuth();

  const [form, setForm] = useState({
    orgName: "",
    orgType: "ngo",
    contactEmail: user?.email || "",
    contactName: user?.name || "",
    website: "",
    mission: "",
  });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const approvalStatus = user?.orgInfo?.approvalStatus;

  const handleChange = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.orgName.trim() || !form.mission.trim()) {
      setErrorMsg("Organization Name and Mission Statement are required.");
      return;
    }

    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await api.patch("/users/me/apply-org", {
        orgName: form.orgName.trim(),
        orgType: form.orgType,
        contactEmail: form.contactEmail.trim(),
        contactName: form.contactName.trim(),
        website: form.website.trim(),
        mission: form.mission.trim(),
      });

      await refreshUser();
      setSuccessMsg("Application submitted! An admin will review your organization details.");
      setTimeout(() => navigate("/"), 2000);
    } catch (err) {
      setErrorMsg(err.response?.data?.error?.message || "Failed to submit application. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto py-12 space-y-4">
        <div className="glass-panel rounded-3xl p-8 text-center space-y-4 shadow-2xl">
          <Building2 className="w-12 h-12 text-slate-400 mx-auto" />
          <h2 className="text-base font-black text-slate-900">Sign in to apply</h2>
          <p className="text-xs text-slate-500 font-medium">
            You need to be logged in to apply for organization status.
          </p>
          <button
            onClick={() => navigate("/login")}
            className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black text-xs rounded-xl transition-all shadow-md"
          >
            Log In
          </button>
        </div>
      </div>
    );
  }

  if (isOrg) {
    return (
      <div className="max-w-xl mx-auto py-12 space-y-4">
        <div className="glass-panel rounded-3xl p-8 text-center space-y-4 shadow-2xl">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
          <h2 className="text-base font-black text-slate-900">You're already an organization</h2>
          <p className="text-xs text-slate-500 font-medium">
            Your organization status is approved. You can create and manage events from your dashboard.
          </p>
          <button
            onClick={() => navigate("/org")}
            className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black text-xs rounded-xl transition-all shadow-md"
          >
            Go to Org Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto py-8 space-y-5">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white mx-auto shadow-lg shadow-emerald-600/30">
          <Building2 className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          {t("pages.applyOrg.title")}
        </h1>
        <p className="text-xs text-slate-500 font-medium">
          {t("pages.applyOrg.subtitle")}
        </p>
      </div>

      {/* Status Banners */}
      {approvalStatus === "pending" && (
        <div className="p-4 bg-amber-500/15 backdrop-blur-md border border-amber-500/30 rounded-2xl flex items-start gap-3">
          <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-black text-amber-950">Application Under Review</p>
            <p className="text-[11px] text-amber-900 mt-0.5 leading-relaxed font-medium">
              Your organization application is pending admin approval. You'll be notified once reviewed.
            </p>
          </div>
        </div>
      )}

      {approvalStatus === "rejected" && (
        <div className="p-4 bg-rose-500/15 backdrop-blur-md border border-rose-500/30 rounded-2xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-xs font-black text-rose-950">Application Rejected</p>
            <p className="text-[11px] text-rose-900 mt-0.5 leading-relaxed font-medium">
              {user?.orgInfo?.rejectionReason
                ? `Reason: ${user.orgInfo.rejectionReason}`
                : "Your previous application was not approved."}{" "}
              You may re-apply below.
            </p>
          </div>
          <button
            onClick={() => navigate("/")}
            className="text-[11px] font-black text-rose-800 hover:text-rose-950 shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="glass-panel rounded-3xl shadow-2xl p-6 sm:p-7 space-y-5">
        {errorMsg && (
          <div className="p-3 bg-rose-500/15 border border-rose-500/30 text-rose-950 rounded-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 text-emerald-950 rounded-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Organization Name */}
          <div>
            <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
              Organization Name *
            </label>
            <input
              id="input-org-name"
              type="text"
              required
              placeholder="e.g. Bay Area Wetland Alliance"
              value={form.orgName}
              onChange={handleChange("orgName")}
              className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900 shadow-2xs"
            />
          </div>

          {/* Org Type */}
          <div>
            <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
              Organization Type *
            </label>
            <select
              id="select-org-type"
              value={form.orgType}
              onChange={handleChange("orgType")}
              className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-bold cursor-pointer text-slate-900 shadow-2xs"
            >
              {ORG_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Contact Name */}
            <div>
              <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
                Representative Contact Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  id="input-contact-name"
                  type="text"
                  placeholder="Full name"
                  value={form.contactName}
                  onChange={handleChange("contactName")}
                  className="w-full pl-9 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900 shadow-2xs"
                />
              </div>
            </div>

            {/* Contact Email */}
            <div>
              <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
                Official Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  id="input-contact-email"
                  type="email"
                  placeholder="org@example.com"
                  value={form.contactEmail}
                  onChange={handleChange("contactEmail")}
                  className="w-full pl-9 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900 shadow-2xs"
                />
              </div>
            </div>
          </div>

          {/* Website */}
          <div>
            <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
              Website / Proof Document URL
            </label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                id="input-website"
                type="url"
                placeholder="https://your-org.org or link to proof of existence"
                value={form.website}
                onChange={handleChange("website")}
                className="w-full pl-9 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden font-medium text-slate-900 shadow-2xs"
              />
            </div>
          </div>

          {/* Mission Statement */}
          <div>
            <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
              Mission Statement *
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 w-3.5 h-3.5 text-slate-400" />
              <textarea
                id="input-mission"
                rows={3}
                required
                placeholder="Describe your eco-stewardship initiatives and past environmental impact projects..."
                value={form.mission}
                onChange={handleChange("mission")}
                className="w-full pl-9 py-2.5 text-xs glass-input rounded-xl focus:bg-white focus:outline-hidden leading-relaxed font-medium text-slate-900 shadow-2xs"
              />
            </div>
          </div>

          {/* Info Note */}
          <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-[11px] text-slate-700 leading-relaxed font-medium">
            <strong>What happens next?</strong> Your application will be reviewed by a platform
            administrator. Once approved, you'll unlock the ability to create and manage eco-events,
            verify volunteer participation, and build your organization's public profile.
          </div>

          <button
            id="btn-apply-org-submit"
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-lg shadow-emerald-600/25 active:scale-98 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Clock className="w-4 h-4 animate-spin" />
                <span>Submitting Application...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Submit Organization Application</span>
              </>
            )}
          </button>
        </form>

        <div className="pt-1 text-center">
          <button
            onClick={() => navigate("/")}
            className="text-xs font-bold text-slate-500 hover:text-slate-700 transition-colors"
          >
            Cancel and go back
          </button>
        </div>
      </div>
    </div>
  );
}
