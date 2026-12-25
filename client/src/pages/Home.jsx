
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { useTranslation } from "react-i18next";
import api from "../lib/api";
import EventCard from "../components/EventCard";

import {
  Navigation,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Trees,
  ArrowUpRight,
  Leaf,
  Sparkles,
  MapPin,
  Pause,
  Play,
  Sprout,
  Globe2,
  Heart,
  Recycle,
  Users,
} from "lucide-react";

import slide1 from "../assets/hero/unnamed.jpg";
import slide2 from "../assets/hero/unnamed (1).jpg";
import slide3 from "../assets/hero/unnamed (2).jpg";
import slide4 from "../assets/hero/unnamed (3).jpg";

const AUTOPLAY_DELAY = 6000;

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

const API_ORIGIN = API_BASE_URL.replace(/\/api(?:\/v\d+)?$/i, "");

const LOCAL_SLIDES = [slide1, slide2, slide3, slide4];

const DEFAULT_SLIDES = [
  {
    id: "slide-1",
    badgeEn: "COMMUNITY IN ACTION",
    badgeMy: "လူမှုအသိုင်းအဝိုင်း လှုပ်ရှားမှု",
    locationEn: "Pyin Oo Lwin",
    locationMy: "ပြင်ဦးလွင်",
    titleEn: "Grow a greener future, one tree at a time.",
    titleMy: "သစ်ပင်တစ်ပင်မှ စိမ်းလန်းသော အနာဂတ်ဆီသို့",
    metaEn: "Connect with local volunteers and take part in meaningful environmental action.",
    metaMy: "ဒေသခံစေတနာ့ဝန်ထမ်းများနှင့် ပူးပေါင်းပြီး သဘာဝပတ်ဝန်းကျင်အတွက် အကျိုးရှိသော လှုပ်ရှားမှုများတွင် ပါဝင်လိုက်ပါ။",
    image: slide1,
  },
  {
    id: "slide-2",
    badgeEn: "CLEANER COMMUNITIES",
    badgeMy: "သန့်ရှင်းသော လူမှုအသိုင်းအဝိုင်း",
    locationEn: "Inle Lake",
    locationMy: "အင်းလေးကန်",
    titleEn: "Small actions can make a lasting difference.",
    titleMy: "သေးငယ်သော လုပ်ဆောင်ချက်များက ကြီးမားသော ပြောင်းလဲမှုကို ဖန်တီးနိုင်သည်",
    metaEn: "Join cleanup activities and help protect the places we call home.",
    metaMy: "အမှိုက်သိမ်းလှုပ်ရှားမှုများတွင် ပါဝင်ပြီး ကျွန်ုပ်တို့၏ ပတ်ဝန်းကျင်ကို ကာကွယ်ကြပါစို့။",
    image: slide2,
  },
  {
    id: "slide-3",
    badgeEn: "LEARN & TAKE ACTION",
    badgeMy: "လေ့လာပြီး လက်တွေ့ပါဝင်ပါ",
    locationEn: "Yangon",
    locationMy: "ရန်ကုန်",
    titleEn: "Bring people together for a healthier planet.",
    titleMy: "ကျန်းမာသော ကမ္ဘာမြေအတွက် အတူတကွ ပူးပေါင်းကြပါစို့",
    metaEn: "Discover workshops, green projects, and opportunities near you.",
    metaMy: "သင့်အနီးအနားရှိ သင်တန်းများ၊ စိမ်းလန်းရေးစီမံကိန်းများနှင့် ပါဝင်နိုင်မည့် အခွင့်အလမ်းများကို ရှာဖွေလိုက်ပါ။",
    image: slide3,
  },
  {
    id: "slide-4",
    badgeEn: "PROTECT NATURE",
    badgeMy: "သဘာဝပတ်ဝန်းကျင်ကို ကာကွယ်ပါ",
    locationEn: "Mawlamyine",
    locationMy: "မော်လမြိုင်",
    titleEn: "Be part of the change your community needs.",
    titleMy: "သင့်လူမှုအသိုင်းအဝိုင်း လိုအပ်သော ပြောင်းလဲမှု၏ တစ်စိတ်တစ်ပိုင်း ဖြစ်လာပါ",
    metaEn: "Find an eco-action, meet your community, and make an impact.",
    metaMy: "ပတ်ဝန်းကျင်ထိန်းသိမ်းရေး လှုပ်ရှားမှုများကို ရှာဖွေပြီး လူမှုအသိုင်းအဝိုင်းနှင့်အတူ အကျိုးပြုလိုက်ပါ။",
    image: slide4,
  },
];

const resolveImageUrl = (image) => {
  if (!image) return "";

  const rawUrl =
    typeof image === "string"
      ? image
      : image.url ||
        image.imageUrl ||
        image.secure_url ||
        image.path ||
        image.filename ||
        "";

  if (typeof rawUrl !== "string") return "";

  const url = rawUrl.trim();

  if (!url) return "";

  if (/^(https?:|blob:|data:)/i.test(url)) return url;

  if (url.startsWith("//")) {
    return `${window.location.protocol}${url}`;
  }

  return `${API_ORIGIN}/${url.replace(/^\/+/, "")}`;
};

/* ===========================================
   AMBIENT BACKGROUND
=========================================== */

function AmbientBackground({ isDark }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <div
        className={`home-orb absolute -left-40 top-20 h-72 w-72 rounded-full blur-[100px] ${
          isDark ? "bg-emerald-500/10" : "bg-emerald-400/15"
        }`}
      />

      <div
        className={`home-orb home-orb-delay absolute -right-40 top-[500px] h-80 w-80 rounded-full blur-[110px] ${
          isDark ? "bg-teal-500/10" : "bg-teal-400/15"
        }`}
      />

      <div
        className={`absolute bottom-0 left-1/3 h-72 w-72 rounded-full blur-[100px] ${
          isDark ? "bg-lime-500/5" : "bg-lime-400/10"
        }`}
      />
    </div>
  );
}

/* ===========================================
   LOADING STATES
=========================================== */

function SlideSkeleton() {
  return (
    <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950">
      <div className="absolute bottom-8 left-7 right-7 space-y-4">
        <div className="h-4 w-28 rounded-full bg-white/20" />
        <div className="h-8 w-3/4 rounded-xl bg-white/20" />
        <div className="h-4 w-1/2 rounded-full bg-white/10" />
      </div>
    </div>
  );
}

function EventLoadingState({ isDark }) {
  return (
    <div
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
      aria-label="Loading upcoming events"
      aria-busy="true"
    >
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className={`overflow-hidden rounded-3xl border p-3 ${
            isDark
              ? "border-white/10 bg-slate-900/70"
              : "border-slate-200 bg-white"
          }`}
        >
          <div className="relative h-48 overflow-hidden rounded-2xl bg-slate-500/10">
            <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          </div>

          <div className="space-y-4 px-2 pb-3 pt-5">
            <div className="h-3 w-28 animate-pulse rounded-full bg-emerald-500/15" />
            <div className="h-6 w-4/5 animate-pulse rounded-lg bg-slate-500/15" />
            <div className="h-4 w-3/5 animate-pulse rounded-lg bg-slate-500/10" />
            <div className="h-10 w-full animate-pulse rounded-xl bg-slate-500/10" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ===========================================
   EMPTY EVENTS
=========================================== */

function EmptyEvents({ isDark, mutedText, navigate, isMyanmar }) {
  return (
    <div
      className={`group relative isolate overflow-hidden rounded-3xl border shadow-xl ${
        isDark
          ? "border-white/10 bg-slate-900/70"
          : "border-emerald-950/[0.07] bg-white/85"
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full border border-emerald-500/10 transition-transform duration-1000 group-hover:scale-110"
      />

      <div className="relative mx-auto flex max-w-2xl flex-col items-center px-5 py-14 text-center sm:px-8 sm:py-20">
        <div className="relative mb-7">
          <div className="absolute inset-0 scale-150 animate-pulse rounded-full bg-emerald-500/10 blur-2xl" />

          <div className="relative grid h-20 w-20 place-items-center rounded-3xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/15 to-teal-500/5 shadow-xl sm:h-24 sm:w-24">
            <Trees className="h-10 w-10 text-emerald-500" />
            <span className="absolute -right-2 -top-2 grid h-8 w-8 place-items-center rounded-xl bg-emerald-500 text-white shadow-lg">
              <Sparkles className="h-4 w-4" />
            </span>
          </div>
        </div>

        <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-[10px] font-extrabold uppercase tracking-wider text-emerald-500">
          <Leaf className="h-3.5 w-3.5" />
          More good things are growing
        </span>

        <h3 className="text-xl font-black tracking-tight sm:text-3xl">
          {isMyanmar ? (
            <>
              နောက်ထပ် Eco Action
              <span className="mt-2 block text-emerald-500">
                များ မကြာမီ ရောက်ရှိလာပါမည်။
              </span>
            </>
          ) : (
            <>
              Your next eco-action
              <span className="mt-1 block text-emerald-500">
                starts here.
              </span>
            </>
          )}
        </h3>

        <p className={`mt-4 max-w-md text-sm leading-8 ${mutedText}`}>
          {isMyanmar
            ? "လောလောဆယ်တွင် လာမည့်လှုပ်ရှားမှုများ မရှိသေးပါ။ နောက်ထပ် လှုပ်ရှားမှုအသစ်များအတွက် ပြန်လည်လာရောက်ကြည့်ရှုပါ။"
            : "There are no upcoming activities to show right now. Explore the community page and check back soon for new ways to help nature."}
        </p>

        <div className="mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          <button
            type="button"
            onClick={() => navigate("/events")}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:-translate-y-1 hover:bg-emerald-500 active:scale-95"
          >
            {isMyanmar ? "ပွဲများအားလုံး ကြည့်ရန်" : "Explore all events"}
            <ArrowUpRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => navigate("/map")}
            className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border px-6 py-3 text-sm font-bold transition hover:-translate-y-1 ${
              isDark
                ? "border-white/10 bg-white/5 text-white hover:bg-white/10"
                : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
            }`}
          >
            <Navigation className="h-4 w-4 text-emerald-500" />
            {isMyanmar ? "မြေပုံကြည့်ရန်" : "Explore map"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ===========================================
   EVENT CONTENT
=========================================== */

function ModernEventContent({
  loading,
  highlights,
  isDark,
  mutedText,
  navigate,
  isMyanmar,
}) {
  if (loading) return <EventLoadingState isDark={isDark} />;
  console.log("highlights", highlights);
  console.log("navigate", navigate);

  if (!highlights.length) {
    return (
      <EmptyEvents
        isDark={isDark}
        mutedText={mutedText}
        navigate={navigate}
        isMyanmar={isMyanmar}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 sm:gap-6">
      {highlights.map((event, index) => (
        <div
          key={event.id || event._id || index}
          className="home-event-card group relative min-w-0"
          style={{ animationDelay: `${index * 120}ms` }}
        >
          <div className="pointer-events-none absolute -inset-1 rounded-3xl bg-gradient-to-br from-emerald-500/20 via-teal-500/5 to-transparent opacity-0 blur-xl transition-opacity duration-700 group-hover:opacity-100" />

          <div
            className={`relative h-full overflow-hidden rounded-3xl border p-2.5 shadow-xl backdrop-blur-xl transition-all duration-500 group-hover:border-emerald-500/30 ${
              isDark
                ? "border-white/[0.08] bg-slate-900/75 shadow-black/20"
                : "border-emerald-950/[0.07] bg-white/90 shadow-emerald-950/[0.06]"
            }`}
          >
            <div className="overflow-hidden rounded-2xl">
              <EventCard event={event}/>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ===========================================
   HOME PAGE
=========================================== */

export default function Home() {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const { isDark } = useTheme();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const [slides, setSlides] = useState(DEFAULT_SLIDES);
  const [highlights, setHighlights] = useState([]);

  const [loading, setLoading] = useState(true);
  const [slidesLoading, setSlidesLoading] = useState(true);

  const [imageLoaded, setImageLoaded] = useState(false);
  const [useFallbackImage, setUseFallbackImage] = useState(false);

  const [isPageHidden, setIsPageHidden] = useState(
    () => typeof document !== "undefined" && document.hidden
  );

  const touchStartX = useRef(null);
  const touchStartY = useRef(null);

  const isMyanmar = i18n.language?.startsWith("my");

  /* LANGUAGE CONTENT */

  const copy = useMemo(
    () =>
      isMyanmar
        ? {
            eyebrow: "အတူတကွ စိမ်းလန်းသော အနာဂတ်ကို ဖန်တီးကြမယ်",
            titleLead: "သင့်အနီးအနားက",
            titleAccent: "Eco Action",
            titleEnd: "လှုပ်ရှားမှုများတွင် ပါဝင်လိုက်ပါ",
            description:
              "သင့်ပတ်ဝန်းကျင်ရှိ သစ်ပင်စိုက်ပျိုးခြင်း၊ အမှိုက်သိမ်းဆည်းခြင်းနှင့် သဘာဝပတ်ဝန်းကျင် ထိန်းသိမ်းရေး လှုပ်ရှားမှုများကို ရှာဖွေပါ။ စိတ်တူကိုယ်တူ လူများနှင့် ချိတ်ဆက်ပြီး သင့်အသိုင်းအဝိုင်းအတွက် အပြောင်းအလဲတစ်ခုကို စတင်ဖန်တီးလိုက်ပါ။",
            primary: "အနီးအနားရှိ လှုပ်ရှားမှုများ",
            secondary: "ပွဲများအားလုံး ကြည့်ရန်",
            impact:
              "သေးငယ်သော လုပ်ဆောင်ချက်တိုင်းက ပိုမိုစိမ်းလန်းသော အနာဂတ်ကို ဖန်တီးပေးသည်။",
            featured: "ထင်ရှားသော လူမှုလှုပ်ရှားမှု",
            upcomingEyebrow: "ပါဝင်လှုပ်ရှားရန် အခွင့်အလမ်းများ",
            upcomingTitle: "မကြာမီ ပြုလုပ်မည့် Eco Events",
            upcomingDescription:
              "သင့်အချိန်နှင့် ကိုက်ညီသော လှုပ်ရှားမှုတစ်ခုကို ရွေးချယ်ပြီး ဒီနေ့ပဲ ပါဝင်လိုက်ပါ။",
            viewAll: "အားလုံးကြည့်ရန်",
            closingEyebrow: "ပြောင်းလဲမှုက သင့်ဆီက စတင်ပါတယ်",
            closingTitle: "သဘာဝကို ကာကွယ်ဖို့",
            closingAccent: "ဒီနေ့ပဲ ပါဝင်လိုက်ပါ။",
            closingDescription:
              "သင့်ရဲ့ အချိန်နည်းနည်း၊ ကြိုးစားအားထုတ်မှုနည်းနည်းက သန့်ရှင်းပြီး ကျန်းမာတဲ့ ပတ်ဝန်းကျင်တစ်ခုကို ဖန်တီးနိုင်ပါတယ်။",
            join: "လှုပ်ရှားမှုတွင် ပါဝင်မည်",
            map: "မြေပုံကြည့်ရန်",
          }
        : {
            eyebrow: "MAKE A DIFFERENCE, TOGETHER",
            titleLead: "Discover & join",
            titleAccent: "eco-actions",
            titleEnd: "near you.",
            description:
              "Find tree-planting drives, community cleanups, recycling projects, and local environmental events around you. Meet people who care, take meaningful action, and help make your neighborhood greener.",
            primary: "Explore eco-actions",
            secondary: "Browse all events",
            impact:
              "Every small action adds up to a cleaner, healthier, greener future.",
            featured: "Featured community story",
            upcomingEyebrow: "FIND YOUR NEXT ACTION",
            upcomingTitle: "Upcoming eco-actions",
            upcomingDescription:
              "Discover local events, connect with your community, and turn good intentions into real-world impact.",
            viewAll: "View all events",
            closingEyebrow: "YOUR COMMUNITY. YOUR PLANET. YOUR IMPACT.",
            closingTitle: "A greener future",
            closingAccent: "starts with you.",
            closingDescription:
              "Whether you plant a tree, join a cleanup, or help someone recycle, your participation matters. Take the first step today.",
            join: "Find an eco-action",
            map: "Explore nearby map",
          },
    [isMyanmar]
  );

  /* THEME */

  const mutedText = isDark
    ? "text-slate-300/75"
    : "text-slate-600";

  const panelClass = isDark
    ? "border-white/10 bg-slate-900/60 shadow-black/20"
    : "border-emerald-950/[0.07] bg-white/80 shadow-emerald-950/[0.06]";

  /* CURRENT SLIDE */

  const slide = slides[currentIndex] || DEFAULT_SLIDES[0];

  const slideImageUrl = resolveImageUrl(
    slide?.image || slide?.imageUrl || slide?.photo
  );

  const slideImage =
    useFallbackImage || !slideImageUrl
      ? LOCAL_SLIDES[currentIndex % LOCAL_SLIDES.length]
      : slideImageUrl;

  const slideTitle = isMyanmar
    ? slide?.titleMy || slide?.titleEn || slide?.title
    : slide?.titleEn || slide?.titleMy || slide?.title;

  const slideMeta = isMyanmar
    ? slide?.metaMy || slide?.metaEn || slide?.description
    : slide?.metaEn || slide?.metaMy || slide?.description;

  const slideLocation = isMyanmar
    ? slide?.locationMy || slide?.locationEn || slide?.location
    : slide?.locationEn || slide?.locationMy || slide?.location;

  const slideBadge = isMyanmar
    ? slide?.badgeMy || slide?.badgeEn || "COMMUNITY ACTION"
    : slide?.badgeEn || slide?.badgeMy || "COMMUNITY ACTION";

  /* CAROUSEL */

  const goToSlide = useCallback(
    (index) => {
      if (!slides.length) return;
      setCurrentIndex((index + slides.length) % slides.length);
    },
    [slides.length]
  );

  const nextSlide = useCallback(() => {
    if (slides.length < 2) return;
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const prevSlide = useCallback(() => {
    if (slides.length < 2) return;
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  /* FETCH HERO SLIDES */

  useEffect(() => {
    let cancelled = false;

    const loadSlides = async () => {
      try {
        const response = await api.get("/hero-slides");
        const remoteSlides = response.data?.slides;

        if (!cancelled && Array.isArray(remoteSlides) && remoteSlides.length > 0) {
          setSlides(remoteSlides);
          setCurrentIndex(0);
        }
      } catch (error) {
        console.error("Failed to load hero slides:", error);
      } finally {
        if (!cancelled) setSlidesLoading(false);
      }
    };

    loadSlides();

    return () => {
      cancelled = true;
    };
  }, []);

  /* FETCH EVENTS */

  useEffect(() => {
    let cancelled = false;

    const loadHighlights = async () => {
      try {
        const response = await api.get("/events", {
          params: { status: "upcoming" },
        });

        if (!cancelled) {
          setHighlights(
            Array.isArray(response.data?.events)
              ? response.data.events.slice(0, 3)
              : []
          );
        }
      } catch (error) {
        console.error("Failed to fetch upcoming events:", error);
        if (!cancelled) setHighlights([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadHighlights();

    return () => {
      cancelled = true;
    };
  }, []);

  /* PAGE VISIBILITY */

  useEffect(() => {
    const handleVisibility = () => setIsPageHidden(document.hidden);

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const shouldPause = isPaused || isPageHidden;

  /* AUTOPLAY */

  useEffect(() => {
    if (shouldPause || slides.length < 2) return undefined;

    const timer = window.setTimeout(nextSlide, AUTOPLAY_DELAY);

    return () => window.clearTimeout(timer);
  }, [shouldPause, currentIndex, slides.length, nextSlide]);

  /* IMAGE LOADING */

  useEffect(() => {
    setImageLoaded(false);
    setUseFallbackImage(false);
  }, [currentIndex]);

  const nextImage = useMemo(() => {
    if (slides.length < 2) return "";

    const next = slides[(currentIndex + 1) % slides.length];

    return (
      resolveImageUrl(next?.image || next?.imageUrl || next?.photo) ||
      LOCAL_SLIDES[(currentIndex + 1) % LOCAL_SLIDES.length]
    );
  }, [slides, currentIndex]);

  useEffect(() => {
    if (!nextImage) return;
    const image = new Image();
    image.src = nextImage;
  }, [nextImage]);

  const handleImageError = () => {
    console.error("Hero image failed to load.");
    setImageLoaded(false);

    if (!useFallbackImage) {
      setUseFallbackImage(true);
    } else {
      setImageLoaded(true);
    }
  };

  /* TOUCH SWIPE */

  const handleTouchStart = (event) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
    touchStartY.current = event.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null || touchStartY.current === null) return;

    const deltaX = event.changedTouches[0].clientX - touchStartX.current;
    const deltaY = event.changedTouches[0].clientY - touchStartY.current;

    if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < 0) nextSlide();
      else prevSlide();
    }

    touchStartX.current = null;
    touchStartY.current = null;
  };

  /* STYLES */

  return (
    <main
      className={`home-page relative isolate min-h-screen overflow-hidden pb-12 pt-5 sm:pb-16 sm:pt-8 lg:pb-20 lg:pt-10 ${
        isDark ? "bg-transparent text-slate-100" : "bg-transparent text-slate-900"
      } ${isMyanmar ? "home-myanmar" : "home-english"}`}
    >
      <AmbientBackground isDark={isDark} />

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&family=Noto+Sans+Myanmar:wght@400;500;600;700;800;900&display=swap');

        .home-page {
          width: 100%;
          font-family: 'DM Sans', 'Noto Sans Myanmar', 'Myanmar Text', sans-serif;
          isolation: isolate;
        }

        .home-myanmar,
        .home-myanmar * {
          font-family: 'Noto Sans Myanmar', 'Myanmar Text', 'Pyidaungsu', sans-serif;
        }

        .home-myanmar {
          line-height: 1.85;
          word-break: normal;
          overflow-wrap: anywhere;
        }

        .home-myanmar h1,
        .home-myanmar h2,
        .home-myanmar h3 {
          line-height: 1.6;
          letter-spacing: 0;
        }

        .home-myanmar p {
          line-height: 2;
          letter-spacing: 0;
        }

        .home-english {
          font-family: 'DM Sans', sans-serif;
        }

        @keyframes home-rise {
          from { opacity: 0; transform: translate3d(0, 24px, 0); }
          to { opacity: 1; transform: translate3d(0, 0, 0); }
        }

        @keyframes home-image-reveal {
          from { opacity: 0; transform: scale(1.06); filter: blur(6px); }
          to { opacity: 1; transform: scale(1); filter: blur(0); }
        }

        @keyframes home-orb-float {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(18px, -20px, 0) scale(1.06); }
        }

        @keyframes home-progress {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }

        @keyframes home-pulse-ring {
          0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, .4); }
          70% { box-shadow: 0 0 0 8px rgba(16, 185, 129, 0); }
          100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
        }

        .home-reveal {
          animation: home-rise .75s cubic-bezier(.2,.75,.25,1) both;
        }

        .home-reveal-delay {
          animation: home-rise .85s .12s cubic-bezier(.2,.75,.25,1) both;
        }

        .home-slide-image {
          animation: home-image-reveal .9s ease both;
        }

        .home-orb {
          animation: home-orb-float 13s ease-in-out infinite;
        }

        .home-orb-delay {
          animation-delay: -5s;
        }

        .home-pulse-ring {
          animation: home-pulse-ring 2.4s ease-out infinite;
        }

        .home-event-card {
          animation: home-rise .7s cubic-bezier(.2,.75,.25,1) both;
          transition: transform .4s ease;
        }

        .home-event-card:hover {
          transform: translateY(-6px);
        }

        .home-page button {
          -webkit-tap-highlight-color: transparent;
        }

        .home-page button:focus-visible {
          outline: 3px solid rgba(16, 185, 129, .65);
          outline-offset: 4px;
        }

        .home-carousel-image {
          will-change: transform, opacity;
        }

        @media (max-width: 639px) {
          .home-page {
            padding-left: 0;
            padding-right: 0;
          }

          .home-event-card:hover {
            transform: none;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .home-reveal,
          .home-reveal-delay,
          .home-slide-image,
          .home-orb,
          .home-pulse-ring,
          .home-event-card {
            animation: none !important;
          }

          .home-page *,
          .home-page *::before,
          .home-page *::after {
            scroll-behavior: auto !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>

      {/* =====================================
          HERO SECTION
      ===================================== */}

      <section
        aria-labelledby="home-hero-title"
        className={`home-reveal mx-auto grid w-full max-w-[1440px] grid-cols-1 items-stretch gap-5 overflow-hidden rounded-3xl border p-4 shadow-2xl backdrop-blur-2xl sm:mx-5 sm:w-[calc(100%-2.5rem)] sm:gap-7 sm:rounded-[2rem] sm:p-6 lg:mx-auto lg:w-[calc(100%-4rem)] lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-8 lg:p-8 xl:gap-10 xl:p-10 ${panelClass}`}
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border border-emerald-400/10" />

        {/* MAIN CONTENT - COMPACT VERSION */}

        <div className="relative z-10 flex min-w-0 flex-col justify-center px-1 py-2 sm:px-2 sm:py-3 lg:px-1 lg:py-4 xl:py-5">

          <div
            className={`mb-3 inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-1.5 text-[9px] font-extrabold shadow-sm sm:mb-4 sm:px-3.5 sm:text-[10px] ${
              isDark
                ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            <span className="home-pulse-ring h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
            <Leaf className="h-3.5 w-3.5 shrink-0" />
            <span className="min-w-0">{copy.eyebrow}</span>
          </div>

          <h1
            id="home-hero-title"
            className={`max-w-xl text-[clamp(1.75rem,3.2vw,3rem)] font-black tracking-[-.035em] ${
              isMyanmar ? "leading-[1.55]" : "leading-[1.16]"
            }`}
          >
            {copy.titleLead}{" "}
            <span className="relative inline-block bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-400 bg-clip-text text-transparent">
              {copy.titleAccent}
              <svg
                aria-hidden="true"
                viewBox="0 0 220 12"
                className="absolute -bottom-2 left-0 h-2 w-full text-emerald-500/40"
                preserveAspectRatio="none"
              >
                <path
                  d="M2 9 C55 1 145 1 218 7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
            </span>{" "}
            {copy.titleEnd}
          </h1>

          <p className={`mt-3 max-w-lg text-xs sm:mt-4 sm:text-sm ${
            isMyanmar ? "leading-[1.95]" : "leading-7"
          } ${mutedText}`}>
            {copy.description}
          </p>

          {/* ACTION BUTTONS */}

          <div className="mt-5 flex w-full flex-col gap-2.5 sm:mt-6 sm:flex-row sm:flex-wrap">
            <button
              id="btn-hero-explore-eco-actions"
              type="button"
              onClick={() => navigate("/map")}
              className="group inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xl shadow-emerald-600/20 transition duration-300 hover:-translate-y-1 hover:bg-emerald-500 active:scale-[.98] sm:w-auto sm:gap-2.5 sm:px-4"
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/15">
                <Navigation className="h-3.5 w-3.5" />
              </span>

              {copy.primary}

              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
            </button>

            <button
              id="btn-hero-browse-events"
              type="button"
              onClick={() => navigate("/events")}
              className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition duration-300 hover:-translate-y-1 active:scale-[.98] sm:w-auto ${
                isDark
                  ? "border-white/15 bg-white/[0.04] text-white hover:border-emerald-400/40 hover:bg-white/[0.08]"
                  : "border-slate-200 bg-white/80 text-slate-800 shadow-sm hover:border-emerald-300 hover:bg-emerald-50"
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
              {copy.secondary}
            </button>
          </div>

          {/* IMPACT */}

          <div
            className={`mt-5 flex items-start gap-2.5 border-t pt-4 text-[11px] sm:mt-6 sm:pt-4 sm:text-xs ${
              isDark
                ? "border-white/10 text-slate-400"
                : "border-slate-200 text-slate-500"
            }`}
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-500/10 text-emerald-500">
              <Sprout className="h-4 w-4" />
            </span>

            <span className={isMyanmar ? "leading-[1.9]" : "leading-6"}>
              {copy.impact}
            </span>
          </div>

          {/* CATEGORIES */}

          <div className="mt-4 grid w-full grid-cols-3 gap-2 sm:mt-5 sm:gap-2.5">
            {[
              {
                icon: Trees,
                title: isMyanmar ? "သစ်ပင်စိုက်ပျိုး" : "Tree planting",
              },
              {
                icon: Recycle,
                title: isMyanmar ? "ပြန်လည်အသုံးပြု" : "Recycling",
              },
              {
                icon: Users,
                title: isMyanmar ? "အဖွဲ့လိုက်ပါဝင်" : "Community",
              },
            ].map(({ icon: Icon, title }) => (
              <div
                key={title}
                className={`flex min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border px-1.5 py-2.5 text-center transition duration-300 hover:-translate-y-1 sm:px-2 sm:py-3 ${
                  isDark
                    ? "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                    : "border-slate-200/80 bg-white/60 hover:bg-emerald-50"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0 text-emerald-500 sm:h-5 sm:w-5" />
                <span className={`text-[9px] font-bold sm:text-[10px] ${
                  isMyanmar ? "leading-[1.7]" : ""
                }`}>
                  {title}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* FEATURED IMAGE / CAROUSEL - UNCHANGED */}

        <div
          className="home-reveal-delay relative flex min-w-0 flex-col justify-center"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocus={() => setIsPaused(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              setIsPaused(false);
            }
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className="relative aspect-[4/3] min-h-[280px] w-full overflow-hidden rounded-2xl bg-slate-950 shadow-2xl shadow-black/25 sm:aspect-[16/10] sm:min-h-[360px] sm:rounded-3xl lg:aspect-auto lg:min-h-[540px] lg:h-full xl:min-h-[600px]">

            {slidesLoading && !imageLoaded ? (
              <SlideSkeleton />
            ) : (
              <img
                key={`${slide?.id || currentIndex}-${slideImage}`}
                src={slideImage}
                alt={slideTitle || "Environmental community activity"}
                loading="eager"
                decoding="async"
                fetchPriority="high"
                draggable="false"
                onLoad={() => setImageLoaded(true)}
                onError={handleImageError}
                className={`home-carousel-image absolute inset-0 h-full w-full object-cover ${
                  imageLoaded ? "home-slide-image" : "opacity-0"
                }`}
              />
            )}

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/25 to-slate-950/10" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/20 to-transparent" />

            <div className="absolute left-3 right-3 top-3 z-10 flex items-start justify-between gap-2 sm:left-5 sm:right-5 sm:top-5">
              <div className="shrink-0 rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs font-bold text-white shadow-lg backdrop-blur-xl">
                <span className="tabular-nums">
                  {String(currentIndex + 1).padStart(2, "0")}
                </span>
                <span className="mx-2 text-white/40">/</span>
                <span className="tabular-nums text-white/60">
                  {String(slides.length).padStart(2, "0")}
                </span>
              </div>

              <div className="flex max-w-[75%] min-w-0 items-center gap-1.5 rounded-full border border-emerald-300/25 bg-emerald-950/70 px-2.5 py-2 text-[9px] font-extrabold text-emerald-200 shadow-lg backdrop-blur-xl sm:gap-2 sm:px-3 sm:text-[10px]">
                <span className="home-pulse-ring h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span className="truncate">{slideBadge}</span>

                {slideLocation && (
                  <>
                    <span className="shrink-0 text-white/40">·</span>
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="truncate font-medium normal-case">
                      {slideLocation}
                    </span>
                  </>
                )}
              </div>
            </div>

            {slides.length > 1 && (
              <div className="absolute inset-x-2 top-1/2 z-20 flex -translate-y-1/2 justify-between sm:inset-x-5">
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Previous featured story"
                  className="grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/40 text-white shadow-xl backdrop-blur-xl transition hover:scale-110 hover:bg-emerald-500/80 sm:h-11 sm:w-11"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Next featured story"
                  className="grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/40 text-white shadow-xl backdrop-blur-xl transition hover:scale-110 hover:bg-emerald-500/80 sm:h-11 sm:w-11"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            )}

            <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-20 pt-16 sm:px-7 sm:pb-24">
              <div key={`caption-${currentIndex}`} className="home-reveal">
                <div className="mb-2 flex items-center gap-2 text-[10px] font-extrabold text-emerald-300 sm:mb-3 sm:text-xs">
                  <Sparkles className="h-4 w-4 shrink-0" />
                  {copy.featured}
                </div>

                <h2 className={`max-w-xl text-lg font-black tracking-tight text-white drop-shadow-lg sm:text-2xl lg:text-[1.8rem] ${
                  isMyanmar ? "leading-[1.65]" : "leading-snug"
                }`}>
                  {slideTitle}
                </h2>

                <p className={`mt-2 line-clamp-2 max-w-xl text-xs text-slate-200/85 sm:mt-3 sm:text-sm ${
                  isMyanmar ? "leading-[2]" : "leading-7"
                }`}>
                  {slideMeta}
                </p>
              </div>
            </div>

            <div className="absolute bottom-0 left-0 right-0 z-20 flex items-center justify-between gap-3 border-t border-white/10 bg-slate-950/50 px-4 py-3 backdrop-blur-xl sm:px-7 sm:py-4">
              <div
                className="flex min-w-0 flex-1 items-center gap-2"
                role="group"
                aria-label="Choose featured story"
              >
                {slides.map((item, index) => (
                  <button
                    key={item.id || index}
                    type="button"
                    onClick={() => goToSlide(index)}
                    aria-label={`Go to slide ${index + 1}`}
                    aria-current={index === currentIndex ? "true" : undefined}
                    className={`relative h-1.5 overflow-hidden rounded-full transition-all duration-500 ${
                      index === currentIndex
                        ? "w-10 bg-emerald-400 sm:w-11"
                        : "w-3 bg-white/35 hover:bg-white/70 sm:w-4"
                    }`}
                  >
                    {index === currentIndex && (
                      <span
                        key={`progress-${currentIndex}`}
                        className="absolute inset-0 origin-left rounded-full bg-white/80"
                        style={{
                          animation: `home-progress ${AUTOPLAY_DELAY}ms linear forwards`,
                          animationPlayState: shouldPause ? "paused" : "running",
                        }}
                      />
                    )}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setIsPaused((value) => !value)}
                aria-label={isPaused ? "Play carousel" : "Pause carousel"}
                aria-pressed={isPaused}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                {isPaused ? (
                  <Play className="h-4 w-4" />
                ) : (
                  <Pause className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* UPCOMING EVENTS - UNCHANGED */}

      <section
        aria-labelledby="upcoming-events-title"
        className="mx-auto mt-14 w-full max-w-[1440px] px-4 sm:mt-20 sm:px-6 lg:mt-24 lg:px-8"
      >
        <div className="mb-7 flex flex-col items-start justify-between gap-4 sm:mb-9 sm:flex-row sm:items-end">
          <div className="min-w-0">
            <div className="mb-3 flex items-center gap-2 text-[10px] font-extrabold text-emerald-500 sm:text-xs">
              <span className="h-px w-7 bg-emerald-500" />
              {copy.upcomingEyebrow}
            </div>

            <h2
              id="upcoming-events-title"
              className="flex items-center gap-3 text-xl font-black tracking-tight sm:text-3xl"
            >
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl sm:h-12 sm:w-12 ${
                isDark ? "bg-emerald-400/10" : "bg-emerald-50"
              }`}>
                <Trees className="h-5 w-5 text-emerald-500 sm:h-6 sm:w-6" />
              </span>
              {copy.upcomingTitle}
            </h2>

            <p className={`mt-3 text-xs sm:text-sm ${
              isMyanmar ? "leading-[2]" : ""
            } ${mutedText}`}>
              {copy.upcomingDescription}
            </p>
          </div>

          <button
            id="btn-view-all-events"
            type="button"
            onClick={() => navigate("/events")}
            className={`group inline-flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold transition hover:bg-emerald-500/10 sm:text-sm ${
              isDark ? "text-emerald-300" : "text-emerald-700"
            }`}
          >
            {copy.viewAll}
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
          </button>
        </div>

        <ModernEventContent
          loading={loading}
          highlights={highlights}
          isDark={isDark}
          mutedText={mutedText}
          navigate={navigate}
          isMyanmar={isMyanmar}
        />
      </section>

      {/* COMMUNITY CTA - UNCHANGED */}

      <section className="mx-auto mt-16 w-full max-w-[1440px] px-4 sm:mt-24 sm:px-6 lg:px-8">
        <div className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-800 to-teal-950 px-5 py-9 text-white shadow-2xl shadow-emerald-900/15 sm:rounded-[2rem] sm:px-8 sm:py-12 lg:px-12 lg:py-14">

          <div
            aria-hidden="true"
            className="home-orb pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full border border-white/10"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-12 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl"
          />

          <div className="relative z-10 grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:gap-10">
            <div className="min-w-0">
              <div className="mb-4 inline-flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2 text-[10px] font-bold text-emerald-100 sm:text-xs">
                <Heart className="h-3.5 w-3.5 shrink-0" />
                {copy.closingEyebrow}
              </div>

              <h2 className={`max-w-2xl text-2xl font-black tracking-tight sm:text-3xl lg:text-4xl ${
                isMyanmar ? "leading-[1.65]" : "leading-tight"
              }`}>
                {copy.closingTitle}
                <span className="mt-1 block text-emerald-300">
                  {copy.closingAccent}
                </span>
              </h2>

              <p className={`mt-4 max-w-xl text-sm text-emerald-50/75 sm:text-base ${
                isMyanmar ? "leading-[2.1]" : "leading-8"
              }`}>
                {copy.closingDescription}
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row md:min-w-[210px] md:flex-col">
              <button
                type="button"
                onClick={() => navigate("/events")}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-emerald-800 shadow-lg transition hover:-translate-y-1 hover:bg-emerald-50 active:scale-[.98]"
              >
                <Sprout className="h-4 w-4 shrink-0" />
                {copy.join}
                <ArrowUpRight className="h-4 w-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => navigate("/map")}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20 active:scale-[.98]"
              >
                <Globe2 className="h-4 w-4 shrink-0" />
                {copy.map}
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
