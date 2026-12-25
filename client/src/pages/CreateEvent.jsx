import { useNavigate } from "react-router-dom";
import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import api, { uploadFiles } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import LeafletMap from "../components/LeafletMap";
import LocationSearch from "../components/LocationSearch";
import {
  AlertCircle,
  Clock,
  Upload,
  ArrowLeft,
  X,
  Leaf,
} from "lucide-react";

export default function CreateEvent() {
  const { t } = useTranslation();
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const onNavigate = navigate;
  const { user, isAuthenticated, isOrg, isOrgApproved } = useAuth();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [quota, setQuota] = useState(25);
  const [address, setAddress] = useState("");
  const [pickedLocation, setPickedLocation] = useState(null);
  const [searchFlyTo, setSearchFlyTo] = useState(null);

  useEffect(() => {
    if (!searchFlyTo) return;
    const timer = setTimeout(() => setSearchFlyTo(null), 1400);
    return () => clearTimeout(timer);
  }, [searchFlyTo]);

  const [previewUrls, setPreviewUrls] = useState([]);
  useEffect(() => {
    return () => {
      previewUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [previewUrls]);

  const [selectedFiles, setSelectedFiles] = useState([]);
  const MAX_IMAGES = 4;
  const fileInputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  if (!isAuthenticated || !isOrg) {
    return (
      <div className="max-w-xl mx-auto py-12 text-center glass-panel rounded-3xl p-8 space-y-4 shadow-2xl border border-white/20 border-t border-white/25 border-t border-white/25">
        <div className="w-12 h-12 rounded-2xl bg-amber-900/20 border border-amber-500/40 text-amber-200 flex items-center justify-center mx-auto shadow-sm">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-base font-black text-primary">{t("common.orgAccountRequired")}</h2>
        <p className="text-xs text-muted leading-relaxed font-medium">
          {t("common.orgAccountDesc")}
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={() => onNavigate("/login")}
            className="px-4 py-2 btn-forest shadow-md shadow-emerald-600/20"
          >
            {t("common.loginAsOrg")}
          </button>
          <button
            onClick={() => onNavigate("/register")}
            className="px-4 py-2 btn-pill text-primary rounded-xl text-xs font-black hover:bg-white/20"
          >
            {t("common.registerOrg")}
          </button>
        </div>
      </div>
    );
  }

  if (!isOrgApproved) {
    const status = user?.orgInfo?.status || "pending";
    return (
      <div className="max-w-xl mx-auto py-10">
        <div
          id="banner-org-pending-approval"
          className="glass-panel border border-amber-500/40 rounded-3xl p-6 sm:p-8 space-y-4 shadow-2xl text-center"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-900/20 border border-amber-500/40 text-amber-200 flex items-center justify-center mx-auto shadow-inner">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-900/20 text-amber-200 border border-amber-500/40 inline-block mb-2">
              Status: {status.toUpperCase()}
            </span>
            <h2 className="text-lg font-black text-amber-200">
              {t("common.approvalPending")}
            </h2>
          </div>
          <p className="text-xs text-muted font-medium leading-relaxed max-w-md mx-auto">
            {t("common.approvalPendingDesc")} <strong className="text-primary">"{user?.orgInfo?.orgName}"</strong> {t("pages.createEvent.approvalPendingDesc")}
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => onNavigate("/org")}
              className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-amber-700 to-amber-800 text-white rounded-xl text-xs font-black transition-all shadow-md"
            >
              {t("common.goToDashboard")}
            </button>
            <button
              onClick={() => onNavigate("/")}
              className="w-full sm:w-auto px-5 py-2.5 btn-pill text-primary rounded-xl text-xs font-black hover:bg-white/20"
            >
              {t("common.backToHomeMap")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!title.trim() || !description.trim() || !targetDate) {
      setErrorMsg(t("pages.createEvent.fillRequired"));
      return;
    }

    if (new Date(targetDate) < new Date()) {
      setErrorMsg(t("pages.createEvent.futureDate"));
      return;
    }

    if (!pickedLocation) {
      setErrorMsg(t("pages.createEvent.clickMapPin"));
      return;
    }

    setLoading(true);

    try {
      const uploaded = selectedFiles.length > 0 ? await uploadFiles(selectedFiles) : [];
      const finalCover = uploaded[0] || "";

      const res = await api.post("/events", {
        title: title.trim(),
        description: description.trim(),
        address: address.trim() || t("pages.createEvent.pinnedLocation"),
        lat: pickedLocation.lat,
        lng: pickedLocation.lng,
        targetDate: new Date(targetDate).toISOString(),
        quota: Number(quota),
        coverImage: finalCover,
        gallery: uploaded,
      });

      setSuccessMsg(t("pages.createEvent.publishedSuccess"));
      setTimeout(() => {
        onNavigate(`/events/${res.data.event.id}`);
      }, 1200);
    } catch (err) {
      console.error("Failed to create event:", err);
      setErrorMsg(err.response?.data?.error?.message || t("pages.createEvent.publishFailed"));
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (selectedFiles.length + files.length > MAX_IMAGES) {
      setErrorMsg(t("pages.createEvent.maxFiles"));
      e.target.value = "";
      return;
    }
    const nextFiles = [...selectedFiles, ...files];
    const nextUrls = [...previewUrls, ...files.map((f) => URL.createObjectURL(f))];
    setSelectedFiles(nextFiles);
    setPreviewUrls(nextUrls);
    e.target.value = "";
  };

  const removeFile = (idx) => {
    const nextFiles = selectedFiles.filter((_, i) => i !== idx);
    const nextUrls = previewUrls.filter((_, i) => i !== idx);
    URL.revokeObjectURL(previewUrls[idx]);
    setSelectedFiles(nextFiles);
    setPreviewUrls(nextUrls);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <button
          onClick={() => onNavigate("/org")}
          className="inline-flex items-center gap-2 px-3 py-1.5 btn-pill rounded-xl text-xs font-black text-muted hover:text-primary transition-all hover:bg-white/20 shadow-2xs"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t("common.backToDashboard")}</span>
        </button>
        <div className="text-right">
          <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest block">
            {t("common.approvedOrganization")}
          </span>
          <span className="text-xs font-black text-primary">{user?.orgInfo?.orgName}</span>
        </div>
      </div>

      <div className="glass-panel p-6 sm:p-7 rounded-3xl shadow-2xl space-y-5 border border-white/20 border-t border-white/25 border-t border-white/25">
        <div>
          <h1 className="text-lg sm:text-xl font-black text-primary tracking-tight flex items-center gap-2">
            <Leaf className="w-5 h-5 text-emerald-400" />
            <span>{t("pages.createEvent.title")}</span>
          </h1>
          <p className="text-muted text-xs mt-0.5 font-medium">
            {t("pages.createEvent.subtitle")}
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 bg-rose-900/20 backdrop-blur-md border border-rose-500/40 text-rose-200 rounded-2xl text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-150 shadow-xs">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 bg-emerald-900/20 backdrop-blur-md border border-emerald-500/40 text-emerald-200 rounded-2xl text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-150 shadow-xs">
            <Leaf className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4.5">
          <div>
            <label className="block text-[11px] font-black text-muted uppercase tracking-wider mb-1.5">
              {t("pages.createEvent.eventTitle")}
            </label>
            <input
              id="input-create-title"
              type="text"
              required
              placeholder={t("pages.createEvent.eventTitlePlaceholder")}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-emerald-500/40 bg-white/10 shadow-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-bold text-primary"
            />
          </div>

          <div>
            <label className="block text-[11px] font-black text-muted uppercase tracking-wider mb-1.5">
              {t("pages.createEvent.description")}
            </label>
            <textarea
              id="input-create-description"
              rows={4}
              required
              placeholder={t("pages.createEvent.descriptionPlaceholder")}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3.5 text-xs border border-emerald-500/40 bg-white/10 shadow-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 leading-relaxed font-medium text-primary"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-black text-muted uppercase tracking-wider mb-1.5">
                {t("pages.createEvent.dateTime")}
              </label>
              <input
                id="input-create-date"
                type="datetime-local"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
                className="w-full px-3 py-2 text-xs border border-emerald-500/40 bg-white/10 shadow-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-bold text-primary"
              />
            </div>
            <div>
              <label className="block text-[11px] font-black text-muted uppercase tracking-wider mb-1.5">
                {t("pages.createEvent.volunteerQuota")}
              </label>
              <input
                id="input-create-quota"
                type="number"
                min="1"
                max="500"
                required
                value={quota}
                onChange={(e) => setQuota(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-emerald-500/40 bg-white/10 shadow-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-bold text-primary"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-black text-muted uppercase tracking-wider mb-1.5">
              {t("pages.createEvent.streetAddress")}
            </label>
            <input
              id="input-create-address"
              type="text"
              placeholder={t("pages.createEvent.streetAddressPlaceholder")}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2 text-xs sm:text-sm border border-emerald-500/40 bg-white/10 shadow-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-medium text-primary"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-[11px] font-black text-muted uppercase tracking-wider">
              {t("pages.createEvent.searchLocation")}
            </label>
            <LocationSearch
              onSelect={({ lat, lng, displayName }) => {
                setAddress(displayName);
                setPickedLocation({ lat, lng });
                setSearchFlyTo({ lat, lng });
              }}
              placeholder={t("pages.createEvent.searchLocationPlaceholder")}
            />
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <label className="block text-[11px] font-black text-muted uppercase tracking-wider">
                {t("pages.createEvent.pinLocation")}
              </label>
              {pickedLocation ? (
                <span className="text-[11px] font-black text-emerald-200 bg-emerald-900/20 backdrop-blur-xs px-2.5 py-0.5 rounded-lg border border-emerald-500/40">
                  ✓ {t("pages.createEvent.pinned")}: {pickedLocation.lat.toFixed(4)}, {pickedLocation.lng.toFixed(4)}
                </span>
              ) : (
                <span className="text-[11px] font-bold text-amber-200 bg-amber-900/20 px-2.5 py-0.5 rounded-lg border border-amber-500/40 animate-pulse">
                  {t("pages.createEvent.clickToPin")}
                </span>
              )}
            </div>
            <div className="rounded-2xl overflow-hidden border border-white/20 border-t border-white/25 shadow-md">
              <LeafletMap
                interactivePick={true}
                pickedLocation={pickedLocation}
                onPick={(pos) => setPickedLocation(pos)}
                height="260px"
                center={searchFlyTo ? undefined : pickedLocation ? [pickedLocation.lat, pickedLocation.lng] : [21.35906, 96.16200]}
                zoom={12}
                flyToCenter={searchFlyTo}
              />
            </div>
            <p className="text-[10px] text-muted font-medium">
              {t("pages.createEvent.tipSearch")}
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <label className="block text-[11px] font-black text-muted uppercase tracking-wider">
                {t("pages.createEvent.coverPhoto")}
              </label>
              <span className="text-[10px] font-black text-muted">
                {t("pages.createEvent.maxFiles")}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {selectedFiles.map((file, idx) => {
                const url = previewUrls[idx];
                return (
                  <div
                    key={idx}
                    className="relative w-20 h-20 rounded-xl overflow-hidden border border-white/10 shadow-xs"
                  >
                    <img src={url} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      className="absolute top-1 right-1 p-1 bg-white/90 rounded-full shadow-sm hover:bg-white transition-colors"
                      aria-label={t("pages.createEvent.removeImage")}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
              {selectedFiles.length < MAX_IMAGES && (
                <label
                  className="w-20 h-20 rounded-xl border border-dashed border-white/30 bg-white/5 flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-emerald-500/60 hover:bg-emerald-50/50 transition-all"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-4 h-4 text-muted" />
                  <span className="text-[10px] font-black text-muted">Add</span>
                </label>
              )}
              {selectedFiles.length >= MAX_IMAGES && (
                <span className="text-[10px] font-black text-emerald-500 bg-emerald-50/50 px-2 py-1 rounded-md border border-emerald-200">
                  {t("pages.createEvent.maxFiles")}
                </span>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />

            <p className="text-[10px] text-muted font-medium">
              {selectedFiles.length} / {MAX_IMAGES} {t("pages.createEvent.remainingFiles", { count: MAX_IMAGES - selectedFiles.length })}
            </p>

            <div className="pt-2 border-t border-white/10 space-y-1">
              <span className="text-[10px] font-black text-muted uppercase tracking-wider">
                {t("pages.createEvent.photoTips")}
              </span>
              <p className={`text-[11px] ${isDark ? "text-muted" : "text-muted/90"}`}>
                {t("pages.createEvent.tipAngle")}
              </p>
              <p className={`text-[11px] ${isDark ? "text-muted" : "text-muted/90"}`}>
                {t("pages.createEvent.tipLighting")}
              </p>
              <p className={`text-[11px] ${isDark ? "text-muted" : "text-muted/90"}`}>
                {t("pages.createEvent.tipCapture")}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-white/20 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => onNavigate("/org")}
              className="px-4 py-2 rounded-xl text-xs font-bold text-muted hover:text-primary transition-colors"
            >
              {t("pages.createEvent.cancel")}
            </button>
            <button
              id="btn-publish-event"
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-xl text-xs font-black btn-forest shadow-md shadow-emerald-600/25 active:scale-98 transition-all disabled:opacity-50 flex items-center gap-2 border border-forest/40"
            >
              {loading ? t("pages.createEvent.publishing") : t("pages.createEvent.publish")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
