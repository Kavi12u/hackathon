
import { useNavigate } from "react-router-dom";
import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import api from "../lib/api";
import EventCard from "../components/EventCard";
import { useTheme } from "../context/ThemeContext";
import {
  Filter,
  Navigation,
  Trees,
  Search,
  Sparkles,
  CalendarDays,
  Leaf,
  ArrowRight,
  SlidersHorizontal,
  MapPin,
  RotateCcw,
  Flower2,
} from "lucide-react";

export default function Events() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const onNavigate = navigate;

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const { isDark } = useTheme();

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
    <div className="relative mx-auto mt-6 w-full space-y-7 pb-8 sm:mt-8">
      {/* Filter & Search Panel */}
      <section
        className={`group/panel relative overflow-hidden rounded-[1.75rem] border p-4 shadow-lg transition-all duration-500 hover:shadow-xl sm:p-5 ${
          isDark
            ? "border-white/10 bg-[#12231d]/80 shadow-black/10 hover:border-emerald-400/20 hover:shadow-emerald-950/20"
            : "border-emerald-100 bg-white/90 shadow-emerald-900/[0.04] hover:border-emerald-200 hover:shadow-emerald-900/[0.08]"
        }`}
      >
        {/* Animated background glow */}
        <div className="pointer-events-none absolute -right-20 -top-24 h-52 w-52 rounded-full bg-emerald-500/[0.06] blur-3xl transition-all duration-700 group-hover/panel:scale-150 group-hover/panel:bg-emerald-500/[0.10]" />
        <div className="pointer-events-none absolute -bottom-24 -left-20 h-48 w-48 rounded-full bg-teal-500/[0.05] blur-3xl transition-transform duration-700 group-hover/panel:scale-125" />

        <div className="relative mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-500 group-hover/panel:rotate-6 group-hover/panel:scale-110 ${
                isDark
                  ? "bg-emerald-400/10 text-emerald-300"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              <SlidersHorizontal className="h-4 w-4 transition-transform duration-500 group-hover/panel:rotate-180" />
            </div>

            <div>
              <h2
                className={`text-sm font-black transition-colors duration-300 ${
                  isDark ? "text-white" : "text-slate-800"
                }`}
              >
                Find Your Next Event
              </h2>

              <p
                className={`text-[10px] font-medium ${
                  isDark ? "text-white/40" : "text-slate-400"
                }`}
              >
                Search and filter environmental activities
              </p>
            </div>
          </div>

          <div
            className={`flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold transition-all duration-300 hover:scale-105 ${
              isDark
                ? "bg-emerald-400/10 text-emerald-300"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-500" />
            {loading ? "Updating events..." : "Events updated"}
          </div>
        </div>

        <div className="relative flex flex-col gap-3 lg:flex-row lg:items-center">
          {/* Search */}
          <div
            className={`group flex min-w-0 flex-1 items-center gap-3 rounded-2xl border px-4 py-3 transition-all duration-300 hover:-translate-y-0.5 focus-within:-translate-y-0.5 focus-within:border-emerald-500/60 focus-within:ring-4 focus-within:ring-emerald-500/10 ${
              isDark
                ? "border-white/10 bg-white/[0.045] hover:border-white/20"
                : "border-slate-200 bg-slate-50/80 hover:border-emerald-200"
            }`}
          >
            <Search
              className={`h-4 w-4 shrink-0 transition-all duration-300 group-focus-within:scale-110 ${
                isDark
                  ? "text-white/35 group-focus-within:text-emerald-300"
                  : "text-slate-400 group-focus-within:text-emerald-600"
              }`}
            />

            <input
              id="input-search-events"
              type="text"
              placeholder="Search by title, tag, or organization..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`min-w-0 flex-1 bg-transparent text-xs font-medium outline-none placeholder:font-normal ${
                isDark
                  ? "text-white placeholder:text-white/30"
                  : "text-slate-800 placeholder:text-slate-400"
              }`}
            />

            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className={`animate-in fade-in zoom-in rounded-lg p-1 transition-all duration-200 hover:rotate-90 ${
                  isDark
                    ? "text-white/40 hover:bg-white/10 hover:text-white"
                    : "text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                }`}
                aria-label="Clear search"
              >
                <span className="text-xs font-bold">×</span>
              </button>
            )}
          </div>

          {/* Status Select */}
          <div
            className={`flex items-center gap-3 rounded-2xl border px-4 py-3 transition-all duration-300 hover:-translate-y-0.5 ${
              isDark
                ? "border-white/10 bg-white/[0.045] hover:border-white/20"
                : "border-slate-200 bg-slate-50/80 hover:border-emerald-200"
            }`}
          >
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-all duration-300 hover:rotate-12 hover:scale-110 ${
                isDark
                  ? "bg-emerald-400/10 text-emerald-300"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              <Filter className="h-4 w-4" />
            </div>

            <div className="min-w-0 flex-1">
              <label
                htmlFor="events-filter-status-select"
                className={`mb-0.5 block text-[9px] font-bold uppercase tracking-wider ${
                  isDark ? "text-white/35" : "text-slate-400"
                }`}
              >
                Event Status
              </label>

              <select
                id="events-filter-status-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={`w-full cursor-pointer bg-transparent text-xs font-extrabold outline-none ${
                  isDark ? "text-white" : "text-slate-800"
                }`}
              >
                <option className="text-slate-900" value="all">
                  All Events
                </option>
                <option className="text-slate-900" value="upcoming">
                  Upcoming
                </option>
                <option className="text-slate-900" value="ongoing">
                  Ongoing
                </option>
                <option className="text-slate-900" value="completed">
                  Completed
                </option>
              </select>
            </div>
          </div>

          {/* Nearby Button */}
          <button
            onClick={handleNearbyMe}
            className="group flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3.5 text-xs font-black text-white shadow-lg shadow-emerald-700/20 transition-all duration-300 hover:-translate-y-1 hover:scale-[1.02] hover:shadow-xl hover:shadow-emerald-700/30 active:translate-y-0 active:scale-[0.98]"
          >
            <MapPin className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-12" />
            Nearby Me
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
          </button>
        </div>
      </section>

      {/* Event Results Heading */}
      <div className="flex flex-col gap-3 animate-[fadeInUp_0.6s_ease-out_both] sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <div className="h-5 w-1 rounded-full bg-gradient-to-b from-emerald-400 to-teal-600 transition-all duration-500 hover:h-7" />

            <h2
              className={`text-base font-black tracking-tight transition-colors duration-300 ${
                isDark ? "text-white" : "text-slate-800"
              }`}
            >
              Explore Events
            </h2>
          </div>

          <p
            className={`pl-3 text-[11px] font-medium ${
              isDark ? "text-white/40" : "text-slate-400"
            }`}
          >
            Find opportunities to make a positive environmental impact.
          </p>
        </div>

        <div className="flex items-center gap-2 pl-3 sm:pl-0">
          <div
            className={`rounded-xl border px-3 py-2 transition-all duration-300 hover:-translate-y-1 hover:scale-105 ${
              isDark
                ? "border-white/10 bg-white/[0.04] hover:border-emerald-400/20"
                : "border-slate-200 bg-white hover:border-emerald-200"
            }`}
          >
            <span
              className={`text-xs font-black tabular-nums ${
                isDark ? "text-emerald-300" : "text-emerald-700"
              }`}
            >
              {displayedEvents.length}
            </span>

            <span
              className={`ml-1.5 text-[10px] font-semibold ${
                isDark ? "text-white/40" : "text-slate-400"
              }`}
            >
              {displayedEvents.length === 1 ? "event" : "events"} found
            </span>
          </div>
        </div>
      </div>

      {/* Events List */}
      <div className="space-y-4">
        {loading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className={`group/skeleton relative h-72 overflow-hidden rounded-[1.5rem] border transition-all duration-500 hover:-translate-y-1 ${
                  isDark
                    ? "border-white/10 bg-white/[0.035]"
                    : "border-slate-200 bg-white"
                }`}
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <div
                  className={`absolute inset-0 -translate-x-full animate-[shimmer_1.8s_infinite] bg-gradient-to-r ${
                    isDark
                      ? "from-transparent via-white/[0.045] to-transparent"
                      : "from-transparent via-slate-100 to-transparent"
                  }`}
                />

                <div
                  className={`h-36 ${
                    isDark ? "bg-white/[0.04]" : "bg-slate-100"
                  }`}
                />

                <div className="space-y-3 p-4">
                  <div
                    className={`h-3 w-2/3 animate-pulse rounded-full ${
                      isDark ? "bg-white/10" : "bg-slate-100"
                    }`}
                  />

                  <div
                    className={`h-2.5 w-full animate-pulse rounded-full ${
                      isDark ? "bg-white/[0.07]" : "bg-slate-100"
                    }`}
                  />

                  <div
                    className={`h-2.5 w-1/2 animate-pulse rounded-full ${
                      isDark ? "bg-white/[0.07]" : "bg-slate-100"
                    }`}
                  />

                  <div className="flex gap-2 pt-2">
                    <div
                      className={`h-7 w-20 animate-pulse rounded-lg ${
                        isDark ? "bg-white/[0.07]" : "bg-slate-100"
                      }`}
                    />

                    <div
                      className={`h-7 w-20 animate-pulse rounded-lg ${
                        isDark ? "bg-white/[0.07]" : "bg-slate-100"
                      }`}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : displayedEvents.length === 0 ? (
          <div
            className={`relative overflow-hidden rounded-[2rem] border px-5 py-16 text-center shadow-sm animate-[fadeInUp_0.5s_ease-out_both] ${
              isDark
                ? "border-white/10 bg-[#12231d]/80"
                : "border-emerald-100 bg-white"
            }`}
          >
            <div className="pointer-events-none absolute -left-20 -top-20 h-60 w-60 animate-pulse rounded-full bg-emerald-500/[0.06] blur-3xl" />

            <div className="pointer-events-none absolute -bottom-20 -right-20 h-60 w-60 animate-pulse rounded-full bg-teal-500/[0.06] blur-3xl [animation-delay:700ms]" />

            <div className="relative mx-auto mb-5 flex h-20 w-20 animate-[float_4s_ease-in-out_infinite] items-center justify-center rounded-[1.75rem] bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-500 shadow-inner">
              <Trees className="h-10 w-10 animate-pulse" />

              <span className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full border-4 border-white bg-emerald-500 text-white shadow dark:border-[#12231d]">
                <Search className="h-3 w-3" />
              </span>
            </div>

            <div className="relative">
              <h3
                className={`text-lg font-black tracking-tight ${
                  isDark ? "text-white" : "text-slate-800"
                }`}
              >
                No eco-events found
              </h3>

              <p
                className={`mx-auto mt-2 max-w-sm text-xs leading-relaxed ${
                  isDark ? "text-white/45" : "text-slate-500"
                }`}
              >
                No eco-events match your current search or filter. Try
                adjusting your criteria to discover more environmental
                activities.
              </p>

              <button
                onClick={() => {
                  setStatusFilter("all");
                  setSearchQuery("");
                }}
                className="group mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3 text-xs font-black text-white shadow-lg shadow-emerald-700/20 transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:shadow-xl active:translate-y-0 active:scale-95"
              >
                <RotateCcw className="h-3.5 w-3.5 transition-transform duration-500 group-hover:-rotate-180" />
                Reset Filters
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {displayedEvents.map((evt, index) => (
              <div
                key={evt.id}
                className="min-w-0 animate-[fadeInUp_0.55s_ease-out_both] transition-all duration-500 hover:-translate-y-1"
                style={{
                  animationDelay: `${Math.min(index * 75, 600)}ms`,
                }}
              >
                <EventCard event={evt} onNavigate={onNavigate} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Nature Accent */}
      {!loading && displayedEvents.length > 0 && (
        <div className="flex animate-[fadeInUp_0.7s_ease-out_both] items-center justify-center gap-3 pt-3">
          <div className="h-px flex-1 origin-right bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent transition-transform duration-700 hover:scale-x-110" />

          <span
            className={`flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.18em] transition-all duration-300 hover:scale-105 ${
              isDark ? "text-white/25" : "text-slate-400"
            }`}
          >
            <Leaf className="h-3 w-3 animate-[float_3s_ease-in-out_infinite] text-emerald-500" />
            Small Actions, Greener Future
          </span>

          <div className="h-px flex-1 origin-left bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent transition-transform duration-700 hover:scale-x-110" />
        </div>
      )}
    </div>
  );
}
