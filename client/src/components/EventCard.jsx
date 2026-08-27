import React from "react";
import { useTranslation } from "react-i18next";
import {
  Calendar,
  MapPin,
  Navigation,
  ArrowRight,
  Share2,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

// Time ago helper
function timeAgo(date) {
  const seconds = Math.floor((Date.now() - new Date(date)) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function EventCard({ event, onNavigate }) {
  const { t } = useTranslation();
  const evt = event;

  const filledQuota = evt.participantCount ?? 0;
  const quotaMax = evt.quota || 20;
  const placesAvailable = quotaMax - filledQuota;

  // Get primary tag for category badge
  const primaryTag = evt.tags && evt.tags.length > 0 ? evt.tags[0] : null;

  // Share handler with Web Share API + clipboard fallback
  const handleShare = async (e) => {
    e.stopPropagation();
    const shareData = {
      title: evt.title,
      text: `${evt.title} - ${evt.orgName || 'Eco Link'}`,
      url: window.location.origin + `/events/${evt.id}`,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        if (err.name !== 'AbortError') {
          await navigator.clipboard.writeText(shareData.url);
        }
      }
    } else {
      await navigator.clipboard.writeText(shareData.url);
    }
  };

  return (
    <div
      id={`event-card-${evt.id}`}
      className="glass-panel rounded-2xl overflow-hidden flex flex-col hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200"
    >
      {/* Full-Bleed Hero Image */}
      <div className="relative h-64 bg-slate-100 overflow-hidden">
        <img
          src={
            evt.coverImage ||
            "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&auto=format&fit=crop&q=80"
          }
          alt={evt.title}
          className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
        />

        {/* Status Badge */}
        <div className="absolute top-3 left-3">
          <span
            className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider backdrop-blur-md shadow-xs border ${
              evt.status === "upcoming"
                ? "bg-emerald-600/85 text-white border-emerald-400/40"
                : evt.status === "ongoing"
                ? "bg-amber-600/85 text-white border-amber-400/40"
                : "bg-slate-800/85 text-white border-slate-600/40"
            }`}
          >
            {evt.status}
          </span>
        </div>

        {/* Distance Badge if Geolocation active */}
        {evt.distance !== undefined && (
          <div className="absolute top-3 right-3 glass-panel-elevated px-2 py-0.5 rounded-lg text-[9px] font-black text-emerald-800 shadow-xs flex items-center gap-1">
            <Navigation className="w-2.5 h-2.5" />
            <span>{evt.distance} km away</span>
          </div>
        )}
      </div>

      {/* Social Meta Row */}
      <div className="flex items-center gap-3 px-4 pt-3">
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white text-xs font-bold shadow-sm">
          {(evt.orgName || 'G')[0].toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-slate-900 truncate">{evt.orgName || 'Eco Link'}</p>
          <p className="text-[11px] text-slate-400">{timeAgo(evt.createdAt || evt.targetDate)}</p>
        </div>
        {primaryTag && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            {primaryTag}
          </span>
        )}
      </div>

      {/* Content Section */}
      <div className="px-4 pt-2 pb-1 flex-1">
        {/* Title */}
        <h3 className="text-base font-extrabold text-slate-900 line-clamp-2 hover:text-emerald-700 transition-colors leading-tight">
          {evt.title}
        </h3>

        {/* Description */}
        <p className="text-xs text-slate-600 line-clamp-2 mt-2 leading-relaxed">
          {evt.description}
        </p>

        {/* Date & Location */}
        <div className="mt-3 space-y-1.5 text-xs text-slate-500 font-medium">
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">
              {new Date(evt.targetDate).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0" />
            <span className="truncate">
              {evt.address || t("pages.events.pinnedOnMap")}
            </span>
          </div>
        </div>

        {/* Tags */}
        {evt.tags && evt.tags.length > 1 && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {evt.tags.slice(1, 4).map((tag, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 rounded-md text-[9px] font-bold bg-white/60 text-slate-700 border border-white/80 shadow-2xs backdrop-blur-xs"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Places Available */}
        <div className="mt-3 pt-2 border-t border-slate-100">
          <p className="text-xs text-slate-600 font-medium">
            <span className={`font-bold ${placesAvailable > 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
              {placesAvailable}
            </span>
            {' '}places available / {filledQuota} of {quotaMax} confirmed
          </p>
        </div>
      </div>

      {/* Footer: Approval Badge + Share + View Details */}
      <div className="flex items-center justify-between px-4 pb-4 pt-2">
        {/* Approval Badge */}
        {evt.approved ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
            <CheckCircle className="w-3 h-3" /> Approved
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">
            <AlertCircle className="w-3 h-3" /> Pending
          </span>
        )}

        <div className="flex items-center gap-2">
          {/* Share Button */}
          <button
            onClick={handleShare}
            className="p-2 rounded-full hover:bg-slate-100 transition-colors"
            title="Share event"
          >
            <Share2 className="w-4 h-4 text-slate-500" />
          </button>

          {/* View Details Button */}
          <button
            id={`btn-view-event-${evt.id}`}
            onClick={() => onNavigate(`/events/${evt.id}`)}
            className="px-4 py-2 rounded-xl text-xs font-bold border border-emerald-500 text-emerald-600 hover:bg-emerald-50 transition-colors flex items-center gap-1"
          >
            <span>{t("pages.events.viewDetails")}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
