import { useNavigate } from "react-router-dom";
import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "react-i18next";
import api from "../lib/api";
import EventCard from "../components/EventCard";
import {
  Calendar,
  MapPin,
  Navigation,
  PlusCircle,
  ArrowRight,
  Trees,
  Sparkles,
} from "lucide-react";

export default function Home() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const onNavigate = navigate;
  const { isOrg } = useAuth();
  const [highlights, setHighlights] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get("/events", { params: { status: "upcoming" } });
        if (!cancelled) setHighlights((res.data.events || []).slice(0, 3));
      } catch (err) {
        console.error("Failed to fetch highlights:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const quickActions = [
    {
      id: "qa-explore-map",
      title: t("pages.home.exploreMapTitle"),
      desc: t("pages.home.exploreMapDesc"),
      icon: MapPin,
      path: "/map",
      accent: "from-emerald-600 to-teal-600",
    },
    {
      id: "qa-browse-events",
      title: t("pages.home.browseEventsTitle"),
      desc: t("pages.home.browseEventsDesc"),
      icon: Calendar,
      path: "/events",
      accent: "from-teal-600 to-cyan-600",
    },
    {
      id: "qa-join-community",
      title: t("pages.home.newsfeedTitle"),
      desc: t("pages.home.newsfeedDesc"),
      icon: Sparkles,
      path: "/feed",
      accent: "from-cyan-600 to-sky-600",
    },
    ...(isOrg
      ? [
          {
            id: "qa-create-event",
            title: t("pages.home.createEventTitle"),
            desc: t("pages.home.createEventDesc"),
            icon: PlusCircle,
            path: "/create-event",
            accent: "from-emerald-700 to-emerald-500",
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="glass-panel rounded-3xl p-6 sm:p-10 relative overflow-hidden">
        <div className="absolute -top-20 -right-16 w-72 h-72 rounded-full bg-gradient-to-br from-emerald-300/40 via-teal-200/30 to-transparent blur-3xl pointer-events-none" />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-emerald-500/15 text-emerald-800 border border-emerald-500/25 backdrop-blur-md mb-4">
            <Sparkles className="w-3 h-3" />
            <span>{t("pages.home.subtitle")}</span>
          </span>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-slate-900 leading-tight">
            {t("pages.home.title1")}
            <span className="bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">
              {t("pages.home.title2")}
            </span>
            {t("pages.home.title3")}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed font-medium">
            {t("pages.home.description")}
          </p>
          <div className="flex flex-wrap items-center gap-2.5 mt-5">
            <button
              id="btn-hero-explore-map"
              onClick={() => onNavigate("/map")}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white border border-emerald-400/30 shadow-md shadow-emerald-600/20 active:scale-98 transition-all"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Explore Map</span>
            </button>
            <button
              id="btn-hero-browse-events"
              onClick={() => onNavigate("/events")}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold bg-white/60 hover:bg-white/90 text-emerald-800 border border-white/80 backdrop-blur-md shadow-xs transition-all"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Browse Events</span>
            </button>
          </div>
        </div>
      </section>

      {/* Quick Actions */}
      <section>
        <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight mb-3 flex items-center gap-2">
          <Sparkles className="w-4.5 h-4.5 text-emerald-600" />
          <span>{t("pages.home.quickActions")}</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                id={action.id}
                onClick={() => onNavigate(action.path)}
                className="glass-panel hover:bg-white/85 rounded-2xl p-5 text-left transition-all duration-200 hover:shadow-xl hover:-translate-y-0.5 group"
              >
                <div
                  className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${action.accent} flex items-center justify-center text-white shadow-md border border-white/30 mb-3 group-hover:scale-105 transition-transform`}
                >
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">{action.title}</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{action.desc}</p>
                <span className="inline-flex items-center gap-1 mt-3 text-[11px] font-bold text-emerald-700 group-hover:gap-2 transition-all">
                  {t("pages.home.goTo")} <ArrowRight className="w-3 h-3" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Upcoming Highlights */}
      <section>
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Trees className="w-4.5 h-4.5 text-emerald-600" />
            <span>Upcoming Highlights</span>
          </h2>
          <button
            id="btn-view-all-events"
            onClick={() => onNavigate("/events")}
            className="flex items-center gap-1 text-[11px] font-extrabold text-emerald-700 hover:text-emerald-900 transition-colors"
          >
            View all events <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-56 rounded-2xl glass-card-subtle animate-pulse" />
            ))}
          </div>
        ) : highlights.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center">
            <Trees className="w-10 h-10 text-emerald-400/60 mx-auto mb-2.5" />
            <h3 className="font-black text-slate-800 text-sm">No upcoming events yet</h3>
            <p className="text-xs text-slate-500 mt-1">
              Check back soon or explore the map for ongoing actions.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {highlights.map((evt) => (
              <EventCard key={evt.id} event={evt} onNavigate={onNavigate} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
