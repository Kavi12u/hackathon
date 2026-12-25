
import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";

import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "react-i18next";
import { useTheme } from "../context/ThemeContext";

import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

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
  CheckCircle2,
  ChevronDown,
  TreePine,
  House,
  Calendar,
  BookOpen,
  Menu,
  X,
  Bot,
  Leaf,
  Sun,
  Moon,
  ArrowUpRight,
  Clock,
  Sparkles,
} from "lucide-react";

const DEFAULT_AVATAR =
  "https://ui-avatars.com/api/?name=Eco+User&background=059669&color=fff";

// --------------------------------------------------
// FRAMER MOTION VARIANTS
// --------------------------------------------------

const logoContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const logoItemVariants = {
  hidden: {
    opacity: 0,
    y: 12,
    filter: "blur(5px)",
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

const dropdownVariants = {
  hidden: {
    opacity: 0,
    y: -12,
    scale: 0.96,
    filter: "blur(5px)",
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: {
      duration: 0.24,
      ease: [0.22, 1, 0.36, 1],
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    scale: 0.97,
    filter: "blur(4px)",
    transition: {
      duration: 0.16,
      ease: "easeIn",
    },
  },
};

const drawerVariants = {
  hidden: {
    opacity: 0,
    height: 0,
    y: -12,
  },
  visible: {
    opacity: 1,
    height: "auto",
    y: 0,
    transition: {
      height: {
        duration: 0.38,
        ease: [0.22, 1, 0.36, 1],
      },
      opacity: {
        duration: 0.25,
      },
      y: {
        duration: 0.3,
      },
    },
  },
  exit: {
    opacity: 0,
    height: 0,
    y: -8,
    transition: {
      duration: 0.25,
      ease: "easeInOut",
    },
  },
};

const pageVariants = {
  initial: {
    opacity: 0,
    y: 14,
    filter: "blur(4px)",
  },
  animate: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.45,
      ease: [0.22, 1, 0.36, 1],
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: {
      duration: 0.18,
    },
  },
};

export default function Layout({ children }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const {
    user,
    isAuthenticated,
    isOrg,
    isAdmin,
    logout,
  } = useAuth();

  const { isDark, toggleTheme } = useTheme();

  const shouldReduceMotion = useReducedMotion();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [showNotifs, setShowNotifs] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  const isMyanmar = i18n.language?.startsWith("my");

  // --------------------------------------------------
  // THEME
  // --------------------------------------------------

  const theme = {
    page: isDark
      ? "bg-[#071610] text-slate-100"
      : "bg-[#f6faf7] text-slate-900",

    surface: isDark
      ? "bg-[#10251b]/95 border-white/[0.08] text-slate-100"
      : "bg-white/95 border-slate-200/80 text-slate-900",

    muted: isDark ? "text-slate-400" : "text-slate-500",

    border: isDark
      ? "border-white/[0.08]"
      : "border-slate-200/80",

    hover: isDark
      ? "hover:bg-white/[0.06]"
      : "hover:bg-emerald-50",
  };

  // --------------------------------------------------
  // NAVIGATION
  // --------------------------------------------------

  const navLinks = useMemo(
    () => [
      { label: t("nav.home"), path: "/", icon: House },
      { label: t("nav.map"), path: "/map", icon: MapPin },
      { label: t("nav.events"), path: "/events", icon: Calendar },
      {
        label: t("nav.ecoKnowledge"),
        path: "/eco-knowledge",
        icon: BookOpen,
      },
      {
        label: t("nav.ecoAssistant"),
        path: "/eco-assistant",
        icon: Bot,
      },
      { label: t("nav.feed"), path: "/feed", icon: Flame },
      ...(isOrg
        ? [
            {
              label: t("nav.dashboard"),
              path: "/org",
              icon: LayoutDashboard,
            },
          ]
        : []),
      ...(isAdmin
        ? [
            {
              label: t("nav.admin"),
              path: "/admin",
              icon: ShieldCheck,
            },
          ]
        : []),
    ],
    [t, isOrg, isAdmin]
  );

  const isActiveLink = useCallback(
    (path) =>
      path === "/"
        ? pathname === "/"
        : pathname === path || pathname.startsWith(path + "/"),
    [pathname]
  );

  const navigateTo = useCallback(
    (path) => {
      setMobileMenuOpen(false);
      setShowNotifs(false);
      setShowUserMenu(false);
      navigate(path);
    },
    [navigate]
  );

  // --------------------------------------------------
  // NOTIFICATIONS
  // --------------------------------------------------

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    try {
      const res = await api.get("/notifications");

      setNotifications(res.data?.notifications || []);
      setUnreadCount(res.data?.unreadCount || 0);
    } catch (error) {
      console.warn("Notification request failed:", error);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    fetchNotifications();

    const interval = setInterval(fetchNotifications, 30000);

    return () => clearInterval(interval);
  }, [fetchNotifications, user?.id]);

  const handleNotificationClick = async (notif) => {
    try {
      if (!notif.isRead) {
        await api.patch(`/notifications/${notif.id}/read`);

        setNotifications((prev) =>
          prev.map((item) =>
            item.id === notif.id
              ? { ...item, isRead: true }
              : item
          )
        );

        setUnreadCount((prev) => Math.max(0, prev - 1));
      }

      setShowNotifs(false);

      if (notif.link) {
        navigateTo(notif.link);
      }
    } catch (error) {
      console.error("Failed to mark notification read:", error);
    }
  };

  // --------------------------------------------------
  // SCROLL
  // --------------------------------------------------

  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (ticking) return;

      window.requestAnimationFrame(() => {
        setScrolled(window.scrollY > 12);
        ticking = false;
      });

      ticking = true;
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // --------------------------------------------------
  // DROPDOWN INTERACTIONS
  // --------------------------------------------------

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (
        notifRef.current &&
        !notifRef.current.contains(event.target)
      ) {
        setShowNotifs(false);
      }

      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target)
      ) {
        setShowUserMenu(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowNotifs(false);
        setShowUserMenu(false);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setShowNotifs(false);
    setShowUserMenu(false);
  }, [pathname]);

  // Prevent background scrolling while mobile drawer is open.
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileMenuOpen]);

  // --------------------------------------------------
  // LOGOUT
  // --------------------------------------------------

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setIsLoggingOut(false);
      setShowUserMenu(false);
      navigate("/");
    }
  };

  // --------------------------------------------------
  // NAVIGATION ITEM
  // --------------------------------------------------

  const renderNavItem = (item, mobile = false) => {
    const Icon = item.icon;
    const active = isActiveLink(item.path);

    return (
      <motion.button
        key={item.path}
        id={`nav-link-${item.path.replace(/\//g, "-") || "home"}`}
        type="button"
        onClick={() => navigateTo(item.path)}
        aria-current={active ? "page" : undefined}
        whileHover={shouldReduceMotion ? undefined : {
          y: -2,
          scale: 1.025,
        }}
        whileTap={shouldReduceMotion ? undefined : {
          scale: 0.96,
        }}
        transition={{
          type: "spring",
          stiffness: 400,
          damping: 25,
        }}
        className={`
          group relative flex items-center font-bold
          transition-all duration-300 ease-out
          focus-visible:outline-none
          focus-visible:ring-2 focus-visible:ring-emerald-500
          ${
            mobile
              ? `
                w-full min-h-[48px] gap-3 px-4 py-3
                rounded-xl text-sm
                ${
                  active
                    ? isDark
                      ? "bg-emerald-400/10 text-emerald-300"
                      : "bg-emerald-50 text-emerald-800"
                    : `${theme.muted} ${theme.hover}`
                }
              `
              : `
                gap-2 px-3 py-2.5 rounded-xl
                text-[12px] whitespace-nowrap
                ${
                  active
                    ? isDark
                      ? "bg-emerald-400/10 text-emerald-300"
                      : "bg-emerald-50 text-emerald-800"
                    : `${theme.muted} ${theme.hover}`
                }
              `
          }
        `}
      >
        <motion.span
          animate={
            active && !shouldReduceMotion
              ? { scale: [1, 1.12, 1] }
              : { scale: 1 }
          }
          transition={{
            duration: 1.8,
            repeat: active ? Infinity : 0,
            repeatDelay: 1,
          }}
        >
          <Icon
            className={`
              shrink-0 transition-transform duration-300
              group-hover:scale-110
              ${mobile ? "w-[18px] h-[18px]" : "w-4 h-4"}
              ${active ? "text-emerald-500" : ""}
            `}
          />
        </motion.span>

        <span className="truncate">{item.label}</span>

        {active && mobile && (
          <motion.span
            layoutId="mobile-active-indicator"
            className="ml-auto w-2 h-2 rounded-full bg-emerald-500"
          />
        )}

        {active && !mobile && (
          <motion.span
            layoutId="desktop-active-indicator"
            className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full bg-gradient-to-r from-emerald-400 to-teal-500"
            transition={{
              type: "spring",
              stiffness: 380,
              damping: 30,
            }}
          />
        )}
      </motion.button>
    );
  };

  // --------------------------------------------------
  // LANGUAGE SWITCHER
  // --------------------------------------------------

  const languages = [
    { value: "en", label: "EN" },
    { value: "my", label: "မြန်မာ" },
  ];

  const renderLanguageSwitcher = (mobile = false) => (
    <div
      className={`
        flex items-center gap-1 p-1 rounded-xl border
        ${
          isDark
            ? "bg-white/[0.04] border-white/[0.08]"
            : "bg-slate-100/80 border-slate-200"
        }
        ${mobile ? "w-full" : ""}
      `}
    >
      {languages.map((lang) => {
        const active = i18n.language === lang.value;

        return (
          <motion.button
            key={lang.value}
            type="button"
            onClick={() => i18n.changeLanguage(lang.value)}
            aria-pressed={active}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
            className={`
              flex-1 px-3 py-2 rounded-lg
              text-[11px] font-extrabold
              transition-all duration-300
              ${
                active
                  ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md"
                  : `${theme.muted} ${theme.hover}`
              }
            `}
          >
            {lang.label}
          </motion.button>
        );
      })}
    </div>
  );

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div
      lang={isMyanmar ? "my" : "en"}
      className={`
        min-h-screen min-h-[100dvh] w-full flex flex-col
        relative overflow-x-clip font-sans
        transition-colors duration-500
        ${theme.page}
      `}
    >
      <RouteProgress />

      {/* BACKGROUND */}
      <div
        className="fixed inset-0 pointer-events-none overflow-hidden z-0"
        aria-hidden="true"
      >
        <motion.div
          className={`ambient-orb orb-one ${isDark ? "bg-emerald-500/[0.13]" : "bg-emerald-300/30"}`}
          animate={shouldReduceMotion ? undefined : {
            x: [0, 35, 0],
            y: [0, 30, 0],
            scale: [1, 1.12, 1],
          }}
          transition={{
            duration: 18,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        <motion.div
          className={`ambient-orb orb-two ${isDark ? "bg-teal-500/[0.10]" : "bg-teal-200/30"}`}
          animate={shouldReduceMotion ? undefined : {
            x: [0, -35, 0],
            y: [0, -25, 0],
            scale: [1, 1.1, 1],
          }}
          transition={{
            duration: 22,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        <motion.div
          className={`ambient-orb orb-three ${isDark ? "bg-lime-500/[0.07]" : "bg-lime-200/30"}`}
          animate={shouldReduceMotion ? undefined : {
            x: [0, 20, 0],
            y: [0, -30, 0],
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        <div className={`absolute inset-0 eco-grid ${isDark ? "opacity-[0.12]" : "opacity-[0.20]"}`} />
      </div>

      {/* NAVBAR */}
      <motion.header
        initial={shouldReduceMotion ? false : {
          opacity: 0,
          y: -20,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          duration: 0.65,
          ease: [0.22, 1, 0.36, 1],
        }}
        className={`
          sticky top-0 z-50 w-full shrink-0
          transition-all duration-300
          ${
            scrolled
              ? isDark
                ? "bg-[#0b1d14]/95 border-white/[0.08] shadow-xl shadow-black/20"
                : "bg-white/95 border-slate-200/70 shadow-lg shadow-slate-900/[0.04]"
              : isDark
                ? "bg-[#0b1d14]/75 border-white/[0.04]"
                : "bg-white/75 border-slate-200/50"
          }
          border-b backdrop-blur-2xl
        `}
      >
        <div className="max-w-[1700px] mx-auto px-3 sm:px-5 xl:px-8">
          <div className="navbar-inner flex items-center justify-between gap-3 min-h-[72px]">

            {/* BRAND */}
            <div className="flex items-center shrink-0 min-w-0">
              <motion.button
                id="nav-logo"
                type="button"
                onClick={() => navigateTo("/")}
                initial="hidden"
                animate="visible"
                variants={logoContainerVariants}
                whileHover={shouldReduceMotion ? undefined : {
                  scale: 1.025,
                }}
                whileTap={shouldReduceMotion ? undefined : {
                  scale: 0.97,
                }}
                className="group flex items-center gap-2.5 text-left"
              >
                {/* Animated Logo Icon */}
                <motion.div
                  variants={logoItemVariants}
                  className="relative shrink-0 logo-wrap"
                >
                  <motion.div
                    className="absolute inset-[-5px] rounded-2xl bg-emerald-500/30 blur-xl"
                    animate={shouldReduceMotion ? undefined : {
                      opacity: [0.25, 0.75, 0.25],
                      scale: [0.9, 1.2, 0.9],
                    }}
                    transition={{
                      duration: 3,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />

                  <motion.div
                    animate={shouldReduceMotion ? undefined : {
                      y: [0, -3, 0],
                      rotate: [0, 2, -2, 0],
                    }}
                    whileHover={{
                      rotate: -12,
                      scale: 1.12,
                    }}
                    transition={{
                      y: {
                        duration: 3,
                        repeat: Infinity,
                        ease: "easeInOut",
                      },
                      rotate: {
                        duration: 3,
                        repeat: Infinity,
                        ease: "easeInOut",
                      },
                    }}
                    className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl flex items-center justify-center text-white bg-gradient-to-br from-emerald-400 via-emerald-600 to-teal-800 shadow-lg shadow-emerald-900/20 border border-white/20"
                  >
                    <motion.div
                      animate={shouldReduceMotion ? undefined : {
                        rotate: [0, 5, -5, 0],
                      }}
                      transition={{
                        duration: 5,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                    >
                      <TreePine className="w-5 h-5 sm:w-6 sm:h-6" />
                    </motion.div>

                    <motion.span
                      className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-lime-300 border-2 border-white"
                      animate={shouldReduceMotion ? undefined : {
                        scale: [1, 1.35, 1],
                        opacity: [1, 0.7, 1],
                      }}
                      transition={{
                        duration: 2,
                        repeat: Infinity,
                      }}
                    />
                  </motion.div>
                </motion.div>

                {/* Animated Brand Title */}
                <motion.div
                  variants={logoItemVariants}
                  className="min-w-0"
                >
                  <div className={`font-black text-xl sm:text-[23px] tracking-tight leading-none whitespace-nowrap ${isDark ? "text-white" : "text-slate-900"}`}>
                    <motion.span
                      initial={shouldReduceMotion ? false : {
                        opacity: 0,
                        x: -12,
                      }}
                      animate={{
                        opacity: 1,
                        x: 0,
                      }}
                      transition={{
                        duration: 0.55,
                        delay: 0.15,
                      }}
                    >
                      Eco
                    </motion.span>

                    <motion.span
                      className="inline-block text-emerald-500"
                      initial={shouldReduceMotion ? false : {
                        opacity: 0,
                        x: 12,
                        filter: "blur(5px)",
                      }}
                      animate={{
                        opacity: 1,
                        x: 0,
                        filter: "blur(0px)",
                      }}
                      transition={{
                        duration: 0.7,
                        delay: 0.28,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      Link
                    </motion.span>

                    <motion.span
                      className="ml-1 inline-block align-top text-[7px] tracking-widest font-black text-emerald-500 border border-emerald-500/30 rounded px-1 py-0.5"
                      initial={shouldReduceMotion ? false : {
                        opacity: 0,
                        scale: 0.5,
                      }}
                      animate={{
                        opacity: 1,
                        scale: 1,
                      }}
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 15,
                        delay: 0.65,
                      }}
                    >
                      ECO
                    </motion.span>
                  </div>

                  <motion.div
                    initial={shouldReduceMotion ? false : {
                      opacity: 0,
                      y: 5,
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    transition={{
                      duration: 0.5,
                      delay: 0.55,
                    }}
                    className={`hidden sm:flex items-center gap-1.5 mt-1.5 text-[9px] uppercase tracking-[0.14em] font-extrabold ${theme.muted}`}
                  >
                    <motion.span
                      animate={shouldReduceMotion ? undefined : {
                        rotate: [0, -12, 12, 0],
                      }}
                      transition={{
                        duration: 3,
                        repeat: Infinity,
                      }}
                    >
                      <Leaf className="w-3 h-3 text-emerald-500" />
                    </motion.span>
                    Eco Action Network
                  </motion.div>
                </motion.div>
              </motion.button>
            </div>

            {/* DESKTOP NAV */}
            <nav
              aria-label="Main navigation"
              className={`
                hidden 2xl:flex items-center justify-center
                gap-0.5 p-1.5 rounded-2xl border shrink min-w-0
                ${
                  isDark
                    ? "bg-white/[0.025] border-white/[0.07]"
                    : "bg-slate-100/80 border-slate-200/70"
                }
              `}
            >
              {navLinks.map((item) => renderNavItem(item))}
            </nav>

            {/* RIGHT ACTIONS */}
            <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">

              {/* MOBILE MENU */}
              <motion.button
                id="nav-btn-hamburger"
                type="button"
                onClick={() => {
                  setMobileMenuOpen((prev) => !prev);
                  setShowNotifs(false);
                  setShowUserMenu(false);
                }}
                aria-label="Toggle navigation menu"
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-navigation"
                whileTap={shouldReduceMotion ? undefined : {
                  scale: 0.85,
                  rotate: 8,
                }}
                className={`2xl:hidden w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl border transition-all duration-300 ${theme.surface} ${theme.hover}`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={mobileMenuOpen ? "close" : "menu"}
                    initial={{
                      opacity: 0,
                      rotate: -90,
                      scale: 0.7,
                    }}
                    animate={{
                      opacity: 1,
                      rotate: 0,
                      scale: 1,
                    }}
                    exit={{
                      opacity: 0,
                      rotate: 90,
                      scale: 0.7,
                    }}
                    transition={{
                      duration: 0.18,
                    }}
                  >
                    {mobileMenuOpen ? (
                      <X className="w-5 h-5" />
                    ) : (
                      <Menu className="w-5 h-5" />
                    )}
                  </motion.span>
                </AnimatePresence>
              </motion.button>

              {/* CREATE EVENT */}
              {isOrg && (
                <motion.button
                  id="nav-btn-create-event"
                  type="button"
                  onClick={() => navigateTo("/create-event")}
                  whileHover={shouldReduceMotion ? undefined : {
                    y: -3,
                    scale: 1.03,
                  }}
                  whileTap={shouldReduceMotion ? undefined : {
                    scale: 0.96,
                  }}
                  className="hidden lg:flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-extrabold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-lg shadow-emerald-900/15 transition-all duration-300"
                >
                  <PlusCircle className="w-4 h-4" />
                  {t("nav.createEvent")}
                </motion.button>
              )}

              {/* LANGUAGE */}
              <div className="hidden sm:block">
                {renderLanguageSwitcher()}
              </div>

              {/* THEME */}
              <motion.button
                id="nav-btn-theme-toggle"
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                whileHover={shouldReduceMotion ? undefined : {
                  y: -2,
                  rotate: 8,
                }}
                whileTap={shouldReduceMotion ? undefined : {
                  scale: 0.85,
                  rotate: -15,
                }}
                className={`
                  relative overflow-hidden w-9 h-9 sm:w-10 sm:h-10
                  shrink-0 flex items-center justify-center
                  rounded-xl border transition-all duration-300
                  ${
                    isDark
                      ? "bg-amber-400/10 border-amber-300/20 text-amber-300 hover:bg-amber-400/20"
                      : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                  }
                `}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={isDark ? "sun" : "moon"}
                    initial={{
                      opacity: 0,
                      rotate: -90,
                      scale: 0.5,
                    }}
                    animate={{
                      opacity: 1,
                      rotate: 0,
                      scale: 1,
                    }}
                    exit={{
                      opacity: 0,
                      rotate: 90,
                      scale: 0.5,
                    }}
                    transition={{
                      duration: 0.25,
                    }}
                  >
                    {isDark ? (
                      <Sun className="w-4 h-4" />
                    ) : (
                      <Moon className="w-4 h-4" />
                    )}
                  </motion.span>
                </AnimatePresence>
              </motion.button>

              {/* NOTIFICATIONS */}
              {isAuthenticated && (
                <div className="relative shrink-0" ref={notifRef}>
                  <motion.button
                    id="nav-btn-notifications"
                    type="button"
                    onClick={() => {
                      setShowNotifs((prev) => !prev);
                      setShowUserMenu(false);
                      setMobileMenuOpen(false);
                    }}
                    aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
                    aria-expanded={showNotifs}
                    aria-controls="notifications-dropdown"
                    whileHover={shouldReduceMotion ? undefined : {
                      y: -2,
                    }}
                    whileTap={shouldReduceMotion ? undefined : {
                      scale: 0.9,
                    }}
                    className={`
                      relative w-9 h-9 sm:w-10 sm:h-10
                      flex items-center justify-center
                      rounded-xl border transition-all duration-300
                      ${theme.surface} ${theme.hover}
                    `}
                  >
                    <Bell className={`w-4 h-4 ${unreadCount > 0 ? "bell-ring" : ""}`} />

                    {unreadCount > 0 && (
                      <>
                        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ping-dot" />

                        <motion.span
                          key={unreadCount}
                          initial={{
                            scale: 0.5,
                            opacity: 0,
                          }}
                          animate={{
                            scale: 1,
                            opacity: 1,
                          }}
                          className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-rose-500 text-white text-[9px] font-black border-2 border-white shadow-sm"
                        >
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </motion.span>
                      </>
                    )}
                  </motion.button>

                  <AnimatePresence>
                    {showNotifs && (
                      <motion.div
                        id="notifications-dropdown"
                        role="dialog"
                        aria-label={t("nav.notifications")}
                        variants={dropdownVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        className={`
                          absolute right-0 top-full mt-3
                          w-[min(92vw,380px)]
                          max-h-[min(75dvh,520px)]
                          rounded-2xl border shadow-2xl
                          overflow-hidden
                          ${theme.surface}
                          ${isDark ? "shadow-black/40" : "shadow-slate-900/10"}
                        `}
                      >
                        <div className={`flex items-center justify-between gap-3 p-4 border-b ${theme.border}`}>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-black">
                                {t("nav.notifications")}
                              </h3>

                              <Sparkles className="w-4 h-4 text-emerald-500 sparkle-icon" />
                            </div>

                            <p className={`text-[10px] mt-1 ${theme.muted}`}>
                              {t("nav.pollsEvery")}
                            </p>
                          </div>

                          {unreadCount > 0 && (
                            <span className="shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                              {unreadCount} {t("nav.unread")}
                            </span>
                          )}
                        </div>

                        <div className="max-h-[min(55dvh,350px)] overflow-y-auto overscroll-contain">
                          {notifications.length === 0 ? (
                            <div className="py-12 px-5 flex flex-col items-center text-center">
                              <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center mb-3">
                                <Bell className="w-6 h-6 text-emerald-500" />
                              </div>

                              <p className="text-sm font-bold">
                                {t("nav.noNotifications")}
                              </p>

                              <p className={`text-[11px] mt-1 ${theme.muted}`}>
                                You're all caught up!
                              </p>
                            </div>
                          ) : (
                            notifications.map((notif, index) => (
                              <motion.button
                                key={notif.id}
                                type="button"
                                onClick={() => handleNotificationClick(notif)}
                                initial={{
                                  opacity: 0,
                                  x: 15,
                                }}
                                animate={{
                                  opacity: 1,
                                  x: 0,
                                }}
                                transition={{
                                  delay: Math.min(index * 0.04, 0.25),
                                }}
                                whileHover={{
                                  x: 3,
                                }}
                                className={`
                                  w-full flex items-start gap-3
                                  p-4 text-left border-b transition-colors
                                  ${theme.border}
                                  ${
                                    !notif.isRead
                                      ? isDark
                                        ? "bg-emerald-500/[0.07]"
                                        : "bg-emerald-50/70"
                                      : theme.hover
                                  }
                                `}
                              >
                                <div className={`
                                  w-10 h-10 rounded-xl shrink-0
                                  flex items-center justify-center
                                  ${
                                    notif.type === "approval"
                                      ? "bg-amber-500/10 text-amber-500"
                                      : notif.type === "progress"
                                        ? "bg-teal-500/10 text-teal-500"
                                        : "bg-emerald-500/10 text-emerald-500"
                                  }
                                `}>
                                  <TreePine className="w-5 h-5" />
                                </div>

                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-extrabold truncate">
                                      {notif.title}
                                    </span>

                                    {!notif.isRead && (
                                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                    )}
                                  </div>

                                  <p className={`text-[11px] mt-1 leading-relaxed line-clamp-2 ${theme.muted}`}>
                                    {notif.message}
                                  </p>

                                  <span className={`flex items-center gap-1 mt-2 text-[9px] ${theme.muted}`}>
                                    <Clock className="w-3 h-3" />

                                    {notif.createdAt
                                      ? new Date(notif.createdAt).toLocaleTimeString(
                                          [],
                                          {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                          }
                                        )
                                      : ""}
                                  </span>
                                </div>
                              </motion.button>
                            ))
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* USER PROFILE */}
              {isAuthenticated ? (
                <div className="relative shrink-0" ref={userMenuRef}>
                  <motion.button
                    id="nav-btn-user-menu"
                    type="button"
                    onClick={() => {
                      setShowUserMenu((prev) => !prev);
                      setShowNotifs(false);
                      setMobileMenuOpen(false);
                    }}
                    aria-label="User account menu"
                    aria-expanded={showUserMenu}
                    aria-controls="user-dropdown-menu"
                    whileHover={shouldReduceMotion ? undefined : {
                      y: -2,
                    }}
                    whileTap={shouldReduceMotion ? undefined : {
                      scale: 0.96,
                    }}
                    className={`
                      flex items-center gap-2
                      p-1.5 sm:pl-2 sm:pr-2.5
                      rounded-xl border shrink-0
                      transition-all duration-300
                      ${theme.surface} ${theme.hover}
                    `}
                  >
                    <div className="relative shrink-0">
                      <img
                        src={user?.avatarUrl || DEFAULT_AVATAR}
                        alt={user?.name || "User avatar"}
                        onError={(event) => {
                          event.currentTarget.onerror = null;
                          event.currentTarget.src = DEFAULT_AVATAR;
                        }}
                        className="w-8 h-8 rounded-xl object-cover border border-emerald-500/20"
                      />

                      <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
                    </div>

                    <div className="hidden sm:block text-left max-w-[110px] min-w-0">
                      <span className="block text-[11px] font-extrabold truncate">
                        {user?.name}
                      </span>

                      <span className="block text-[9px] font-bold text-emerald-500 capitalize truncate">
                        {user?.role === "organization"
                          ? user?.orgInfo?.status === "approved"
                            ? t("common.approvedOrg")
                            : t("common.pendingOrg")
                          : user?.role}
                      </span>
                    </div>

                    <motion.span
                      animate={{
                        rotate: showUserMenu ? 180 : 0,
                      }}
                      transition={{
                        duration: 0.25,
                      }}
                      className={`hidden sm:block ${theme.muted}`}
                    >
                      <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                    </motion.span>
                  </motion.button>

                  <AnimatePresence>
                    {showUserMenu && (
                      <motion.div
                        id="user-dropdown-menu"
                        role="menu"
                        variants={dropdownVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        className={`
                          absolute right-0 top-full mt-3
                          w-[min(88vw,290px)]
                          rounded-2xl border shadow-2xl
                          overflow-hidden
                          ${theme.surface}
                        `}
                      >
                        {/* Account information */}
                        <div className={`p-4 border-b ${theme.border} ${isDark ? "bg-white/[0.02]" : "bg-emerald-50/40"}`}>
                          <div className="flex items-center gap-3">
                            <img
                              src={user?.avatarUrl || DEFAULT_AVATAR}
                              alt=""
                              className="w-11 h-11 rounded-xl object-cover border border-emerald-500/20 shrink-0"
                            />

                            <div className="min-w-0">
                              <p className="text-sm font-black truncate">
                                {user?.name}
                              </p>

                              <p className={`text-[10px] truncate mt-0.5 ${theme.muted}`}>
                                {user?.email}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5 mt-3">
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[9px] font-black bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                              <CheckCircle2 className="w-3 h-3" />
                              {user?.role?.toUpperCase()}
                            </span>

                            {user?.role === "organization" && (
                              <span className={`px-2 py-1 rounded-lg text-[9px] font-black border ${
                                user?.orgInfo?.status === "approved"
                                  ? "bg-teal-500/10 text-teal-500 border-teal-500/20"
                                  : "bg-amber-500/10 text-amber-500 border-amber-500/20"
                              }`}>
                                {user?.orgInfo?.status === "approved"
                                  ? "Approved"
                                  : "Pending"}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Account actions */}
                        <div className="p-2">
                          <motion.button
                            type="button"
                            role="menuitem"
                            id="user-menu-profile"
                            onClick={() => navigateTo("/profile")}
                            whileHover={{ x: 4 }}
                            className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-xs font-bold transition-colors ${theme.hover}`}
                          >
                            <User className="w-4 h-4 text-emerald-500" />
                            {t("nav.profile")}
                            <ArrowUpRight className="w-3.5 h-3.5 ml-auto opacity-40" />
                          </motion.button>

                          {isOrg && (
                            <motion.button
                              type="button"
                              onClick={() => navigateTo("/create-event")}
                              whileHover={{ x: 4 }}
                              className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-xs font-bold transition-colors ${theme.hover}`}
                            >
                              <PlusCircle className="w-4 h-4 text-emerald-500" />
                              {t("nav.publishEvent")}
                              <ArrowUpRight className="w-3.5 h-3.5 ml-auto opacity-40" />
                            </motion.button>
                          )}
                        </div>

                        {/* Logout */}
                        <div className={`p-2 border-t ${theme.border}`}>
                          <motion.button
                            type="button"
                            id="user-menu-logout"
                            onClick={handleLogout}
                            disabled={isLoggingOut}
                            whileHover={{ x: 4 }}
                            className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 transition-colors disabled:opacity-50"
                          >
                            <LogOut className="w-4 h-4" />
                            {isLoggingOut ? "Signing out..." : t("nav.signOut")}
                          </motion.button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 shrink-0">
                  <motion.button
                    id="nav-btn-login"
                    type="button"
                    onClick={() => navigateTo("/login")}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.95 }}
                    className={`px-2.5 sm:px-4 py-2.5 rounded-xl text-[10px] sm:text-xs font-extrabold transition-all ${theme.muted} ${theme.hover}`}
                  >
                    {t("nav.login")}
                  </motion.button>

                  <motion.button
                    id="nav-btn-register"
                    type="button"
                    onClick={() => navigateTo("/register")}
                    whileHover={{ y: -2, scale: 1.03 }}
                    whileTap={{ scale: 0.95 }}
                    className="px-3 sm:px-4 py-2.5 rounded-xl text-[10px] sm:text-xs font-extrabold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-lg shadow-emerald-900/15 transition-all duration-300"
                  >
                    {t("nav.signup")}
                  </motion.button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* MOBILE / TABLET DRAWER */}
        <AnimatePresence initial={false}>
          {mobileMenuOpen && (
            <motion.div
              id="mobile-navigation"
              key="mobile-navigation"
              variants={drawerVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              aria-hidden={!mobileMenuOpen}
              className="2xl:hidden overflow-hidden"
            >
              <div className={`border-t ${theme.border} ${isDark ? "bg-[#0c2017]/98" : "bg-white/98"}`}>
                <div className="max-w-[1700px] mx-auto px-3 sm:px-5 py-4">

                  {/* Drawer header */}
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-sm font-black">
                        {t("nav.home")}
                      </p>

                      <p className={`text-[10px] mt-0.5 ${theme.muted}`}>
                        Explore EcoLink
                      </p>
                    </div>

                    <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-3 py-1.5 rounded-full">
                      ECO NETWORK
                    </span>
                  </div>

                  {/* Navigation */}
                  <nav aria-label="Mobile navigation">
                    <motion.div
                      initial="hidden"
                      animate="visible"
                      variants={{
                        hidden: {},
                        visible: {
                          transition: {
                            staggerChildren: 0.055,
                          },
                        },
                      }}
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2"
                    >
                      {navLinks.map((item) => (
                        <motion.div
                          key={item.path}
                          variants={{
                            hidden: {
                              opacity: 0,
                              x: -12,
                            },
                            visible: {
                              opacity: 1,
                              x: 0,
                              transition: {
                                duration: 0.25,
                              },
                            },
                          }}
                        >
                          {renderNavItem(item, true)}
                        </motion.div>
                      ))}
                    </motion.div>
                  </nav>

                  {/* Profile */}
                  {isAuthenticated && (
                    <motion.button
                      type="button"
                      onClick={() => navigateTo("/profile")}
                      whileHover={{ x: 4 }}
                      className={`w-full flex items-center gap-3 px-4 py-3 mt-2 rounded-xl text-sm font-bold transition-colors ${theme.muted} ${theme.hover}`}
                    >
                      <User className="w-4 h-4 text-emerald-500" />
                      {t("nav.profile")}
                      <ArrowUpRight className="w-4 h-4 ml-auto opacity-40" />
                    </motion.button>
                  )}

                  {/* Create event */}
                  {isOrg && (
                    <motion.button
                      type="button"
                      onClick={() => navigateTo("/create-event")}
                      whileTap={{ scale: 0.97 }}
                      className="lg:hidden w-full flex items-center justify-center gap-2 mt-3 px-4 py-3 rounded-xl text-xs font-extrabold text-white bg-gradient-to-r from-emerald-600 to-teal-600 shadow-lg"
                    >
                      <PlusCircle className="w-4 h-4" />
                      {t("nav.createEvent")}
                    </motion.button>
                  )}

                  {/* Mobile settings */}
                  <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 pt-4 border-t ${theme.border}`}>
                    <div>
                      <p className={`text-[10px] font-bold mb-2 ${theme.muted}`}>
                        LANGUAGE
                      </p>
                      {renderLanguageSwitcher(true)}
                    </div>

                    <div>
                      <p className={`text-[10px] font-bold mb-2 ${theme.muted}`}>
                        APPEARANCE
                      </p>

                      <motion.button
                        type="button"
                        onClick={toggleTheme}
                        whileTap={{ scale: 0.97 }}
                        className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-bold transition-all ${theme.surface} ${theme.hover}`}
                      >
                        {isDark ? (
                          <>
                            <Sun className="w-4 h-4 text-amber-400" />
                            Light mode
                          </>
                        ) : (
                          <>
                            <Moon className="w-4 h-4 text-emerald-500" />
                            Dark mode
                          </>
                        )}
                      </motion.button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      {/* MAIN CONTENT */}
      <main className="relative z-10 flex-1 w-full min-w-0 max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-8 py-4 sm:py-6 lg:py-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={pathname}
            variants={pageVariants}
            initial={shouldReduceMotion ? false : "initial"}
            animate="animate"
            exit="exit"
            className="w-full min-w-0 max-w-full"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* FOOTER */}
      <footer className={`relative z-10 mt-auto w-full border-t backdrop-blur-xl ${theme.border} ${isDark ? "bg-[#0b1d14]/90" : "bg-white/90"}`}>
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-5">

            {/* Brand */}
            <motion.button
              type="button"
              onClick={() => navigateTo("/")}
              whileHover={shouldReduceMotion ? undefined : {
                y: -3,
                scale: 1.04,
              }}
              whileTap={shouldReduceMotion ? undefined : {
                scale: 0.96,
              }}
              className="group flex items-center gap-3 shrink-0"
            >
              <motion.div
                animate={shouldReduceMotion ? undefined : {
                  y: [0, -3, 0],
                  rotate: [0, -5, 5, 0],
                }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white shadow-md"
              >
                <TreePine className="w-5 h-5" />
              </motion.div>

              <div className="text-left">
                <p className="text-sm font-black tracking-tight">
                  Eco<span className="text-emerald-500">Link</span>
                </p>

                <p className={`text-[10px] ${theme.muted}`}>
                  {t("common.empowering")}
                </p>
              </div>
            </motion.button>

            {/* Technologies */}
            <div className={`flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-[10px] font-semibold ${theme.muted}`}>
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-emerald-500" />
                OpenStreetMap
              </span>

              <span className="opacity-40">•</span>
              <span>Leaflet</span>

              <span className="opacity-40">•</span>
              <span>API v1</span>
            </div>

            {/* Status */}
            <div className={`flex items-center justify-center gap-2 text-[10px] font-bold ${theme.muted}`}>
              <span className="relative flex w-2 h-2">
                <span className="absolute inset-0 rounded-full bg-emerald-500 animate-ping opacity-50" />
                <span className="relative w-2 h-2 rounded-full bg-emerald-500" />
              </span>

              Building a greener future

              <Leaf className="w-3 h-3 text-emerald-500" />
            </div>
          </div>

          <div className={`mt-5 pt-4 border-t text-center text-[9px] ${theme.border} ${theme.muted}`}>
            © {new Date().getFullYear()} EcoLink. All rights reserved.
          </div>
        </div>
      </footer>

      {/* GLOBAL ANIMATIONS */}
      <style>{`
        @keyframes bellRing {
          0%, 100% { transform: rotate(0); }
          15% { transform: rotate(14deg); }
          30% { transform: rotate(-12deg); }
          45% { transform: rotate(10deg); }
          60% { transform: rotate(-6deg); }
          75% { transform: rotate(3deg); }
        }

        @keyframes pingSoft {
          0% {
            transform: scale(.8);
            opacity: .8;
          }
          100% {
            transform: scale(2.2);
            opacity: 0;
          }
        }

        @keyframes sparklePulse {
          0%, 100% {
            opacity: .65;
            transform: scale(.9) rotate(-10deg);
          }
          50% {
            opacity: 1;
            transform: scale(1.15) rotate(10deg);
          }
        }

        .bell-ring {
          animation: bellRing 1.5s ease-in-out infinite;
          transform-origin: top center;
        }

        .ping-dot {
          animation: pingSoft 1.6s cubic-bezier(0,0,.2,1) infinite;
        }

        .sparkle-icon {
          animation: sparklePulse 2s ease-in-out infinite;
        }

        /* Background */
        .ambient-orb {
          position: absolute;
          width: 430px;
          height: 430px;
          border-radius: 9999px;
          filter: blur(115px);
          will-change: transform;
        }

        .orb-one {
          top: -180px;
          left: -140px;
        }

        .orb-two {
          top: 30%;
          right: -180px;
        }

        .orb-three {
          bottom: -190px;
          left: 30%;
        }

        .eco-grid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(16,185,129,.055) 1px, transparent 1px),
            linear-gradient(90deg, rgba(16,185,129,.055) 1px, transparent 1px);
          background-size: 52px 52px;
          mask-image: linear-gradient(to bottom, black, transparent 75%);
        }

        /* Navbar */
        .navbar-inner {
          width: 100%;
          min-width: 0;
        }

        .navbar-inner > * {
          min-width: 0;
        }

        button {
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }

        img, svg {
          max-width: 100%;
        }

        /* Scrollbars */
        #notifications-dropdown::-webkit-scrollbar,
        #mobile-navigation::-webkit-scrollbar {
          width: 5px;
        }

        #notifications-dropdown::-webkit-scrollbar-thumb,
        #mobile-navigation::-webkit-scrollbar-thumb {
          background: rgba(16,185,129,.3);
          border-radius: 20px;
        }

        /* Myanmar typography */
        [lang="my"],
        [lang="my"] button,
        [lang="my"] p,
        [lang="my"] span,
        [lang="my"] a,
        [lang="my"] h1,
        [lang="my"] h2,
        [lang="my"] h3 {
          font-family:
            "Noto Sans Myanmar",
            "Myanmar Text",
            "Padauk",
            sans-serif;
          letter-spacing: normal;
          line-height: 1.8;
        }

        [lang="my"] button {
          line-height: 1.65;
        }

        /* Large desktop */
        @media (min-width: 1536px) {
          .navbar-inner {
            min-height: 78px;
          }
        }

        /* Tablet and smaller */
        @media (max-width: 1279px) {
          .navbar-inner {
            min-height: 68px;
            gap: 10px;
          }

          .ambient-orb {
            width: 320px;
            height: 320px;
            filter: blur(90px);
          }
        }

        /* Mobile */
        @media (max-width: 767px) {
          .navbar-inner {
            min-height: 64px;
            gap: 8px;
          }

          .ambient-orb {
            width: 230px;
            height: 230px;
            filter: blur(75px);
          }

          .orb-one {
            top: -100px;
            left: -100px;
          }

          .orb-two {
            right: -130px;
          }

          .orb-three {
            bottom: -100px;
          }

          .eco-grid {
            background-size: 36px 36px;
          }
        }

        /* Small phones */
        @media (max-width: 480px) {
          .navbar-inner {
            min-height: 62px;
            gap: 5px;
          }

          #nav-logo {
            gap: 7px;
          }

          #nav-logo .logo-wrap {
            flex-shrink: 0;
          }

          #nav-btn-theme-toggle,
          #nav-btn-notifications {
            width: 36px;
            height: 36px;
          }

          #nav-btn-hamburger {
            width: 36px;
            height: 36px;
          }

          main {
            padding-left: 10px;
            padding-right: 10px;
          }
        }

        @media (max-width: 360px) {
          .navbar-inner {
            gap: 4px;
          }

          #nav-logo .text-xl {
            font-size: 17px;
          }

          #nav-btn-theme-toggle,
          #nav-btn-notifications,
          #nav-btn-hamburger {
            width: 34px;
            height: 34px;
          }
        }

        /* Hover only on devices that support it */
        @media (hover: hover) and (pointer: fine) {
          .nav-item:hover {
            transform: translateY(-1px);
          }
        }

        /* Reduced motion */
        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </div>
  );
}
