import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import api from "../lib/api";
import LeafletMap from "../components/LeafletMap";
import {
  MapPin,
  Filter,
  Navigation,
  Sliders,
  Sparkles,
  Trees,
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
  const [userLocation, setUserLocation] = useState(null); // { lat, lng }
  const [radiusKm, setRadiusKm] = useState(100);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandingInfo, setExpandingInfo] = useState(null);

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

      // Auto-expand: if empty with location active, fetch all and expand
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
                Math.cos(toRad(userLocation.lat)) * Math.cos(toRad(e.lat)) * Math.sin(dLng / 2) ** 2;
              return { ...e, dist: 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) };
            })
            .sort((a, b) => a.dist - b.dist);

          const nearest = withDist[0];
          const newRadius = Math.min(500, Math.ceil(nearest.dist * 1.5));
          setExpandingInfo({ message: `No events within ${radiusKm} km. Expanding to ${newRadius} km...` });
          setRadiusKm(newRadius);
          setTimeout(() => setExpandingInfo(null), 5000);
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
        setLocationError(messages[err.code] || "Couldn't get your location in time. Please try again.");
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

  // Auto-trigger geolocation when navigated with ?nearby=true
  useEffect(() => {
    if (nearbyParam !== "true") return;
    if (userLocation) return;
    handleNearbyMe();
  }, [nearbyParam]);

  // Auto-focus on event when navigated with ?eventId=...
  useEffect(() => {
    if (eventIdParam) {
      setSelectedEventId(eventIdParam);
    }
  }, [eventIdParam]);

  // Filter events locally by search query if typed
  const displayedEvents = events.filter((evt) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      evt.title.toLowerCase().includes(q) ||
      evt.orgName?.toLowerCase().includes(q) ||
      evt.tags?.some((t) => t.toLowerCase().includes(q)) ||
      evt.address?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Glass Filter & Control Panel */}
      <div className="glass-panel p-4 sm:p-5 rounded-2xl shadow-xl space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          <div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Trees className="w-5 h-5 text-emerald-600 drop-shadow-xs" />
              <span>{t("pages.map.title")}</span>
            </h1>
            <p className="text-slate-500 text-xs mt-0.5 font-medium">
              {t("pages.map.subtitle")}
            </p>
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Status Select */}
            <div className="flex items-center gap-1.5 glass-input px-3 py-1.5 rounded-xl">
              <Filter className="w-3.5 h-3.5 text-emerald-700" />
              <label htmlFor="map-filter-status-select" className="text-xs font-bold text-slate-700">
                Status:
              </label>
              <select
                id="map-filter-status-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent text-xs font-extrabold text-slate-900 focus:outline-hidden cursor-pointer"
              >
                <option value="all">All Events</option>
                <option value="upcoming">Upcoming</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            {/* Search */}
            <input
              id="input-search-map"
              type="text"
              placeholder="Search title, tag, org..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-56 px-3.5 py-1.5 text-xs glass-input rounded-xl font-medium text-slate-900 placeholder:text-slate-400"
            />

            {/* Nearby Me Geolocation Button */}
            <button
              id="btn-nearby-me"
              onClick={userLocation ? handleClearLocation : handleNearbyMe}
              disabled={isLocating}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold backdrop-blur-md transition-all shadow-xs ${
                userLocation
                  ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-emerald-600/25 border border-emerald-400/40 hover:from-emerald-700 hover:to-teal-700"
                  : "bg-white/60 hover:bg-white/90 text-emerald-800 border border-white/80"
              }`}
            >
              <Navigation className={`w-3.5 h-3.5 ${isLocating ? "animate-spin" : ""}`} />
              <span>
                {isLocating
                  ? "Finding GPS..."
                  : userLocation
                  ? `Nearby (${radiusKm} km) ✕`
                  : "Nearby Me"}
              </span>
            </button>
          </div>
        </div>

        {/* Radius Slider (Visible when Location is active) */}
        {userLocation && (
          <div className="pt-3 border-t border-white/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs bg-emerald-500/10 backdrop-blur-md p-3 rounded-xl border border-emerald-500/20">
            <div className="flex items-center gap-3 flex-1 max-w-md">
              <Sliders className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span className="font-bold text-emerald-950 shrink-0">
                Radius: <strong className="text-emerald-700">{radiusKm} km</strong>
              </span>
              <input
                id="radius-slider"
                type="range"
                min="10"
                max="500"
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="w-full h-1.5 bg-emerald-200/80 rounded-lg appearance-none cursor-pointer accent-emerald-600"
              />
              <span className="text-slate-500 font-mono text-[11px] font-bold">500km</span>
            </div>

            <div className="text-[11px] text-emerald-900 font-semibold flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-emerald-600" />
              <span>Showing events within {radiusKm} km of pinned location</span>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Leaflet Map in Glass Frame */}
      <div className="relative rounded-2xl p-1 glass-panel shadow-2xl overflow-hidden">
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
        <div className="absolute bottom-4 left-4 z-10 glass-panel-elevated px-3 py-1.5 rounded-xl shadow-lg text-[11px] font-extrabold text-slate-800 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-sm shadow-emerald-500/50" />
          <span>
            {loading ? "Loading..." : `${displayedEvents.length} events on map`}
          </span>
        </div>
        {!loading && displayedEvents.length === 0 && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 glass-panel-elevated px-4 py-2.5 rounded-xl shadow-lg text-xs font-bold text-slate-800 flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-emerald-600" />
            <span>No events match your filters</span>
          </div>
        )}
      </div>

      {/* Location Error Toast */}
      {locationError && (
        <div
          role="alert"
          className="fixed bottom-6 right-6 z-[1200] max-w-xs flex items-start gap-2.5 bg-amber-50/95 backdrop-blur-md border border-amber-400/50 rounded-xl shadow-xl shadow-amber-900/10 p-3.5 animate-in fade-in slide-in-from-bottom-4"
        >
          <span className="w-7 h-7 shrink-0 rounded-full bg-amber-500/15 flex items-center justify-center">
            <MapPin className="w-3.5 h-3.5 text-amber-600" />
          </span>
          <div className="flex-1">
            <p className="text-xs font-bold text-amber-900">Location Needed</p>
            <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">{locationError}</p>
          </div>
          <button
            onClick={() => setLocationError(null)}
            aria-label="Dismiss"
            className="text-amber-500 hover:text-amber-700 text-sm font-black leading-none"
          >
            ✕
          </button>
        </div>
      )}

      {/* Expanding Radius Toast */}
      {expandingInfo && (
        <div
          role="status"
          className="fixed bottom-6 left-6 z-[1200] max-w-xs flex items-start gap-2.5 bg-emerald-50/95 backdrop-blur-md border border-emerald-400/50 rounded-xl shadow-xl shadow-emerald-900/10 p-3.5 animate-in fade-in slide-in-from-bottom-4"
        >
          <span className="w-7 h-7 shrink-0 rounded-full bg-emerald-500/15 flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
          </span>
          <div className="flex-1">
            <p className="text-xs font-bold text-emerald-900">Expanding Search</p>
            <p className="text-[11px] text-emerald-800 mt-0.5 leading-relaxed">{expandingInfo.message}</p>
          </div>
          <button
            onClick={() => setExpandingInfo(null)}
            aria-label="Dismiss"
            className="text-emerald-500 hover:text-emerald-700 text-sm font-black leading-none"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
