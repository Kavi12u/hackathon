
import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import api from "../lib/api";
import LeafletMap from "../components/LeafletMap";
import { useTheme } from "../context/ThemeContext";
import {
  MapPin,
  Filter,
  Navigation,
  Sliders,
  Trees,
  Leaf,
  Search,
  X,
  LocateFixed,
  Sparkles,
  ChevronDown,
  Activity,
  Compass,
  Globe2,
  Crosshair,
  Zap,
  Radio,
} from "lucide-react";

export default function MapView() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const nearbyParam = searchParams.get("nearby");
  const eventIdParam = searchParams.get("eventId");
  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [userLocation, setUserLocation] = useState(null);
  const [radiusKm, setRadiusKm] = useState(100);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandingInfo, setExpandingInfo] = useState(null);
  const { isDark } = useTheme();

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const params = {};

      if (statusFilter !== "all") {
        params.status = statusFilter;
      }

      if (userLocation) {
        params.lat = userLocation.lat;
        params.lng = userLocation.lng;
        params.radius = radiusKm;
      }

      const res = await api.get("/events", { params });
      const fetched = res.data.events || [];
      setEvents(fetched);

      if (fetched.length === 0 && userLocation) {
        const allParams = {};
        if (statusFilter !== "all") allParams.status = statusFilter;

        const allRes = await api.get("/events", { params: allParams });
        const allEvents = allRes.data.events || [];

        if (allEvents.length > 0) {
          const toRad = (d) => (d * Math.PI) / 180;

          const withDist = allEvents
            .filter((e) => e.lat && e.lng)
            .map((e) => {
              const dLat = toRad(e.lat - userLocation.lat);
              const dLng = toRad(e.lng - userLocation.lng);

              const a =
                Math.sin(dLat / 2) ** 2 +
                Math.cos(toRad(userLocation.lat)) *
                  Math.cos(toRad(e.lat)) *
                  Math.sin(dLng / 2) ** 2;

              return {
                ...e,
                dist:
                  6371 *
                  2 *
                  Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)),
              };
            })
            .sort((a, b) => a.dist - b.dist);

          const nearest = withDist[0];

          if (nearest) {
            const newRadius = Math.min(500, Math.ceil(nearest.dist * 1.5));

            setExpandingInfo({
              message: `No events within ${radiusKm} km. Expanding to ${newRadius} km...`,
            });

            setRadiusKm(newRadius);
            setTimeout(() => setExpandingInfo(null), 5000);
          }
        }
      }
    } catch (err) {
      console.error("Failed to fetch events:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [statusFilter, userLocation, radiusKm]);

  const handleNearbyMe = () => {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser");
      return;
    }

    setIsLocating(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setLocationError(null);
        setIsLocating(false);
      },
      (err) => {
        console.warn("Geolocation error:", err.code, err.message);

        const messages = {
          1: "Location access denied. Please allow location access in your browser settings to find nearby events.",
          2: "Your location is currently unavailable. Please try again.",
        };

        setLocationError(
          messages[err.code] ||
            "Couldn't get your location in time. Please try again."
        );

        setIsLocating(false);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleClearLocation = () => {
    setUserLocation(null);
    setLocationError(null);
    setExpandingInfo(null);
  };

  useEffect(() => {
    if (!locationError) return;

    const t = setTimeout(() => setLocationError(null), 6000);
    return () => clearTimeout(t);
  }, [locationError]);

  useEffect(() => {
    if (nearbyParam !== "true") return;
    if (userLocation) return;
    handleNearbyMe();
  }, [nearbyParam]);

  useEffect(() => {
    if (eventIdParam) {
      setSelectedEventId(eventIdParam);
    }
  }, [eventIdParam]);

  const displayedEvents = events.filter((evt) => {
    if (!searchQuery.trim()) return true;

    const q = searchQuery.toLowerCase();

    return (
      evt.title.toLowerCase().includes(q) ||
      evt.orgName?.toLowerCase().includes(q) ||
      evt.tags?.some((tag) => tag.toLowerCase().includes(q)) ||
      evt.address?.toLowerCase().includes(q)
    );
  });

  const panelClass = isDark
    ? "bg-[#071712]/90 border-white/[0.09] shadow-black/30"
    : "bg-white/90 border-emerald-100 shadow-emerald-950/[0.06]";

  const primaryText = isDark ? "text-white" : "text-slate-900";
  const mutedText = isDark ? "text-slate-400" : "text-slate-500";

  return (
    <div className="relative isolate space-y-6 sm:space-y-7 pb-8">

      {/* Ambient background */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-emerald-500/[0.07] blur-[100px] animate-pulse" />
        <div className="absolute top-[45%] -right-32 w-96 h-96 rounded-full bg-teal-500/[0.07] blur-[110px] animate-pulse [animation-delay:2s]" />
        <div className="absolute bottom-0 left-[35%] w-72 h-72 rounded-full bg-lime-500/[0.04] blur-[100px]" />
      </div>

      {/* Dashboard Header */}
      <section
        className={`relative overflow-hidden rounded-[28px] border backdrop-blur-2xl shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-700 ${panelClass}`}
      >
        {/* Animated top gradient */}
        <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-emerald-400 via-teal-300 to-lime-400" />

        <div className="absolute -top-32 -right-20 w-80 h-80 rounded-full bg-emerald-500/[0.09] blur-[80px] pointer-events-none" />
        <div className="absolute top-20 right-1/3 w-40 h-40 rounded-full bg-teal-400/[0.05] blur-[70px] pointer-events-none" />

        <div className="relative p-4 sm:p-6 lg:p-8 space-y-6">

          {/* Header row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">

            <div className="flex items-center gap-4 min-w-0">
              <div className="relative group shrink-0">
                <div className="absolute -inset-1 rounded-[22px] bg-gradient-to-br from-emerald-400 to-teal-500 opacity-40 blur-lg group-hover:opacity-75 transition-opacity duration-500" />
                <div className="relative w-14 h-14 sm:w-[66px] sm:h-[66px] rounded-[20px] bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-700 flex items-center justify-center shadow-xl shadow-emerald-600/25 transition-transform duration-500 group-hover:rotate-3 group-hover:scale-105">
                  <Trees className="w-7 h-7 sm:w-8 sm:h-8 text-white" />
                  <span className="absolute -right-1 -top-1 w-4 h-4 rounded-full bg-lime-300 border-[3px] border-emerald-600 animate-pulse" />
                </div>
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className={`text-xl sm:text-2xl lg:text-[28px] font-black tracking-tight ${primaryText}`}>
                    {t("pages.map.title")}
                  </h1>

                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-[9px] font-black uppercase tracking-[0.15em]">
                    <span className="relative flex w-1.5 h-1.5">
                      <span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 animate-ping opacity-75" />
                      <span className="relative inline-flex w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    </span>
                    Live
                  </span>
                </div>

                <p className={`text-xs sm:text-sm mt-1.5 ${mutedText}`}>
                  {t("pages.map.subtitle")}
                </p>

                <div className="flex items-center gap-1.5 mt-2 text-[10px] font-bold text-emerald-500/80">
                  <Globe2 className="w-3 h-3" />
                  <span>Discover. Explore. Make an impact.</span>
                </div>
              </div>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-2 sm:flex gap-2.5">
              <div className={`relative overflow-hidden min-w-[100px] rounded-2xl border p-3.5 transition-all duration-300 hover:-translate-y-1 ${isDark ? "bg-white/[0.035] border-white/[0.08] hover:bg-white/[0.07]" : "bg-emerald-50/70 border-emerald-100 hover:bg-emerald-50"}`}>
                <div className="absolute -right-4 -top-4 w-16 h-16 rounded-full bg-emerald-500/10 blur-xl" />
                <div className="relative flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                    <MapPin className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div>
                    <p className={`text-xl font-black tabular-nums leading-none ${primaryText}`}>
                      {loading ? "..." : displayedEvents.length}
                    </p>
                    <p className={`text-[9px] mt-1 font-bold ${mutedText}`}>Events</p>
                  </div>
                </div>
              </div>

              <div className={`relative overflow-hidden min-w-[100px] rounded-2xl border p-3.5 transition-all duration-300 hover:-translate-y-1 ${isDark ? "bg-white/[0.035] border-white/[0.08] hover:bg-white/[0.07]" : "bg-teal-50/70 border-teal-100 hover:bg-teal-50"}`}>
                <div className="relative flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-teal-500/10 flex items-center justify-center">
                    <Crosshair className="w-4 h-4 text-teal-500" />
                  </div>
                  <div>
                    <p className={`text-xs font-black leading-none ${primaryText}`}>
                      {userLocation ? "Active" : "Global"}
                    </p>
                    <p className={`text-[9px] mt-1 font-bold ${mutedText}`}>Coverage</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className={`h-px bg-gradient-to-r ${isDark ? "from-white/10 via-white/15 to-transparent" : "from-emerald-200 via-emerald-100 to-transparent"}`} />

          {/* Toolbar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_220px_auto] gap-3">

            {/* Search */}
            <div className="relative group">
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-emerald-400/20 to-teal-400/20 opacity-0 blur-md group-focus-within:opacity-100 transition-opacity duration-300" />

              <div className={`relative flex items-center h-[52px] rounded-2xl border transition-all duration-300 group-focus-within:border-emerald-500 group-focus-within:ring-4 group-focus-within:ring-emerald-500/10 ${isDark ? "bg-white/[0.035] border-white/10 group-hover:bg-white/[0.055]" : "bg-slate-50 border-slate-200 group-hover:bg-white"}`}>
                <Search className="absolute left-4 w-[18px] h-[18px] text-emerald-500 transition-transform duration-300 group-focus-within:scale-110" />

                <input
                  id="input-search-map"
                  type="text"
                  placeholder="Search title, tag, org..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full h-full bg-transparent pl-11 pr-11 text-sm font-medium outline-none ${primaryText} placeholder:text-slate-400`}
                />

                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-3 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-emerald-500/10 hover:text-emerald-500 transition-all active:scale-90"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}

                {!searchQuery && (
                  <span className={`absolute right-3 hidden sm:block text-[9px] font-bold border rounded-md px-1.5 py-1 ${isDark ? "border-white/10 text-slate-500" : "border-slate-200 text-slate-400"}`}>
                    SEARCH
                  </span>
                )}
              </div>
            </div>

            {/* Status */}
            <div className="relative group">
              <div className={`relative flex items-center h-[52px] rounded-2xl border transition-all duration-300 focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10 ${isDark ? "bg-white/[0.035] border-white/10 hover:bg-white/[0.055]" : "bg-slate-50 border-slate-200 hover:bg-white"}`}>
                <Filter className="absolute left-4 w-4 h-4 text-emerald-500 pointer-events-none" />

                <select
                  id="map-filter-status-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className={`appearance-none w-full h-full pl-11 pr-10 bg-transparent text-sm font-bold outline-none cursor-pointer ${primaryText}`}
                >
                  <option value="all">All Events</option>
                  <option value="upcoming">Upcoming</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed</option>
                </select>

                <ChevronDown className="absolute right-4 w-4 h-4 text-slate-400 pointer-events-none group-hover:translate-y-0.5 transition-transform" />
              </div>
            </div>

            {/* GPS Button */}
            <button
              id="btn-nearby-me"
              onClick={userLocation ? handleClearLocation : handleNearbyMe}
              disabled={isLocating}
              className={`relative overflow-hidden group flex items-center justify-center gap-2.5 h-[52px] px-5 rounded-2xl text-sm font-black transition-all duration-300 active:scale-[0.96] disabled:opacity-60 disabled:cursor-wait ${
                userLocation
                  ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/25"
                  : isDark
                  ? "bg-white/[0.06] hover:bg-emerald-500/10 text-white border border-white/10 hover:border-emerald-500/40"
                  : "bg-white hover:bg-emerald-50 text-slate-800 border border-slate-200 hover:border-emerald-300 shadow-sm"
              }`}
            >
              <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />

              <span className="relative flex items-center justify-center">
                {isLocating ? (
                  <LocateFixed className="w-[18px] h-[18px] animate-spin" />
                ) : userLocation ? (
                  <Crosshair className="w-[18px] h-[18px] animate-pulse" />
                ) : (
                  <Navigation className="w-[18px] h-[18px] group-hover:-translate-y-1 transition-transform duration-300" />
                )}
              </span>

              <span className="relative">
                {isLocating
                  ? "Finding GPS..."
                  : userLocation
                  ? `Nearby · ${radiusKm} km`
                  : "Explore Nearby"}
              </span>

              {userLocation && <X className="relative w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Radius panel */}
          {userLocation && (
            <div className={`relative overflow-hidden rounded-2xl border p-4 sm:p-5 animate-in fade-in slide-in-from-top-4 duration-500 ${isDark ? "bg-emerald-500/[0.055] border-emerald-500/20" : "bg-emerald-50/80 border-emerald-200/70"}`}>
              <div className="absolute -right-10 -top-12 w-40 h-40 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none" />

              <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/10 flex items-center justify-center">
                    <Sliders className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div>
                    <p className={`text-xs font-black ${primaryText}`}>Search radius</p>
                    <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                      Set your preferred discovery distance
                    </p>
                  </div>
                </div>

                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-black tracking-tight text-emerald-500 tabular-nums transition-all duration-300">
                    {radiusKm}
                  </span>
                  <span className={`text-xs font-black ${mutedText}`}>KM</span>
                </div>
              </div>

              <div className="relative mt-5 flex items-center gap-3">
                <span className={`text-[10px] font-black whitespace-nowrap ${mutedText}`}>10 km</span>

                <input
                  id="radius-slider"
                  type="range"
                  min="10"
                  max="500"
                  value={radiusKm}
                  onChange={(e) => setRadiusKm(Number(e.target.value))}
                  className="w-full h-2 rounded-full appearance-none cursor-pointer accent-emerald-500 bg-emerald-500/20"
                />

                <span className={`text-[10px] font-black whitespace-nowrap ${mutedText}`}>500 km</span>
              </div>

              <div className={`relative mt-4 pt-3 border-t flex items-center gap-2 text-[11px] font-semibold ${isDark ? "border-emerald-500/15 text-emerald-300" : "border-emerald-200 text-emerald-700"}`}>
                <LocateFixed className="w-3.5 h-3.5 shrink-0" />
                <span>Showing events within {radiusKm} km of your pinned location</span>
                <span className="ml-auto flex items-center gap-1 text-[9px] font-black uppercase tracking-wider">
                  <Zap className="w-3 h-3" />
                  Active
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Map container */}
      <section className={`relative overflow-hidden rounded-[28px] border p-1.5 sm:p-2 shadow-2xl transition-all duration-500 animate-in fade-in slide-in-from-bottom-5 duration-700 ${isDark ? "bg-[#071712]/90 border-white/10 shadow-black/30" : "bg-white/90 border-emerald-100 shadow-emerald-950/10"}`}>

        {/* Map toolbar */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-5 sm:py-4">

          <div className="flex items-center gap-3">
            <div className="relative group">
              <div className="absolute inset-0 rounded-xl bg-emerald-500/20 blur-md group-hover:blur-lg transition-all" />
              <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400/20 to-teal-500/20 border border-emerald-500/20 flex items-center justify-center">
                <Compass className="w-5 h-5 text-emerald-500 group-hover:rotate-45 transition-transform duration-500" />
              </div>
            </div>

            <div>
              <h2 className={`text-sm sm:text-base font-black ${primaryText}`}>
                Explore the map
              </h2>
              <p className={`text-[10px] mt-0.5 ${mutedText}`}>
                Discover events around the world
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {userLocation && (
              <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 border border-emerald-500/20 bg-emerald-500/10 text-emerald-500 text-[9px] font-black uppercase tracking-wider">
                <LocateFixed className="w-3 h-3" />
                Nearby mode
              </span>
            )}

            <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 ${isDark ? "bg-white/[0.035] border-white/10" : "bg-emerald-50 border-emerald-100"}`}>
              <Radio className="w-3.5 h-3.5 text-emerald-500" />
              <span className={`text-[10px] font-black ${primaryText}`}>
                {loading ? "Syncing..." : `${displayedEvents.length} locations`}
              </span>
              <span className="relative flex w-2 h-2">
                <span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 animate-ping opacity-75" />
                <span className="relative inline-flex w-2 h-2 rounded-full bg-emerald-500" />
              </span>
            </div>
          </div>
        </div>

        {/* Map viewport */}
        <div className="relative overflow-hidden rounded-[20px] border border-emerald-500/10">
          <LeafletMap
            events={displayedEvents}
            userLocation={userLocation}
            flyToCenter={
              userLocation
                ? [userLocation.lat, userLocation.lng]
                : eventIdParam && latParam && lngParam
                ? [Number(latParam), Number(lngParam)]
                : null
            }
            radiusKm={userLocation ? radiusKm : null}
            height="520px"
            selectedEventId={selectedEventId}
            onEventClick={(id) => setSelectedEventId(id)}
          />

          {/* Loading indicator */}
          {loading && (
            <div className="absolute top-4 right-4 z-[500] flex items-center gap-2.5 rounded-xl border border-emerald-500/20 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl px-3.5 py-2.5 shadow-xl animate-in fade-in slide-in-from-top-2 duration-300">
              <span className="relative flex w-3.5 h-3.5">
                <span className="absolute inset-0 rounded-full border-2 border-emerald-500/20" />
                <span className="absolute inset-0 rounded-full border-2 border-transparent border-t-emerald-500 animate-spin" />
              </span>
              <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-300">
                Updating map...
              </span>
            </div>
          )}

          {/* Empty state */}
          {!loading && displayedEvents.length === 0 && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[500] max-w-[90%] animate-in fade-in slide-in-from-top-3 duration-500">
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/20 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl px-4 py-3.5 shadow-2xl">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4 text-emerald-500" />
                </div>
                <div>
                  <p className="text-xs font-black text-slate-800 dark:text-white">
                    No events found
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Try adjusting your filters
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Map footer overlay */}
          <div className="absolute bottom-4 left-4 z-[500] flex items-center gap-2.5 rounded-2xl border border-white/15 bg-[#071712]/85 backdrop-blur-2xl px-3.5 py-2.5 shadow-2xl transition-transform duration-300 hover:-translate-y-1">
            <div className="relative w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center">
              <MapPin className="w-4 h-4 text-emerald-400" />
              <span className="absolute -right-1 -top-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#071712] animate-pulse" />
            </div>
            <div>
              <p className="text-[11px] font-black text-white">
                {loading ? "Loading events" : `${displayedEvents.length} events on map`}
              </p>
              <p className="text-[9px] text-emerald-300/80 mt-0.5">
                {userLocation ? "Nearby discovery active" : "Global discovery"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Location Error Toast */}
      {locationError && (
        <div
          role="alert"
          className={`fixed bottom-5 right-4 sm:right-6 z-[1200] max-w-sm w-[calc(100%-2rem)] flex items-start gap-3 backdrop-blur-2xl rounded-2xl shadow-2xl p-4 border animate-in fade-in slide-in-from-bottom-5 duration-300 ${
            isDark
              ? "bg-amber-950/95 border-amber-500/30 shadow-amber-950/30"
              : "bg-white/95 border-amber-200 shadow-amber-900/10"
          }`}
        >
          <div className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center ${isDark ? "bg-amber-500/15" : "bg-amber-50"}`}>
            <MapPin className={`w-4 h-4 ${isDark ? "text-amber-400" : "text-amber-600"}`} />
          </div>

          <div className="flex-1 min-w-0">
            <p className={`text-xs font-black ${isDark ? "text-amber-300" : "text-amber-800"}`}>
              Location Needed
            </p>
            <p className={`text-[11px] mt-1 leading-relaxed ${isDark ? "text-amber-200/80" : "text-amber-700"}`}>
              {locationError}
            </p>
          </div>

          <button
            onClick={() => setLocationError(null)}
            aria-label="Dismiss"
            className={`p-1.5 rounded-lg transition-all duration-200 hover:rotate-90 ${isDark ? "text-amber-400 hover:bg-amber-500/10" : "text-amber-700 hover:bg-amber-100"}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Expanding Radius Toast */}
      {expandingInfo && (
        <div
          role="status"
          className={`fixed bottom-5 left-4 sm:left-6 z-[1200] max-w-sm w-[calc(100%-2rem)] flex items-start gap-3 backdrop-blur-2xl rounded-2xl shadow-2xl p-4 border animate-in fade-in slide-in-from-bottom-5 duration-300 ${
            isDark
              ? "bg-emerald-950/95 border-emerald-500/30 shadow-emerald-950/30"
              : "bg-white/95 border-emerald-200 shadow-emerald-900/10"
          }`}
        >
          <div className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center ${isDark ? "bg-emerald-500/15" : "bg-emerald-50"}`}>
            <Sparkles className={`w-4 h-4 ${isDark ? "text-emerald-400" : "text-emerald-600"} animate-pulse`} />
          </div>

          <div className="flex-1 min-w-0">
            <p className={`text-xs font-black ${isDark ? "text-emerald-300" : "text-emerald-800"}`}>
              Expanding Search
            </p>
            <p className={`text-[11px] mt-1 leading-relaxed ${isDark ? "text-emerald-200/80" : "text-emerald-700"}`}>
              {expandingInfo.message}
            </p>
          </div>

          <button
            onClick={() => setExpandingInfo(null)}
            aria-label="Dismiss"
            className={`p-1.5 rounded-lg transition-all duration-200 hover:rotate-90 ${isDark ? "text-emerald-400 hover:bg-emerald-500/10" : "text-emerald-700 hover:bg-emerald-100"}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
