
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "../context/ThemeContext";
import { motion } from "framer-motion";
import {
  Calendar,
  MapPin,
  Navigation,
  ArrowRight,
  Share2,
  CheckCircle,
  AlertCircle,
  Image as ImageIcon,
  Users,
  Sparkles,
  Check,
} from "lucide-react";

function timeAgo(date) {
  if (!date) return "Recently";

  const timestamp = new Date(date).getTime();

  if (Number.isNaN(timestamp)) return "Recently";

  const seconds = Math.max(
    0,
    Math.floor((Date.now() - timestamp) / 1000)
  );

  if (seconds < 60) return "just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function EventCard({ event }) {
  const { t } = useTranslation();
  const { isDark } = useTheme();

  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);

  const evt = event || {};
  const eventId = evt.id ?? evt._id;

  const filledQuota = Math.max(
    0,
    Number(evt.participantCount) || 0
  );

  const quotaMax = Math.max(1, Number(evt.quota) || 20);

  const placesAvailable = Math.max(
    0,
    quotaMax - filledQuota
  );

  const progress = Math.min(
    100,
    (filledQuota / quotaMax) * 100
  );

  const image = evt.coverImage || evt.gallery?.[0];
  const primaryTag = evt.tags?.[0];

  const isUpcoming = evt.status === "upcoming";
  const isOngoing = evt.status === "ongoing";

  const formattedDate = evt.targetDate
    ? new Date(evt.targetDate).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Date TBA";

  const cardTheme = isDark
    ? "bg-[#101c19]/95 border-white/[0.09] shadow-black/20"
    : "bg-white/90 border-emerald-100 shadow-emerald-950/[0.06]";

  const mutedText = isDark
    ? "text-gray-400"
    : "text-gray-500";

  const statusStyle = isUpcoming
    ? isDark
      ? "bg-emerald-400/15 text-emerald-300 border-emerald-400/25"
      : "bg-emerald-50 text-emerald-700 border-emerald-200"
    : isOngoing
      ? isDark
        ? "bg-amber-400/15 text-amber-300 border-amber-400/25"
        : "bg-amber-50 text-amber-700 border-amber-200"
      : isDark
        ? "bg-gray-400/15 text-gray-300 border-gray-400/20"
        : "bg-gray-100 text-gray-600 border-gray-200";

  const handleShare = async (e) => {
    e.stopPropagation();

    if (sharing) return;

    const shareUrl = `${window.location.origin}/events/${eventId}`;

    const shareData = {
      title: evt.title || "Eco Link Event",
      text: `${evt.title || "Event"} - ${evt.orgName || "Eco Link"}`,
      url: shareUrl,
    };

    setSharing(true);

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        window.prompt("Copy event link:", shareUrl);
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        try {
          await navigator.clipboard.writeText(shareUrl);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          window.prompt("Copy event link:", shareUrl);
        }
      }
    } finally {
      setSharing(false);
    }
  };

// Navigate to event details
const handleNavigate = (e) => {
  e.preventDefault();
  e.stopPropagation();

  if (
    eventId === undefined ||
    eventId === null ||
    String(eventId).trim() === ""
  ) {
    console.error("Cannot navigate: Event ID is missing.", evt);
    return;
  }

  const eventPath = `/events/${encodeURIComponent(String(eventId))}`;

  // Use native browser navigation, same as LeafletMap
  window.location.assign(eventPath);
};

  const hasValidEventId =
    eventId !== undefined &&
    eventId !== null &&
    String(eventId).trim() !== "";

  return (
    <motion.article
      id={`event-card-${eventId}`}
      initial={{ opacity: 0, y: 25 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      whileHover={{
        y: -6,
        transition: { duration: 0.25 },
      }}
      className={`
        group relative isolate flex h-full w-full min-w-0 flex-col
        overflow-hidden rounded-2xl sm:rounded-[1.5rem] lg:rounded-[1.75rem]
        border ${cardTheme}
        shadow-lg
        transition-all duration-500 ease-out
        hover:shadow-2xl
        hover:shadow-emerald-900/10
        motion-reduce:transform-none motion-reduce:transition-none
      `}
    >
      {/* Animated gradient border */}
      <div
        className="
          pointer-events-none absolute inset-0 -z-10 rounded-[inherit]
          bg-gradient-to-br from-emerald-400/0 via-teal-400/0 to-emerald-400/0
          opacity-0 transition-opacity duration-500
          group-hover:opacity-100
        "
      />

      {/* Image Section */}
      <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full min-w-0 overflow-hidden">
        {image && !imageError ? (
          <motion.img
            src={image}
            alt={evt.title || "Event cover"}
            loading="lazy"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
            initial={{ scale: 1.08 }}
            animate={{
              scale: imageLoaded ? 1 : 1.08,
              opacity: imageLoaded ? 1 : 0,
            }}
            whileHover={{ scale: 1.08 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            className={`
              flex h-full w-full items-center justify-center
              ${isDark
                ? "bg-gradient-to-br from-emerald-950 via-[#123b30] to-teal-950"
                : "bg-gradient-to-br from-emerald-100 via-teal-50 to-green-100"}
            `}
          >
            <div className="flex flex-col items-center gap-2">
              <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-md">
                <ImageIcon
                  className={`h-8 w-8 sm:h-9 sm:w-9 ${
                    isDark
                      ? "text-emerald-300/50"
                      : "text-emerald-700/40"
                  }`}
                />
              </div>
              <span className={`text-xs font-semibold ${mutedText}`}>
                Eco Link Community
              </span>
            </div>
          </div>
        )}

        {/* Image overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-black/15" />

        {/* Top badges */}
        <div className="absolute left-2.5 top-2.5 sm:left-4 sm:top-4 flex max-w-[calc(100%-5rem)] flex-wrap items-center gap-1.5 sm:gap-2">
          <span
            className={`
              inline-flex items-center gap-1.5 rounded-full border
              px-2.5 py-1 sm:px-3 sm:py-1.5
              text-[9px] sm:text-[11px] font-bold uppercase tracking-wider
              shadow-lg backdrop-blur-xl
              ${statusStyle}
            `}
          >
            {isOngoing && (
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60 motion-reduce:animate-none" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
              </span>
            )}
            {evt.status || "Event"}
          </span>
        </div>

        {/* Distance */}
        {evt.distance !== undefined && evt.distance !== null && (
          <div
            className="
              absolute right-2.5 top-2.5 sm:right-4 sm:top-4
              flex items-center gap-1
              rounded-full border border-white/20 bg-black/35
              px-2.5 py-1 sm:px-3 sm:py-1.5
              text-[9px] sm:text-xs font-bold text-white
              shadow-lg backdrop-blur-xl
            "
          >
            <Navigation className="h-3 w-3 text-emerald-300" />
            {evt.distance} km
          </div>
        )}

        {/* Bottom image information */}
        <div className="absolute inset-x-0 bottom-0 p-3 sm:p-5">
          <div className="flex items-end justify-between gap-2 sm:gap-3">
            <div className="min-w-0 flex-1">
              {primaryTag && (
                <span className="mb-2 inline-flex max-w-full items-center gap-1.5 truncate rounded-full border border-white/20 bg-white/15 px-2.5 py-1 text-[9px] sm:text-[10px] font-semibold text-white backdrop-blur-md">
                  <Sparkles className="h-3 w-3 shrink-0 text-emerald-300" />
                  <span className="truncate">{primaryTag}</span>
                </span>
              )}

              <p className="flex min-w-0 items-center gap-1.5 text-[9px] sm:text-xs font-semibold text-white/80">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                <span className="truncate">{formattedDate}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={handleShare}
              disabled={sharing}
              aria-label="Share event"
              title="Share event"
              className="
                flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center
                rounded-full border border-white/20 bg-white/15
                text-white shadow-lg backdrop-blur-xl
                transition-all duration-300
                hover:rotate-12 hover:scale-110 hover:bg-white/25
                active:scale-95 disabled:opacity-50
              "
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-300" />
              ) : (
                <Share2 className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Organization Section */}
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3 px-3.5 sm:px-5 pt-4 sm:pt-5">
        <div
          className="
            relative h-9 w-9 sm:h-10 sm:w-10 shrink-0 overflow-hidden rounded-full
            border-2 border-emerald-400/30 bg-gradient-to-br
            from-emerald-500 to-teal-600 shadow-md
          "
        >
          {evt.orgAvatar ? (
            <img
              src={evt.orgAvatar}
              alt={evt.orgName || "Organization"}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm font-black text-white">
              {(evt.orgName || "E")[0].toUpperCase()}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs sm:text-sm font-bold text-primary">
            {evt.orgName || "Eco Link"}
          </p>
          <p className={`mt-0.5 text-[9px] sm:text-[10px] ${mutedText}`}>
            {timeAgo(evt.createdAt || evt.targetDate)}
          </p>
        </div>

        {evt.approved && (
          <span
            className={`
              inline-flex shrink-0 items-center gap-1 rounded-full
              border px-2 py-1 text-[9px] font-bold
              ${isDark
                ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"}
            `}
          >
            <CheckCircle className="h-3 w-3" />
            <span className="hidden sm:inline">Verified</span>
          </span>
        )}
      </div>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col px-3.5 sm:px-5 pb-2 pt-3 sm:pt-4">
        <h3
          className="
            line-clamp-2 break-words text-sm sm:text-base lg:text-lg
            font-extrabold leading-snug
            text-primary transition-colors duration-300
            group-hover:text-emerald-500
          "
        >
          {evt.title || "Community Event"}
        </h3>

        <p
          className={`
            mt-2 line-clamp-2 min-h-[2.5rem]
            break-words text-[11px] sm:text-xs lg:text-[13px]
            leading-relaxed
            ${mutedText}
          `}
        >
          {evt.description || "Join our community and make a positive impact."}
        </p>

        {/* Event details */}
        <div className="mt-3 sm:mt-4 grid grid-cols-1 gap-2">
          <div
            className={`
              flex min-w-0 items-center gap-2.5 sm:gap-3 rounded-xl
              px-2.5 sm:px-3 py-2.5 transition-colors
              ${isDark
                ? "bg-white/[0.035] hover:bg-white/[0.06]"
                : "bg-emerald-50/70 hover:bg-emerald-50"}
            `}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10">
              <Calendar className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="min-w-0 flex-1">
              <p className={`text-[9px] font-semibold uppercase tracking-wider ${mutedText}`}>
                Event Date
              </p>
              <p className="break-words text-[11px] sm:text-xs font-bold text-primary">
                {formattedDate}
              </p>
            </div>
          </div>

          <div
            className={`
              flex min-w-0 items-center gap-2.5 sm:gap-3 rounded-xl
              px-2.5 sm:px-3 py-2.5 transition-colors
              ${isDark
                ? "bg-white/[0.035] hover:bg-white/[0.06]"
                : "bg-emerald-50/70 hover:bg-emerald-50"}
            `}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-500/10">
              <MapPin className="h-4 w-4 text-teal-500" />
            </div>
            <div className="min-w-0 flex-1">
              <p className={`text-[9px] font-semibold uppercase tracking-wider ${mutedText}`}>
                Location
              </p>
              <p className="break-words text-[11px] sm:text-xs font-bold text-primary">
                {evt.address || t("pages.events.pinnedOnMap")}
              </p>
            </div>
          </div>
        </div>

        {/* Additional tags */}
        {evt.tags?.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-1.5 min-w-0">
            {evt.tags.slice(1, 4).map((tag, idx) => (
              <span
                key={`${tag}-${idx}`}
                className={`
                  max-w-full truncate rounded-lg border px-2 py-1
                  text-[9px] font-bold transition-colors
                  ${isDark
                    ? "border-white/10 bg-white/[0.04] text-gray-300 hover:border-emerald-400/30"
                    : "border-emerald-100 bg-emerald-50/70 text-emerald-700 hover:border-emerald-300"}
                `}
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Participant quota */}
        <div className="mt-4 border-t border-dashed border-gray-500/20 pt-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Users className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
              <span className={`text-[10px] font-semibold ${mutedText}`}>
                Participants
              </span>
            </div>

            <span className="text-[10px] font-bold text-primary shrink-0">
              {filledQuota}
              <span className={mutedText}> / {quotaMax}</span>
            </span>
          </div>

          <div
            className={`h-2 overflow-hidden rounded-full ${
              isDark ? "bg-white/10" : "bg-emerald-100"
            }`}
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
              className="
                h-full rounded-full
                bg-gradient-to-r from-emerald-500 via-teal-400 to-green-400
                motion-reduce:transition-none
              "
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
            <span
              className={`text-[10px] font-bold ${
                placesAvailable > 0
                  ? "text-emerald-500"
                  : "text-rose-500"
              }`}
            >
              {placesAvailable > 0
                ? `${placesAvailable} places available`
                : "Fully booked"}
            </span>

            <span className={`text-[9px] ${mutedText}`}>
              {Math.round(progress)}% filled
            </span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div
        className={`
          mt-auto flex flex-wrap items-center justify-between gap-2
          border-t px-3.5 sm:px-5 py-3 sm:py-3.5
          ${isDark ? "border-white/[0.07]" : "border-emerald-100"}
        `}
      >
        {/* Approval */}
        {evt.approved ? (
          <span
            className={`
              inline-flex min-w-0 items-center gap-1.5 rounded-full
              px-2.5 py-1.5 text-[9px] sm:text-[10px] font-bold
              ${isDark
                ? "bg-emerald-400/10 text-emerald-300"
                : "bg-emerald-50 text-emerald-700"}
            `}
          >
            <CheckCircle className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Approved</span>
          </span>
        ) : (
          <span
            className={`
              inline-flex min-w-0 items-center gap-1.5 rounded-full
              px-2.5 py-1.5 text-[9px] sm:text-[10px] font-bold
              ${isDark
                ? "bg-amber-400/10 text-amber-300"
                : "bg-amber-50 text-amber-700"}
            `}
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Pending</span>
          </span>
        )}

        {/* View Details Button */}
        <motion.button
          id={`btn-view-event-${eventId}`}
          type="button"
          onClick={handleNavigate}
          disabled={!hasValidEventId}
          aria-label={t("pages.events.viewDetails")}
          whileHover={
            hasValidEventId
              ? {
                  scale: 1.04,
                  y: -3,
                  boxShadow: "0px 10px 25px rgba(16, 185, 129, 0.3)",
                }
              : {}
          }
          whileTap={hasValidEventId ? { scale: 0.94 } : {}}
          initial={{ opacity: 0, x: 15 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{
            type: "spring",
            stiffness: 400,
            damping: 17,
          }}
          className="
            group/btn relative z-10 inline-flex shrink-0
            items-center justify-center gap-2
            overflow-hidden rounded-xl
            bg-gradient-to-r from-emerald-600 to-teal-600
            px-3 py-2.5 sm:px-4
            text-[10px] sm:text-xs font-bold text-white
            shadow-md shadow-emerald-900/10
            transition-colors duration-300
            hover:from-emerald-500 hover:to-teal-500
            focus-visible:outline-none
            focus-visible:ring-2 focus-visible:ring-emerald-400
            focus-visible:ring-offset-2
            active:scale-95
            disabled:cursor-not-allowed disabled:opacity-50
            motion-reduce:transform-none
          "
        >
          {/* Shine Animation */}
          <motion.span
            aria-hidden="true"
            className="
              pointer-events-none absolute inset-0
              bg-gradient-to-r from-transparent via-white/20 to-transparent
            "
            initial={{ x: "-150%" }}
            whileHover={{ x: "150%" }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
          />

          <span className="relative z-10">
            {t("pages.events.viewDetails")}
          </span>

          <motion.span
            className="relative z-10 inline-flex"
            initial={{ x: 0 }}
            whileHover={{ x: 5 }}
            transition={{
              type: "spring",
              stiffness: 400,
              damping: 15,
            }}
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </motion.span>
        </motion.button>
      </div>

      {/* Copied feedback */}
      <div
        className={`
          pointer-events-none absolute right-3 top-3 sm:right-4 sm:top-4 z-20
          rounded-full bg-emerald-600 px-3 py-1.5
          text-[10px] font-bold text-white shadow-lg
          transition-all duration-300
          ${copied
            ? "translate-y-0 opacity-100"
            : "-translate-y-2 opacity-0"}
        `}
      >
        Link copied!
      </div>
    </motion.article>
  );
}
