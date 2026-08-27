import { useNavigate } from "react-router-dom";
import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import api from "../lib/api";
import EventCard from "../components/EventCard";
import {
  Filter,
  Navigation,
  Trees,
} from "lucide-react";

export default function Events() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const onNavigate = navigate;
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== "all") {
        params.status = statusFilter;
      }

      const res = await api.get("/events", { params });
      setEvents(res.data.events || []);
    } catch (err) {
      console.error("Failed to fetch events:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [statusFilter]);

  const handleNearbyMe = () => {
    navigate("/map?nearby=true");
  };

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
              <span>{t("pages.events.title")}</span>
            </h1>
            <p className="text-slate-500 text-xs mt-0.5 font-medium">
              {t("pages.events.subtitle")}
            </p>
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Status Select */}
            <div className="flex items-center gap-1.5 glass-input px-3 py-1.5 rounded-xl">
              <Filter className="w-3.5 h-3.5 text-emerald-700" />
              <label htmlFor="events-filter-status-select" className="text-xs font-bold text-slate-700">
                Status:
              </label>
              <select
                id="events-filter-status-select"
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
              id="input-search-events"
              type="text"
              placeholder="Search by title, tag, or org..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-56 px-3.5 py-1.5 text-xs glass-input rounded-xl font-medium text-slate-900 placeholder:text-slate-400"
            />

            {/* Nearby Me Geolocation Button */}
            <button
              id="btn-nearby-me"
              onClick={handleNearbyMe}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold backdrop-blur-md transition-all shadow-xs bg-white/60 hover:bg-white/90 text-emerald-800 border border-white/80"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Nearby Me</span>
            </button>
          </div>
        </div>
      </div>

      {/* Events List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500 font-medium">
            Showing {displayedEvents.length} {displayedEvents.length === 1 ? "event" : "events"}
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-64 rounded-2xl glass-card-subtle animate-pulse"
              />
            ))}
          </div>
        ) : displayedEvents.length === 0 ? (
          <div className="text-center py-12 glass-panel rounded-2xl p-6">
            <Trees className="w-10 h-10 text-emerald-400/60 mx-auto mb-2.5" />
            <h3 className="font-black text-slate-800 text-sm">No eco-events match your criteria</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Try adjusting your status filter or expanding your nearby search radius.
            </p>
            <button
              onClick={() => {
                setStatusFilter("all");
                setUserLocation(null);
                setSearchQuery("");
              }}
              className="mt-3.5 px-4 py-2 glass-pill hover:bg-white/80 text-slate-800 text-xs font-bold rounded-xl transition-all shadow-xs"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4.5">
            {displayedEvents.map((evt) => (
              <EventCard
                key={evt.id}
                event={evt}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
