import { useNavigate } from "react-router-dom";
import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import api, { uploadFiles } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import LeafletMap from "../components/LeafletMap";
import LocationSearch from "../components/LocationSearch";
import {
  Calendar,
  MapPin,
  Users,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  TreePine,
  Clock,
  Upload,
  ArrowLeft,
  X,
} from "lucide-react";

export default function CreateEvent() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const onNavigate = navigate;
  const { user, isAuthenticated, isOrg, isOrgApproved } = useAuth();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [quota, setQuota] = useState(25);
  const [address, setAddress] = useState("");
  const [pickedLocation, setPickedLocation] = useState(null); // { lat, lng }
  const [searchFlyTo, setSearchFlyTo] = useState(null); // { lat, lng }

  // Clear searchFlyTo after animation completes so center takes over
  useEffect(() => {
    if (!searchFlyTo) return;
    const timer = setTimeout(() => setSearchFlyTo(null), 1400);
    return () => clearTimeout(timer);
  }, [searchFlyTo]);

  // Image preview cleanup
  const [previewUrl, setPreviewUrl] = useState(null);
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const [coverImage, setCoverImage] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Default suggested cover images
  const PRESET_COVERS = [
    {
      label: "Tree Planting",
      url: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&auto=format&fit=crop&q=80",
    },
    {
      label: "Beach Cleanup",
      url: "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=800&auto=format&fit=crop&q=80",
    },
    {
      label: "Urban Garden",
      url: "https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=800&auto=format&fit=crop&q=80",
    },
    {
      label: "Wildflower Meadow",
      url: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&auto=format&fit=crop&q=80",
    },
  ];

  // Blocked for non-approved organizations or non-logged-in users
  if (!isAuthenticated || !isOrg) {
    return (
      <div className="max-w-xl mx-auto py-12 text-center glass-panel rounded-3xl p-8 space-y-4 shadow-2xl">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-800 flex items-center justify-center mx-auto shadow-sm">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-base font-black text-slate-900">{t("common.orgAccountRequired")}</h2>
        <p className="text-xs text-slate-600 leading-relaxed font-medium">
          {t("common.orgAccountDesc")}
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={() => onNavigate("/login")}
            className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl text-xs font-black shadow-md shadow-emerald-600/20"
          >
            {t("common.loginAsOrg")}
          </button>
          <button
            onClick={() => onNavigate("/register")}
            className="px-4 py-2 glass-pill text-slate-800 rounded-xl text-xs font-black hover:bg-white/90"
          >
            {t("common.registerOrg")}
          </button>
        </div>
      </div>
    );
  }

  // If Organization is Pending or Rejected
  if (!isOrgApproved) {
    const status = user?.orgInfo?.approvalStatus || "pending";
    return (
      <div className="max-w-xl mx-auto py-10">
        <div
          id="banner-org-pending-approval"
          className="glass-panel border border-amber-500/30 rounded-3xl p-6 sm:p-8 space-y-4 shadow-2xl text-center"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-900 flex items-center justify-center mx-auto shadow-inner">
            <Clock className="w-6 h-6" />
          </div>

          <div>
            <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-950 border border-amber-500/30 inline-block mb-2">
              Status: {status.toUpperCase()}
            </span>
            <h2 className="text-lg font-black text-amber-950">
              {t("common.approvalPending")}
            </h2>
          </div>

          <p className="text-xs text-slate-700 font-medium leading-relaxed max-w-md mx-auto">
            {t("common.approvalPendingDesc")} <strong>"{user?.orgInfo?.orgName}"</strong> {t("createEvent.approvalPendingDesc")}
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
              className="w-full sm:w-auto px-5 py-2.5 glass-pill text-slate-800 rounded-xl text-xs font-black transition-all hover:bg-white/90"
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
      setErrorMsg(t("createEvent.fillRequired"));
      return;
    }

    if (new Date(targetDate) < new Date()) {
      setErrorMsg(t("createEvent.futureDate"));
      return;
    }

    if (!pickedLocation) {
      setErrorMsg(t("createEvent.clickMapPin"));
      return;
    }

    setLoading(true);

    try {
      let finalCover = coverImage || PRESET_COVERS[0].url;
      if (selectedFile) {
        const uploaded = await uploadFiles([selectedFile]);
        if (uploaded.length > 0) {
          finalCover = uploaded[0];
        }
      }

      const res = await api.post("/events", {
        title: title.trim(),
        description: description.trim(),
        address: address.trim() || t("createEvent.pinnedLocation"),
        lat: pickedLocation.lat,
        lng: pickedLocation.lng,
        targetDate: new Date(targetDate).toISOString(),
        quota: Number(quota),
        coverImage: finalCover,
      });

      setSuccessMsg(t("createEvent.publishedSuccess"));
      setTimeout(() => {
        onNavigate(`/events/${res.data.event.id}`);
      }, 1200);
    } catch (err) {
      console.error("Failed to create event:", err);
      setErrorMsg(err.response?.data?.error?.message || t("createEvent.publishFailed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => onNavigate("/org")}
          className="inline-flex items-center gap-2 px-3 py-1.5 glass-pill rounded-xl text-xs font-black text-slate-700 hover:text-emerald-800 transition-all hover:bg-white/90 shadow-2xs"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t("common.backToDashboard")}</span>
        </button>

        <div className="text-right">
          <span className="text-[10px] font-black text-emerald-800 uppercase tracking-widest block">
            {t("common.approvedOrganization")}
          </span>
          <span className="text-xs font-black text-slate-900">{user?.orgInfo?.orgName}</span>
        </div>
      </div>

      <div className="glass-panel p-6 sm:p-7 rounded-3xl shadow-2xl space-y-5">
        <div>
          <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <TreePine className="w-5 h-5 text-emerald-600" />
            <span>{t("pages.createEvent.title")}</span>
          </h1>
          <p className="text-slate-500 text-xs mt-0.5 font-medium">
            {t("pages.createEvent.subtitle")}
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 bg-rose-500/15 backdrop-blur-md border border-rose-500/30 text-rose-950 rounded-2xl text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-150 shadow-xs">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 bg-emerald-500/15 backdrop-blur-md border border-emerald-500/30 text-emerald-950 rounded-2xl text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-150 shadow-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4.5">
          {/* Title */}
          <div>
            <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
              {t("createEvent.eventTitle")}
            </label>
            <input
              id="input-create-title"
              type="text"
              required
              placeholder={t("createEvent.eventTitlePlaceholder")}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-emerald-200 bg-white shadow-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-bold text-slate-900"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
              {t("createEvent.description")}
            </label>
            <textarea
              id="input-create-description"
              rows={4}
              required
              placeholder={t("createEvent.descriptionPlaceholder")}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3.5 text-xs border border-emerald-200 bg-white shadow-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 leading-relaxed font-medium text-slate-900"
            />
          </div>

          {/* Date & Quota */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Date Time Local */}
            <div>
              <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
                {t("createEvent.dateTime")}
              </label>
              <input
                id="input-create-date"
                type="datetime-local"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
                className="w-full px-3 py-2 text-xs border border-emerald-200 bg-white shadow-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-bold text-slate-900"
              />
            </div>

            {/* Quota */}
            <div>
              <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
                {t("createEvent.volunteerQuota")}
              </label>
              <input
                id="input-create-quota"
                type="number"
                min="1"
                max="500"
                required
                value={quota}
                onChange={(e) => setQuota(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-emerald-200 bg-white shadow-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-bold text-slate-900"
              />
            </div>
          </div>

          {/* Street Address / Meeting Landmark */}
          <div>
            <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
              {t("createEvent.streetAddress")}
            </label>
            <input
              id="input-create-address"
              type="text"
              placeholder={t("createEvent.streetAddressPlaceholder")}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2 text-xs sm:text-sm border border-emerald-200 bg-white shadow-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-medium text-slate-900"
            />
          </div>

          {/* Location Search */}
          <div className="space-y-2">
            <label className="block text-[11px] font-black text-slate-900 uppercase tracking-wider">
              {t("createEvent.searchLocation")}
            </label>
            <LocationSearch
              onSelect={({ lat, lng, displayName }) => {
                setAddress(displayName);
                setPickedLocation({ lat, lng });
                setSearchFlyTo({ lat, lng });
              }}
              placeholder={t("createEvent.searchLocationPlaceholder")}
            />
          </div>

          {/* Map Pinning (Leaflet onPick) */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <label className="block text-[11px] font-black text-slate-900 uppercase tracking-wider">
                {t("createEvent.pinLocation")}
              </label>
              {pickedLocation ? (
                <span className="text-[11px] font-black text-emerald-950 bg-emerald-500/15 backdrop-blur-xs px-2.5 py-0.5 rounded-lg border border-emerald-500/30">
                  ✓ {t("createEvent.pinned")}: {pickedLocation.lat.toFixed(4)}, {pickedLocation.lng.toFixed(4)}
                </span>
              ) : (
                <span className="text-[11px] font-bold text-amber-950 bg-amber-500/15 px-2.5 py-0.5 rounded-lg border border-amber-500/30 animate-pulse">
                  {t("createEvent.clickToPin")}
                </span>
              )}
            </div>

            <div className="rounded-2xl overflow-hidden border border-white/80 shadow-md">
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
            <p className="text-[10px] text-slate-500 font-medium">
              {t("createEvent.tipSearch")}
            </p>
          </div>

          {/* Cover Photo */}
          <div className="space-y-2.5 pt-1">
            <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider">
              {t("createEvent.coverPhoto")}
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {PRESET_COVERS.map((preset, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => {
                    setCoverImage(preset.url);
                    setSelectedFile(null);
                    setPreviewUrl(null);
                  }}
                  className={`relative rounded-xl overflow-hidden border-2 text-left h-20 transition-all ${
                    coverImage === preset.url && !selectedFile
                      ? "border-emerald-600 ring-2 ring-emerald-500/40 scale-98 shadow-md"
                      : "border-white/60 hover:border-white shadow-2xs"
                  }`}
                >
                  <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-slate-950/40 p-2 flex items-end">
                    <span className="text-[10px] font-black text-white leading-tight drop-shadow-xs">
                      {preset.label}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            <div className="pt-1">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files && e.target.files[0];
                  if (file) {
                    if (previewUrl) URL.revokeObjectURL(previewUrl);
                    setSelectedFile(file);
                    setPreviewUrl(URL.createObjectURL(file));
                    setCoverImage("");
                  }
                }}
                className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-emerald-500/15 file:text-emerald-950 hover:file:bg-emerald-500/25 cursor-pointer border border-emerald-200 bg-white shadow-sm rounded-xl p-1"
              />
            </div>

            {previewUrl && (
              <div className="mt-3 relative rounded-xl overflow-hidden border-2 border-emerald-500/40 h-40">
                <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(previewUrl);
                    setPreviewUrl(null);
                    setSelectedFile(null);
                  }}
                  className="absolute top-2 right-2 p-1.5 bg-white/90 hover:bg-white rounded-full shadow-sm transition-colors"
                >
                  <X className="w-4 h-4 text-slate-600" />
                </button>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="pt-4 border-t border-white/60 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => onNavigate("/org")}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
            >
              {t("createEvent.cancel")}
            </button>
            <button
              id="btn-publish-event"
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-md shadow-emerald-600/25 active:scale-98 transition-all disabled:opacity-50 flex items-center gap-2 border border-emerald-400/30"
            >
              {loading ? t("createEvent.publishing") : t("createEvent.publish")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
