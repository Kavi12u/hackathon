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
  Image,
  Image as ImageIcon,
  File,
  X,
  Phone,
  Home,
  MapPin,
  CreditCard,
} from "lucide-react";

const ORG_TYPES = [
  { value: "NGO", labelEn: "NGO", labelMy: "NGO" },
  { value: "CBO", labelEn: "CBO", labelMy: "CBO" },
  { value: "Social/Rescue Group", labelEn: "Social / Rescue Group", labelMy: "Social / Rescue Group" },
  { value: "Environmental Group", labelEn: "Environmental Group", labelMy: "Environmental Group" },
  { value: "Other", labelEn: "Other", labelMy: "Other" },
];

const OPERATING_LEVELS = [
  { value: "Township", labelEn: "Township", labelMy: "မြို့နယ်" },
  { value: "District", labelEn: "District", labelMy: "ခရိုင်" },
  { value: "State-Region", labelEn: "State / Region", labelMy: "ပြည်နယ် / တိုင်းဒေသကြီး" },
  { value: "Union", labelEn: "Union", labelMy: "ပြည်ထောင်စု" },
];

const NRC_PLACEHOLDER = "12/YaKaNa(N)123456";
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPT_TYPES = ".jpg,.jpeg,.png,.webp,.pdf";

const NRC_REGEX = /^(?:[1-9]|1[0-4]|[၁-၉]|၁[၀-၄])\s*\/\s*[A-Za-z\u1000-\u109F]+\s*\(\s*[A-Za-z\u1000-\u109F]+\s*\)\s*[0-9၀-၉]{6}$/i;

function normalizeNrc(s) {
  return String(s || '')
    .trim()
    .toUpperCase()
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s*\(\s*/g, '(')
    .replace(/\s*\)\s*/g, ')');
}

export default function ApplyOrg() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, isAuthenticated, isOrg, refreshUser } = useAuth();

  const lang = i18n.language;
  const label = (o) => (lang === "my" ? o.labelMy : o.labelEn);

  const [form, setForm] = useState({
    organizationName: "",
    organizationType: "NGO",
    operatingLevel: "Township",
    township: "",
    officialEmail: user?.email || "",
    websiteOrSocialUrl: "",
    representativeName: user?.name || "",
    phoneNumber: user?.phone || "",
    residentialAddress: "",
    nrcNumber: "",
    websiteOrSocialUrl: "",
    agreedToTerms: false,
  });
  const [files, setFiles] = useState({
    nrcFrontImage: null,
    nrcBackImage: null,
    recommendationLetterImage: null,
  });
  const [previews, setPreviews] = useState({
    nrcFrontImage: null,
    nrcBackImage: null,
    recommendationLetterImage: null,
  });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [uploading, setUploading] = useState({});

  const status = user?.orgInfo?.status;

  const handleChange = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleFileChange = (field) => (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/\.(jpg|jpeg|png|webp|pdf)$/i.test(file.name)) {
      setErrorMsg(`Only jpg/jpeg/png/webp/pdf allowed for ${field}`);
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setErrorMsg(`${field} must be 5MB or smaller`);
      return;
    }
    setErrorMsg("");
    setFiles((prev) => ({ ...prev, [field]: file }));
    setPreviews((prev) => ({ ...prev, [field]: URL.createObjectURL(file) }));
  };

  const removeFile = (field) => {
    if (previews[field]) URL.revokeObjectURL(previews[field]);
    setFiles((prev) => ({ ...prev, [field]: null }));
    setPreviews((prev) => ({ ...prev, [field]: null }));
  };

  const isPdf = (url) => /\.pdf$/i.test(url || "");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const required = [
      ["organizationName", "Organization Name"],
      ["township", "Township"],
      ["officialEmail", "Official Email"],
      ["representativeName", "Representative Name"],
      ["phoneNumber", "Phone Number"],
      ["residentialAddress", "Residential Address"],
      ["nrcNumber", "NRC Number"],
    ];
    for (const [field, labelName] of required) {
      if (!form[field] || !String(form[field]).trim()) {
        setErrorMsg(`${labelName} is required`);
        return;
      }
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.officialEmail.trim())) {
      setErrorMsg("Official Email is invalid");
      return;
    }
    if (!form.nrcNumber || !NRC_REGEX.test(form.nrcNumber.trim())) {
      setErrorMsg(`NRC Number format is invalid (e.g. ${NRC_PLACEHOLDER})`);
      return;
    }
    if (!files.nrcFrontImage || !files.nrcBackImage || !files.recommendationLetterImage) {
      setErrorMsg("NRC Front, NRC Back, and Recommendation Letter uploads are required");
      return;
    }
    if (!form.agreedToTerms) {
      setErrorMsg("You must agree that the submitted information is accurate");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("organizationName", form.organizationName.trim());
      formData.append("organizationType", form.organizationType);
      formData.append("operatingLevel", form.operatingLevel);
      formData.append("township", form.township.trim());
      formData.append("officialEmail", form.officialEmail.trim());
      if (form.websiteOrSocialUrl.trim()) formData.append("websiteOrSocialUrl", form.websiteOrSocialUrl.trim());
      formData.append("representativeName", form.representativeName.trim());
      formData.append("phoneNumber", form.phoneNumber.trim());
      formData.append("residentialAddress", form.residentialAddress.trim());
      formData.append("nrcNumber", normalizeNrc(form.nrcNumber));
      formData.append("agreedToTerms", "true");
      formData.append("nrcFrontImage", files.nrcFrontImage);
      formData.append("nrcBackImage", files.nrcBackImage);
      formData.append("recommendationLetterImage", files.recommendationLetterImage);

      await api.patch("/users/me/apply-org", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      await refreshUser();
      setSuccessMsg("Application submitted! An admin will review your KYC documents.");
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
        <div className="glass-panel rounded-3xl p-8 text-center space-y-4 shadow-2xl border border-white/20 border-t border-white/25 border-t border-white/25">
          <Building2 className="w-12 h-12 text-muted mx-auto" />
          <h2 className="text-base font-black text-primary">Sign in to apply</h2>
          <p className="text-xs text-muted font-medium">
            You need to be logged in to apply for organization status.
          </p>
          <button
            onClick={() => navigate("/login")}
            className="w-full py-2.5 btn-forest text-white shadow-md"
          >
            Log In
          </button>
        </div>
      </div>
    );
  }

  if (isOrg && status === "approved") {
    return (
      <div className="max-w-xl mx-auto py-12 space-y-4">
        <div className="glass-panel rounded-3xl p-8 text-center space-y-4 shadow-2xl border border-white/20 border-t border-white/25 border-t border-white/25">
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
          <h2 className="text-base font-black text-primary">You're already an approved organization</h2>
          <p className="text-xs text-muted font-medium">
            Your organization status is approved. You can create and manage events from your dashboard.
          </p>
          <button
            onClick={() => navigate("/org")}
            className="w-full py-2.5 btn-forest text-white shadow-md"
          >
            Go to Org Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-8 space-y-5">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-forest to-moss flex items-center justify-center text-white mx-auto shadow-lg shadow-forest/30">
          <Building2 className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-black text-primary tracking-tight">
          {t("pages.applyOrg.title")}
        </h1>
        <p className="text-xs text-muted font-medium">
          {t("pages.applyOrg.subtitle")}
        </p>
      </div>

      {/* Status Banners */}
      {status === "pending" && (
        <div className="p-4 bg-amber-900/20 backdrop-blur-md border border-amber-500/40 rounded-2xl flex items-start gap-3">
          <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-black text-amber-200">Application Under Review</p>
            <p className="text-[11px] text-amber-200 mt-0.5 leading-relaxed font-medium">
              Your organization KYC application is pending admin approval. You'll be notified once reviewed.
            </p>
          </div>
        </div>
      )}

      {status === "rejected" && (
        <div className="p-4 bg-rose-900/20 backdrop-blur-md border border-rose-500/40 rounded-2xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-xs font-black text-rose-200">Application Rejected</p>
            <p className="text-[11px] text-rose-200 mt-0.5 leading-relaxed font-medium">
              {user?.orgInfo?.rejectionReason ? `Reason: ${user.orgInfo.rejectionReason}` : "Your previous application was not approved."}{" "}
              You may re-apply below.
            </p>
          </div>
          <button
            onClick={() => navigate("/")}
            className="text-[11px] font-black text-rose-400 hover:text-rose-300 shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="glass-panel rounded-3xl shadow-2xl p-6 sm:p-7 space-y-5 border border-white/20 border-t border-white/25 border-t border-white/25">
        {errorMsg && (
          <div className="p-3 bg-rose-900/20 border border-rose-500/40 text-rose-200 rounded-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-900/20 border border-emerald-500/40 text-emerald-200 rounded-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* SECTION 1 — Organization Info */}
          <fieldset className="border border-white/20 rounded-2xl p-4 sm:p-5 space-y-4">
            <legend className="flex items-center gap-2 text-xs font-black text-primary uppercase tracking-wider">
              <Building2 className="w-3.5 h-3.5" />
              <span>{t("pages.applyOrg.section1")}</span>
            </legend>

            <div>
              <label className="block text-[11px] font-black text-muted uppercase tracking-wider mb-1.5">
                Organization Name *
              </label>
              <input
                id="input-org-name"
                type="text"
                required
                placeholder="e.g. Bay Area Wetland Alliance"
                value={form.organizationName}
                onChange={handleChange("organizationName")}
                className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black text-muted uppercase tracking-wider mb-1.5">
                Organization Type *
              </label>
              <select
                id="select-org-type"
                value={form.organizationType}
                onChange={handleChange("organizationType")}
                className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-bold cursor-pointer text-primary shadow-2xs"
              >
                {ORG_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {label(t)}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-black text-muted uppercase tracking-wider mb-1.5">
                  Operating Level *
                </label>
                <select
                  id="select-operating-level"
                  value={form.operatingLevel}
                  onChange={handleChange("operatingLevel")}
                  className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-bold cursor-pointer text-primary shadow-2xs"
                >
                  {OPERATING_LEVELS.map((l) => (
                    <option key={l.value} value={l.value}>
                      {label(l)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-black text-muted uppercase tracking-wider mb-1.5">
                  Township *
                </label>
                <input
                  id="input-township"
                  type="text"
                  required
                  placeholder="e.g. Aung Myay Thar Zan"
                  value={form.township}
                  onChange={handleChange("township")}
                  className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-black text-muted uppercase tracking-wider mb-1.5">
                  Official Email *
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted" />
                  <input
                    id="input-official-email"
                    type="email"
                    required
                    placeholder="org@example.com"
                    value={form.officialEmail}
                    onChange={handleChange("officialEmail")}
                    className="w-full pl-9 py-2.5 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-black text-muted uppercase tracking-wider mb-1.5">
                  Website / Facebook (optional)
                </label>
                <div className="relative">
                  <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted" />
                  <input
                    id="input-website"
                    type="url"
                    placeholder="https://your-org.org or facebook.com/..."
                    value={form.websiteOrSocialUrl}
                    onChange={handleChange("websiteOrSocialUrl")}
                    className="w-full pl-9 py-2.5 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs"
                  />
                </div>
              </div>
            </div>
          </fieldset>

          {/* SECTION 2 — Representative KYC */}
          <fieldset className="border border-white/20 rounded-2xl p-4 sm:p-5 space-y-4">
            <legend className="flex items-center gap-2 text-xs font-black text-primary uppercase tracking-wider">
              <User className="w-3.5 h-3.5" />
              <span>{t("pages.applyOrg.section2")}</span>
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-black text-muted uppercase tracking-wider mb-1.5">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted" />
                  <input
                    id="input-rep-name"
                    type="text"
                    required
                    placeholder="Full name"
                    value={form.representativeName}
                    onChange={handleChange("representativeName")}
                    className="w-full pl-9 py-2.5 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-black text-muted uppercase tracking-wider mb-1.5">
                  Phone Number *
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted" />
                  <input
                    id="input-phone"
                    type="tel"
                    required
                    placeholder="09xxxxxxxx"
                    value={form.phoneNumber}
                    onChange={handleChange("phoneNumber")}
                    className="w-full pl-9 py-2.5 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-black text-muted uppercase tracking-wider mb-1.5">
                Residential Address *
              </label>
              <div className="relative">
                <Home className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted" />
                <textarea
                  id="input-address"
                  rows={2}
                  required
                  placeholder="Street, ward, township"
                  value={form.residentialAddress}
                  onChange={handleChange("residentialAddress")}
                  className="w-full pl-9 py-2.5 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden leading-relaxed font-medium text-primary shadow-2xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-black text-muted uppercase tracking-wider mb-1.5">
                NRC Number *
              </label>
              <div className="relative">
                <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted" />
                <input
                  id="input-nrc"
                  type="text"
                  required
                  placeholder={NRC_PLACEHOLDER}
                  value={form.nrcNumber}
                  onChange={handleChange("nrcNumber")}
                  className="w-full pl-9 py-2.5 text-xs glass-input rounded-xl focus:bg-white/10 focus:outline-hidden font-medium text-primary shadow-2xs"
                />
              </div>
              <p className="text-[10px] text-muted font-medium mt-1">{t("pages.applyOrg.nrcHint")}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-2">
                <label className="block text-[11px] font-black text-muted uppercase tracking-wider mb-1">
                  NRC Front Photo *
                </label>
                <div className="relative group">
                  {previews.nrcFrontImage ? (
                    <>
                      <img
                        src={previews.nrcFrontImage}
                        alt="NRC Front preview"
                        className="w-full h-32 object-cover rounded-xl border border-white/20 border-t border-white/25 shadow-sm"
                      />
                      <button
                        type="button"
                        onClick={() => removeFile("nrcFrontImage")}
                        className="absolute -top-2 -right-2 p-1 bg-rose-900/80 text-rose-200 rounded-full hover:bg-rose-600 text-xs"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => document.getElementById("input-nrc-front").click()}
                      className="w-full h-32 border-2 border-dashed border-white/30 rounded-xl flex flex-col items-center justify-center gap-1.5 hover:border-emerald-400 hover:bg-emerald-500/10 transition-colors text-xs font-bold text-muted hover:text-primary"
                    >
                      <Image className="w-5 h-5 text-muted group-hover:text-emerald-400" />
                      <span>Upload NRC Front</span>
                    </button>
                  )}
                  <input
                    id="input-nrc-front"
                    type="file"
                    accept={ACCEPT_TYPES}
                    onChange={handleFileChange("nrcFrontImage")}
                    className="hidden"
                    disabled={uploading.nrcFrontImage}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="block text-[11px] font-black text-muted uppercase tracking-wider mb-1">
                  NRC Back Photo *
                </label>
                <div className="relative group">
                  {previews.nrcBackImage ? (
                    <>
                      <img
                        src={previews.nrcBackImage}
                        alt="NRC Back preview"
                        className="w-full h-32 object-cover rounded-xl border border-white/20 border-t border-white/25 shadow-sm"
                      />
                      <button
                        type="button"
                        onClick={() => removeFile("nrcBackImage")}
                        className="absolute -top-2 -right-2 p-1 bg-rose-900/80 text-rose-200 rounded-full hover:bg-rose-600 text-xs"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => document.getElementById("input-nrc-back").click()}
                      className="w-full h-32 border-2 border-dashed border-white/30 rounded-xl flex flex-col items-center justify-center gap-1.5 hover:border-emerald-400 hover:bg-emerald-500/10 transition-colors text-xs font-bold text-muted hover:text-primary"
                    >
                      <Image className="w-5 h-5 text-muted group-hover:text-emerald-400" />
                      <span>Upload NRC Back</span>
                    </button>
                  )}
                  <input
                    id="input-nrc-back"
                    type="file"
                    accept={ACCEPT_TYPES}
                    onChange={handleFileChange("nrcBackImage")}
                    className="hidden"
                    disabled={uploading.nrcBackImage}
                  />
                </div>
              </div>
            </div>
          </fieldset>

          {/* SECTION 3 — Official Endorsement */}
          <fieldset className="border border-white/20 rounded-2xl p-4 sm:p-5 space-y-4">
            <legend className="flex items-center gap-2 text-xs font-black text-primary uppercase tracking-wider">
              <FileText className="w-3.5 h-3.5" />
              <span>{t("pages.applyOrg.section3")}</span>
            </legend>

            <div className="space-y-2">
              <label className="block text-[11px] font-black text-muted uppercase tracking-wider mb-1">
                Recommendation Letter *
              </label>
              <div className="relative group">
                {previews.recommendationLetterImage ? (
                  <>
                    {isPdf(previews.recommendationLetterImage) ? (
                      <div className="w-full h-32 bg-white/5 rounded-xl border border-white/20 border-t border-white/25 flex items-center justify-center">
                        <File className="w-8 h-8 text-emerald-400" />
                        <span className="text-[10px] font-bold text-muted mt-1">PDF</span>
                      </div>
                    ) : (
                      <img
                        src={previews.recommendationLetterImage}
                        alt="Recommendation letter preview"
                        className="w-full h-32 object-cover rounded-xl border border-white/20 border-t border-white/25 shadow-sm"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => removeFile("recommendationLetterImage")}
                      className="absolute -top-2 -right-2 p-1 bg-rose-900/80 text-rose-200 rounded-full hover:bg-rose-600 text-xs"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => document.getElementById("input-recommendation-letter").click()}
                    className="w-full h-32 border-2 border-dashed border-white/30 rounded-xl flex flex-col items-center justify-center gap-1.5 hover:border-emerald-400 hover:bg-emerald-500/10 transition-colors text-xs font-bold text-muted hover:text-primary"
                  >
                    <Image className="w-5 h-5 text-muted group-hover:text-emerald-400" />
                    <span>Upload Recommendation Letter</span>
                  </button>
                )}
                <input
                  id="input-recommendation-letter"
                  type="file"
                  accept={ACCEPT_TYPES}
                  onChange={handleFileChange("recommendationLetterImage")}
                  className="hidden"
                  disabled={uploading.recommendationLetterImage}
                />
              </div>
              <p className="text-[10px] text-muted font-medium mt-1">
                Signed endorsement letter from local authority / ward admin / senior official. Photo or PDF accepted.
              </p>
            </div>

            <div className="flex items-start gap-2 pt-1">
              <input
                id="input-agreed-terms"
                type="checkbox"
                checked={form.agreedToTerms}
                onChange={(e) => setForm((prev) => ({ ...prev, agreedToTerms: e.target.checked }))}
                className="w-4 h-4 text-emerald-600 bg-white/10 border-white/30 rounded focus:ring-emerald-500"
              />
              <label className="text-xs text-muted font-medium leading-relaxed">
                I confirm that all submitted information is accurate and authorize review of my KYC documents.
              </label>
            </div>
          </fieldset>

          {/* Info Note */}
          <div className="p-3.5 bg-emerald-900/20 border border-emerald-500/40 rounded-xl text-[11px] text-muted leading-relaxed font-medium">
            <strong className="text-emerald-200">What happens next?</strong> KYC documents (NRC, address, endorsement letter) are visible only to platform admins and you. Once approved, you'll unlock event creation and management.
          </div>

          <button
            id="btn-apply-org-submit"
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl text-xs font-black btn-forest shadow-lg shadow-emerald-600/25 active:scale-98 transition-all disabled:opacity-50 flex items-center justify-center gap-2 border border-forest/40"
          >
            {loading ? (
              <>
                <Clock className="w-4 h-4 animate-spin" />
                <span>Submitting KYC Application...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Submit Organization KYC Application</span>
              </>
            )}
          </button>

          <div className="pt-1 text-center">
            <button
              onClick={() => navigate("/")}
              className="text-xs font-bold text-muted hover:text-primary transition-colors"
            >
              Cancel and go back
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
