import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "react-i18next";
import api from "../lib/api";
import RouteProgress from "./RouteProgress";
import {
  MapPin,
  Flame,
  LayoutDashboard,
  ShieldCheck,
  Bell,
  PlusCircle,
  User,
  LogOut,
  LogIn,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ChevronDown,
  Sparkles,
  TreePine,
  Check,
  House,
  Calendar,
  BookOpen,
  Menu,
  X,
  Bot,
} from "lucide-react";

export default function Layout({ children }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { pathname: currentPath } = useLocation();
  const onNavigate = navigate;
  const { user, isAuthenticated, isOrg, isAdmin, logout } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  // Poll notifications every 30s when authenticated
  const fetchNotifications = async () => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get("/notifications");
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      console.warn("Error fetching notifications:", err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000); // 30 seconds
    return () => clearInterval(interval);
  }, [isAuthenticated, user?.id]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifs(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Scroll-based navbar styling
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleNotificationClick = async (notif) => {
    try {
      if (!notif.isRead) {
        await api.patch(`/notifications/${notif.id}/read`);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
      setShowNotifs(false);
      if (notif.link) {
        onNavigate(notif.link);
      }
    } catch (err) {
      console.error("Failed to mark notification read:", err);
    }
  };

  const navLinks = [
    { label: t("nav.home"), path: "/", icon: House },
    { label: t("nav.map"), path: "/map", icon: MapPin },
    { label: t("nav.events"), path: "/events", icon: Calendar },
    { label: t("nav.ecoKnowledge"), path: "/eco-knowledge", icon: BookOpen },
    { label: t("nav.ecoAssistant"), path: "/eco-assistant", icon: Bot },
    { label: t("nav.feed"), path: "/feed", icon: Flame },
    ...(isOrg ? [{ label: t("nav.dashboard"), path: "/org", icon: LayoutDashboard }] : []),
    ...(isAdmin ? [{ label: t("nav.admin"), path: "/admin", icon: ShieldCheck }] : []),
  ];

  const isActiveLink = (path) =>
    path === "/" ? currentPath === "/" : currentPath === path || currentPath.startsWith(path + "/");

  return (
    <div className="min-h-screen flex flex-col relative text-slate-800 font-sans selection:bg-emerald-200">
      <RouteProgress />
      {/* Dynamic Ambient Background Mesh for Glassmorphic Depth */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden bg-gradient-to-br from-emerald-50/70 via-teal-50/40 to-cyan-50/60">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-gradient-to-br from-emerald-300/35 via-teal-300/25 to-transparent blur-3xl" />
        <div className="absolute top-1/4 -right-24 w-80 h-80 rounded-full bg-gradient-to-bl from-teal-300/30 via-cyan-200/25 to-transparent blur-3xl" />
        <div className="absolute bottom-10 left-1/3 w-[500px] h-[500px] rounded-full bg-gradient-to-tr from-emerald-200/25 via-lime-200/20 to-transparent blur-3xl" />
      </div>

      {/* Top Glass Navigation Bar */}
      <header className={`sticky top-0 z-50 transition-all duration-200 ${
        scrolled
          ? "bg-white/90 backdrop-blur-2xl shadow-md border-b border-white/60"
          : "bg-white/70 backdrop-blur-xl border-b border-white/40 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)]"
      }`}>
        <div className="w-full px-4 sm:px-6 lg:px-8 h-15 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          {/* Left: Logo & Brand */}
          <div className="flex items-center justify-start shrink-0">
            <button
              id="nav-logo"
              onClick={() => onNavigate("/")}
              className="flex items-center gap-2.5 text-left group focus:outline-hidden"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 via-emerald-500 to-teal-400 flex items-center justify-center text-white shadow-md shadow-emerald-600/25 border border-white/40 group-hover:scale-105 transition-all duration-200">
                <TreePine className="w-4.5 h-4.5 drop-shadow-xs" />
              </div>
              <div>
                <span className="font-black text-lg tracking-tight text-slate-900 flex items-center gap-1">
                  Eco<span className="text-emerald-600">Link</span>
                </span>
                <span className="hidden sm:block text-[9px] uppercase font-extrabold tracking-widest text-emerald-800/80 -mt-1">
                  Eco Action Network
                </span>
              </div>
            </button>
          </div>

          {/* Center: Main Nav Links (Glass Pills) */}
          <nav className="hidden md:flex items-center justify-center gap-1.5 p-1 bg-white/40 backdrop-blur-md rounded-xl border border-white/60 shadow-xs">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = isActiveLink(item.path);
              return (
                <button
                  key={item.path}
                  id={`nav-link-${item.label.toLowerCase()}`}
                  onClick={() => onNavigate(item.path)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    active
                      ? "bg-white/90 text-emerald-800 border border-white shadow-xs backdrop-blur-sm"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? "text-emerald-600" : "text-slate-400"}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Action Bar */}
          <div className="flex items-center justify-end gap-2 shrink-0">
            {/* Mobile Hamburger */}
            <button
              id="nav-btn-hamburger"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
              className="md:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 bg-white/50 hover:bg-white/80 border border-white/70 backdrop-blur-md focus:outline-hidden transition-all shadow-2xs"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            {/* Create Event Button (Visible to Org & Admin) */}
            {isOrg && (
              <button
                id="nav-btn-create-event"
                onClick={() => onNavigate("/create-event")}
                className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700 shadow-md shadow-emerald-600/20 border border-emerald-400/30 active:scale-98 transition-all"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>{t("nav.createEvent")}</span>
              </button>
            )}

            {/* Language Toggle */}
            <div className="flex items-center gap-0.5">
              <button
                onClick={() => i18n.changeLanguage("en")}
                className={`px-2 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  i18n.language === "en"
                    ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm border border-emerald-400/30"
                    : "text-slate-500 hover:text-slate-700 hover:bg-white/50 bg-white/30 border border-white/60"
                }`}
              >
                EN
              </button>
              <button
                onClick={() => i18n.changeLanguage("my")}
                className={`px-2 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  i18n.language === "my"
                    ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm border border-emerald-400/30"
                    : "text-slate-500 hover:text-slate-700 hover:bg-white/50 bg-white/30 border border-white/60"
                }`}
              >
                မြန်မာ
              </button>
            </div>

            {/* Notification Bell */}
            {isAuthenticated && (
              <div className="relative" ref={notifRef}>
                <button
                  id="nav-btn-notifications"
                  onClick={() => setShowNotifs(!showNotifs)}
                  className="relative p-2 rounded-xl text-slate-600 hover:text-slate-900 bg-white/50 hover:bg-white/80 border border-white/70 backdrop-blur-md focus:outline-hidden transition-all shadow-2xs"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span
                      id="notif-badge-count"
                      className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-[17px] h-[17px] px-1 text-[10px] font-black text-white bg-rose-500 rounded-full border-2 border-white shadow-xs"
                    >
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Notifications Dropdown */}
                {showNotifs && (
                  <div
                    id="notifications-dropdown"
                    className="absolute right-0 mt-2 w-80 sm:w-96 glass-panel-elevated rounded-2xl shadow-2xl py-1.5 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150"
                  >
                    <div className="px-3.5 py-2.5 border-b border-white/60 bg-white/40 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-slate-900 text-xs">{t("nav.notifications")}</span>
                        {unreadCount > 0 && (
                          <span className="px-2 py-0.5 text-[10px] font-black bg-emerald-500/20 text-emerald-900 rounded-full border border-emerald-500/30">
                            {unreadCount} {t("nav.unread")}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">{t("nav.pollsEvery")}</span>
                    </div>

                    <div className="max-h-72 overflow-y-auto divide-y divide-white/50">
                      {notifications.length === 0 ? (
                        <div className="py-8 text-center text-slate-400 text-xs">
                          {t("nav.noNotifications")}
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <button
                            key={notif.id}
                            onClick={() => handleNotificationClick(notif)}
                            className={`w-full text-left p-3 hover:bg-white/60 transition-colors flex items-start gap-2.5 ${
                              !notif.isRead ? "bg-emerald-500/10" : ""
                            }`}
                          >
                            <div
                              className={`mt-0.5 p-1.5 rounded-lg shrink-0 border border-white/80 shadow-2xs ${
                                notif.type === "approval"
                                  ? "bg-amber-100/80 text-amber-700"
                                  : notif.type === "progress"
                                  ? "bg-teal-100/80 text-teal-700"
                                  : "bg-emerald-100/80 text-emerald-700"
                              }`}
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1 mb-0.5">
                                <span className="font-bold text-xs text-slate-900 truncate">
                                  {notif.title}
                                </span>
                                {!notif.isRead && (
                                  <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                                )}
                              </div>
                              <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                                {notif.message}
                              </p>
                              <span className="text-[9px] text-slate-400 mt-1 block">
                                {new Date(notif.createdAt).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* User Profile / Quick Switcher Menu */}
            {isAuthenticated ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  id="nav-btn-user-menu"
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2 p-1 sm:px-2.5 sm:py-1 rounded-xl bg-white/50 hover:bg-white/80 border border-white/80 backdrop-blur-md transition-all text-left shadow-2xs"
                >
                  <img
                    src={user?.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"}
                    alt={user?.name}
                    className="w-7 h-7 rounded-lg object-cover border border-white/80 shadow-2xs"
                  />
                  <div className="hidden sm:block text-left leading-tight">
                    <span className="block text-xs font-bold text-slate-900 truncate max-w-[120px]">
                      {user?.name}
                    </span>
                    <span className="block text-[9px] font-extrabold text-emerald-700 capitalize">
                      {user?.role === "organization"
                        ? user?.orgInfo?.approvalStatus === "approved"
                          ? t("common.approvedOrg")
                          : t("common.pendingOrg")
                        : user?.role}
                    </span>
                  </div>
                  <ChevronDown className="w-3 h-3 text-slate-400" />
                </button>

                {/* User Dropdown */}
                {showUserMenu && (
                  <div
                    id="user-dropdown-menu"
                    className="absolute right-0 mt-2 w-64 glass-panel-elevated rounded-2xl shadow-2xl py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                  >
                    <div className="px-3.5 py-2.5 border-b border-white/60 bg-white/40">
                      <p className="text-xs font-black text-slate-900 truncate">{user?.name}</p>
                      <p className="text-[10px] text-slate-500 truncate">{user?.email}</p>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-500/15 text-emerald-900 border border-emerald-500/20">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          {user?.role.toUpperCase()}
                        </span>
                        {user?.role === "organization" && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-black border ${
                              user?.orgInfo?.approvalStatus === "approved"
                                ? "bg-teal-500/15 text-teal-900 border-teal-500/20"
                                : "bg-amber-500/15 text-amber-900 border-amber-500/20"
                            }`}
                          >
                            {user?.orgInfo?.approvalStatus === "approved" ? "Approved" : "Pending"}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="py-1">
                      <button
                        id="user-menu-profile"
                        onClick={() => {
                          setShowUserMenu(false);
                          onNavigate("/profile");
                        }}
                        className="w-full px-3.5 py-2 text-left text-xs font-bold text-slate-700 hover:bg-white/60 flex items-center gap-2 transition-colors"
                      >
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>{t("nav.profile")}</span>
                      </button>

                      {isOrg && (
                        <button
                          id="user-menu-create-event"
                          onClick={() => {
                            setShowUserMenu(false);
                            onNavigate("/create-event");
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs font-bold text-slate-700 hover:bg-white/60 flex items-center gap-2 transition-colors"
                        >
                          <PlusCircle className="w-3.5 h-3.5 text-slate-400" />
                          <span>{t("nav.publishEvent")}</span>
                        </button>
                      )}
                    </div>

                    <div className="pt-1 border-t border-white/60">
                      <button
                        id="user-menu-logout"
                        onClick={() => {
                          logout();
                          setShowUserMenu(false);
                          onNavigate("/");
                        }}
                        className="w-full px-3.5 py-2 text-left text-xs font-bold text-rose-600 hover:bg-rose-50/60 flex items-center gap-2 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>{t("nav.signOut")}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  id="nav-btn-login"
                  onClick={() => onNavigate("/login")}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-white/50 hover:bg-white/80 border border-white/70 backdrop-blur-md transition-all shadow-2xs"
                >
                  {t("nav.login")}
                </button>
                <button
                  id="nav-btn-register"
                  onClick={() => onNavigate("/register")}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700 shadow-xs border border-emerald-400/30 transition-all"
                >
                  {t("nav.signup")}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Hamburger Dropdown */}
        {mobileMenuOpen && (
          <div
            id="mobile-nav-menu"
            className="md:hidden border-t border-white/60 bg-white/80 backdrop-blur-xl px-3 py-2.5 space-y-1 animate-in fade-in slide-in-from-top-2 duration-150"
          >
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = isActiveLink(item.path);
              return (
                <button
                  key={item.path}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigate(item.path);
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                    active
                      ? "bg-emerald-500/15 text-emerald-800 border border-emerald-500/25"
                      : "text-slate-600 hover:bg-white/60"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? "text-emerald-600" : "text-slate-400"}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
            {isAuthenticated && (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate("/profile");
                }}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                  currentPath === "/profile"
                    ? "bg-emerald-500/15 text-emerald-800 border border-emerald-500/25"
                    : "text-slate-600 hover:bg-white/60"
                }`}
              >
                <User className="w-4 h-4 text-slate-400" />
                <span>{t("nav.profile")}</span>
              </button>
            )}
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 z-10">
        {children}
      </main>

      {/* Glass Footer */}
      <footer className="border-t border-white/60 bg-white/50 backdrop-blur-xl py-4 text-slate-500 text-xs mt-auto z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TreePine className="w-4 h-4 text-emerald-600" />
            <span className="font-black text-slate-800">Eco Link</span>
            <span className="text-slate-300">•</span>
            <span>{t("common.empowering")}</span>
          </div>
          <div className="flex items-center gap-3 text-slate-400 text-[11px] font-medium">
            <span>OpenStreetMap</span>
            <span>•</span>
            <span>Leaflet</span>
            <span>•</span>
            <span>API v1</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
