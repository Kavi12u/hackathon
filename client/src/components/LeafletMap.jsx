
import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Detect event category
function getEventCategory(evt) {
  const tags = (evt.tags || []).map((t) => String(t).toLowerCase());
  const title = (evt.title || "").toLowerCase();
  const combined = [...tags, title].join(" ");

  if (/tree|plant|sapling|forest|reforest/.test(combined))
    return "tree-planting";
  if (/clean|trash|waste|recycl|plastic|litter/.test(combined))
    return "cleanup";
  if (/workshop|education|learn|train|seminar|class/.test(combined))
    return "workshop";
  if (/garden|urban|farm|grow/.test(combined))
    return "garden";

  return "default";
}

const CATEGORY_CONFIG = {
  "tree-planting": {
    bg: "#d20532",
    selectedBg: "#d20532",
    shadow: "rgba(5, 150, 105, 0.4)",
  },
  cleanup: {
    bg: "#0891b2",
    selectedBg: "#0e7490",
    shadow: "rgba(8, 145, 178, 0.4)",
  },
  workshop: {
    bg: "#7c3aed",
    selectedBg: "#6d28d9",
    shadow: "rgba(124, 58, 237, 0.4)",
  },
  garden: {
    bg: "#d20532",
    selectedBg: "#d20532",
    shadow: "rgba(22, 163, 74, 0.4)",
  },
  default: {
    bg: "#d20532",
    selectedBg: "#d20532",
    shadow: "rgba(5, 150, 105, 0.4)",
  },
};

const markerSvg = `
  <path
    d="M12 22s8-7.2 8-13a8 8 0 1 0-16 0c0 5.8 8 13 8 13Z"
    fill="currentColor"
    stroke="white"
    stroke-width="1.5"
    stroke-linejoin="round"
  />
  <circle cx="12" cy="9" r="3" fill="white"/>
`;

const createCategoryIcon = (category, isSelected = false) => {
  const config = CATEGORY_CONFIG[category] || CATEGORY_CONFIG.default;

  return L.divIcon({
    className: `custom-pin-${category} ${isSelected ? "selected-event-pin" : ""}`,
    html: `
      <div class="event-pin-wrapper">
        ${isSelected ? `<div class="event-pin-selected-ring"></div>` : ""}
        <div class="event-pin-shell" style="
          background: ${isSelected ? config.selectedBg : config.bg};
          box-shadow: 0 5px 14px ${config.shadow};
        ">
          <svg class="event-pin-icon" viewBox="0 0 24 24">
            ${markerSvg}
          </svg>
        </div>
      </div>
    `,
    iconSize: [48, 54],
    iconAnchor: [24, 48],
    popupAnchor: [0, -48],
  });
};

const createPickerIcon = () =>
  L.divIcon({
    className: "custom-picker-pin",
    html: `
      <div class="picker-pin-wrapper">
        <div class="picker-pin-pulse"></div>
        <div class="picker-pin-pulse picker-pin-pulse-delayed"></div>
        <div class="picker-pin-shell">
          <div class="picker-pin-center">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M12 2.5L21 21L12 16.5L3 21L12 2.5Z"
                fill="#ffffff" stroke="#ffffff" stroke-width="1.2"
                stroke-linejoin="round"/>
            </svg>
          </div>
        </div>
      </div>
    `,
    iconSize: [54, 54],
    iconAnchor: [27, 27],
  });

const createUserLocationIcon = () =>
  L.divIcon({
    className: "custom-user-dot",
    html: `
      <div class="gps-location-wrapper">
        <div class="gps-accuracy-circle"></div>
        <div class="gps-pulse gps-pulse-one"></div>
        <div class="gps-pulse gps-pulse-two"></div>
        <div class="gps-pulse gps-pulse-three"></div>
        <div class="gps-direction">
          <div class="gps-direction-inner"></div>
        </div>
        <div class="gps-location-dot">
          <div class="gps-location-center"></div>
        </div>
      </div>
    `,
    iconSize: [72, 72],
    iconAnchor: [36, 36],
  });

// Get current location from browser GPS
function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Your browser does not support GPS location."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        let message = "Unable to get your current location.";

        if (error.code === 1) {
          message = "Location permission denied. Please allow location access.";
        } else if (error.code === 2) {
          message = "Your current location is unavailable.";
        } else if (error.code === 3) {
          message = "Location request timed out. Please try again.";
        }

        reject(new Error(message));
      },
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0,
      }
    );
  });
}

export default function LeafletMap({
  events = [],
  center = [21.35906, 96.162],
  zoom = 12,
  interactivePick = false,
  pickedLocation = null,
  onPick = null,
  userLocation = null,
  radiusKm = null,
  height = "420px",
  selectedEventId = null,
  onEventClick = null,
  staticSingle = false,
  flyToCenter = null,
}) {
  const navigate = useNavigate();
  const { isDark } = useTheme();

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const circleLayerRef = useRef(null);
  const pickerMarkerRef = useRef(null);
  const markersMapRef = useRef({});
  const routeLayerRef = useRef(null);

  const [routeInfo, setRouteInfo] = useState(null);
  const [isRouting, setIsRouting] = useState(false);

  // Initialize map
  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el || mapInstanceRef.current) return;

    const map = L.map(el, {
      center,
      zoom,
      zoomControl: !staticSingle,
      dragging: !staticSingle,
      scrollWheelZoom: !staticSingle,
    });

    L.tileLayer(
      "https://api.maptiler.com/maps/hybrid-v4/256/{z}/{x}/{y}@2x.jpg?key=VLoUPJpwP3gp9mfuDr0p",
      {
        attribution:
          '<a href="https://www.maptiler.com/copyright/">© MapTiler</a> <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>',
        maxZoom: 19,
        tileSize: 256,
      }
    ).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    circleLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });

    resizeObserver.observe(el);
    requestAnimationFrame(() => map.invalidateSize());

    return () => {
      resizeObserver.disconnect();

      if (routeLayerRef.current) {
        map.removeLayer(routeLayerRef.current);
        routeLayerRef.current = null;
      }

      map.remove();
      mapInstanceRef.current = null;
      markersMapRef.current = {};
    };
  }, []);

  // Update map center
  useEffect(() => {
    const map = mapInstanceRef.current;

    if (map && center) {
      map.setView(center, zoom);
    }
  }, [center?.[0], center?.[1], zoom]);

  // Fly to location
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !flyToCenter) return;

    map.flyTo(flyToCenter, 16, {
      duration: 1.5,
      easeLinearity: 0.25,
    });
  }, [flyToCenter?.[0], flyToCenter?.[1]]);

  // Interactive map picker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !interactivePick) return;

    const handleMapClick = (e) => {
      onPick?.({
        lat: Number(e.latlng.lat.toFixed(5)),
        lng: Number(e.latlng.lng.toFixed(5)),
      });
    };

    map.on("click", handleMapClick);

    return () => map.off("click", handleMapClick);
  }, [interactivePick, onPick]);

  // Picked location marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (pickerMarkerRef.current) {
      map.removeLayer(pickerMarkerRef.current);
      pickerMarkerRef.current = null;
    }

    if (pickedLocation?.lat != null && pickedLocation?.lng != null) {
      const marker = L.marker(
        [pickedLocation.lat, pickedLocation.lng],
        {
          icon: createPickerIcon(),
          draggable: true,
        }
      ).addTo(map);

      marker.bindPopup(
        "<b>Selected Event Location</b><br/>Drag or click to adjust."
      );

      marker.on("dragend", (e) => {
        const pos = e.target.getLatLng();

        onPick?.({
          lat: Number(pos.lat.toFixed(5)),
          lng: Number(pos.lng.toFixed(5)),
        });
      });

      pickerMarkerRef.current = marker;
    }
  }, [pickedLocation?.lat, pickedLocation?.lng]);

  // User location and radius
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = circleLayerRef.current;

    if (!map || !layer) return;

    layer.clearLayers();

    if (userLocation?.lat != null && userLocation?.lng != null) {
      L.marker([userLocation.lat, userLocation.lng], {
        icon: createUserLocationIcon(),
        zIndexOffset: 1000,
      })
        .bindPopup("<b>Your Current Location</b>")
        .addTo(layer);

      if (radiusKm) {
        L.circle([userLocation.lat, userLocation.lng], {
          radius: radiusKm * 1000,
          color: "#EA4335",
          fillColor: "#EA4335",
          fillOpacity: 0.09,
          weight: 2,
          opacity: 0.65,
          dashArray: "5, 8",
        }).addTo(layer);
      }
    }
  }, [userLocation?.lat, userLocation?.lng, radiusKm]);

  // Remove old route
  const clearRoute = () => {
    const map = mapInstanceRef.current;

    if (map && routeLayerRef.current) {
      map.removeLayer(routeLayerRef.current);
      routeLayerRef.current = null;
    }

    setRouteInfo(null);
  };

  // Draw route using current GPS location
  const handleDrawRoute = async (evt) => {
    const map = mapInstanceRef.current;

    if (!map || isRouting) return;

    const destinationLat = Number(evt.lat);
    const destinationLng = Number(evt.lng);

    if (
      !Number.isFinite(destinationLat) ||
      !Number.isFinite(destinationLng)
    ) {
      setRouteInfo({
        error: true,
        message: "Invalid event coordinates.",
      });
      return;
    }

    setIsRouting(true);
    setRouteInfo({
      loading: true,
      message: "Getting your location...",
    });

    try {
      const origin =
        userLocation?.lat != null && userLocation?.lng != null
          ? {
              lat: Number(userLocation.lat),
              lng: Number(userLocation.lng),
            }
          : await getCurrentPosition();

      if (
        !Number.isFinite(origin.lat) ||
        !Number.isFinite(origin.lng)
      ) {
        throw new Error("Invalid current location coordinates.");
      }

      setRouteInfo({
        loading: true,
        message: "Calculating route...",
      });

      const from = `${origin.lng},${origin.lat}`;
      const to = `${destinationLng},${destinationLat}`;

      const response = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${from};${to}?overview=full&geometries=geojson`,
        {
          signal: AbortSignal.timeout(20000),
        }
      );

      if (!response.ok) {
        throw new Error(`Routing service error: ${response.status}`);
      }

      const data = await response.json();

      if (data.code !== "Ok" || !data.routes?.length) {
        throw new Error("No driving route found for this event.");
      }

      const route = data.routes[0];

      const coords = route.geometry.coordinates.map(([lng, lat]) => [
        lat,
        lng,
      ]);

      if (routeLayerRef.current) {
        map.removeLayer(routeLayerRef.current);
        routeLayerRef.current = null;
      }

      const routeLine = L.polyline(coords, {
        color: "#059669",
        weight: 6,
        opacity: 0.9,
        lineCap: "round",
        lineJoin: "round",
      });

      const startMarker = L.circleMarker(
        [origin.lat, origin.lng],
        {
          radius: 7,
          color: "#ffffff",
          weight: 3,
          fillColor: "#059669",
          fillOpacity: 1,
        }
      );

      const endMarker = L.circleMarker(
        [destinationLat, destinationLng],
        {
          radius: 7,
          color: "#ffffff",
          weight: 3,
          fillColor: "#0891b2",
          fillOpacity: 1,
        }
      );

      const routeGroup = L.featureGroup([
        routeLine,
        startMarker,
        endMarker,
      ]).addTo(map);

      routeLayerRef.current = routeGroup;

      map.fitBounds(routeGroup.getBounds(), {
        padding: [60, 60],
        maxZoom: 16,
      });

      setRouteInfo({
        distKm: (route.distance / 1000).toFixed(1),
        durMin: Math.ceil(route.duration / 60),
        error: false,
      });
    } catch (error) {
      console.error("Route fetch failed:", error);

      setRouteInfo({
        error: true,
        message:
          error.message || "Unable to calculate route. Please try again.",
      });
    } finally {
      setIsRouting(false);
    }
  };

  // Render event markers and popups
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;

    if (!map || !markersLayer) return;

    markersLayer.clearLayers();
    markersMapRef.current = {};

    const bounds = L.latLngBounds([]);

    events.forEach((evt) => {
      if (
        evt.lat == null ||
        evt.lng == null ||
        !Number.isFinite(Number(evt.lat)) ||
        !Number.isFinite(Number(evt.lng))
      ) {
        return;
      }

      // Support both MongoDB _id and regular id
      const eventId = evt.id ?? evt._id;

      if (eventId == null) {
        console.warn("Event has no ID:", evt);
        return;
      }

      const eventIdString = String(eventId);
      const isSelected = String(selectedEventId) === eventIdString;

      const marker = L.marker(
        [Number(evt.lat), Number(evt.lng)],
        {
          icon: createCategoryIcon(getEventCategory(evt), isSelected),
          riseOnHover: true,
          zIndexOffset: isSelected ? 1000 : 0,
        }
      );

      const dateStr = evt.targetDate
        ? new Date(evt.targetDate).toLocaleDateString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })
        : "TBD";

      const filledQuota = evt.participantCount ?? 0;
      const quotaMax = evt.quota || 20;
      const pct = Math.min(
        100,
        Math.round((filledQuota / quotaMax) * 100)
      );

      // Build popup safely
      const popupContent = document.createElement("div");
      popupContent.style.minWidth = "220px";
      popupContent.style.fontFamily = "system-ui, sans-serif";

      const org = document.createElement("div");
      org.textContent = evt.orgName || "Eco Action";
      org.style.cssText =
        "font-size:11px;font-weight:700;color:#059669;text-transform:uppercase;margin-bottom:3px;";

      const title = document.createElement("h4");
      title.textContent = evt.title || "Untitled Event";
      title.style.cssText =
        "font-size:14px;font-weight:700;color:#0f172a;margin:0 0 6px;";

      const date = document.createElement("div");
      date.textContent = `📅 ${dateStr}`;
      date.style.cssText =
        "font-size:12px;color:#64748b;margin-bottom:7px;";

      const quota = document.createElement("div");
      quota.style.cssText =
        "font-size:11px;color:#475569;margin-bottom:8px;";
      quota.textContent =
        `Volunteers: ${filledQuota} / ${quotaMax} (${pct}%)`;

      const progress = document.createElement("div");
      progress.style.cssText =
        "height:6px;background:#e2e8f0;border-radius:999px;overflow:hidden;";

      const progressBar = document.createElement("div");
      progressBar.style.cssText =
        `width:${pct}%;height:100%;background:${pct >= 100 ? "#ef4444" : "#10b981"};`;

      progress.appendChild(progressBar);

      // View Event Details - native browser navigation
      const detailsLink = document.createElement("a");
      detailsLink.href = `/events/${encodeURIComponent(eventIdString)}`;
      detailsLink.textContent = "View Event Details →";
      detailsLink.setAttribute("role", "button");
      detailsLink.style.cssText =
        "display:block;width:100%;box-sizing:border-box;text-align:center;padding:8px 12px;background:#059669;color:white;font-size:12px;font-weight:600;border-radius:6px;border:0;cursor:pointer;margin-top:9px;text-decoration:none;";

      // Prevent Leaflet map click from swallowing the link click
      L.DomEvent.disableClickPropagation(detailsLink);
      L.DomEvent.disableScrollPropagation(detailsLink);

      detailsLink.addEventListener("click", (e) => {
        e.stopPropagation();
      });

      // Draw Route
      const routeButton = document.createElement("button");
      routeButton.type = "button";
      routeButton.textContent = isRouting
        ? "Calculating..."
        : "Draw Route";

      routeButton.style.cssText =
        "display:block;width:100%;padding:8px 12px;background:#0891b2;color:white;font-size:12px;font-weight:600;border-radius:6px;border:0;cursor:pointer;margin-top:6px;";

      routeButton.disabled = isRouting;

      routeButton.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();

        handleDrawRoute(evt);
      });

      popupContent.append(
        org,
        title,
        date,
        quota,
        progress,
        detailsLink,
        routeButton
      );

      marker.bindPopup(popupContent, {
        autoPan: true,
        closeButton: true,
      });

      marker.on("click", () => {
        onEventClick?.(eventId);
      });

      markersMapRef.current[eventIdString] = marker;
      markersLayer.addLayer(marker);

      bounds.extend([Number(evt.lat), Number(evt.lng)]);
    });

    if (
      !interactivePick &&
      !pickedLocation &&
      !userLocation &&
      events.length > 1 &&
      !staticSingle &&
      bounds.isValid()
    ) {
      map.fitBounds(bounds, {
        padding: [40, 40],
        maxZoom: 15,
      });
    }
  }, [
    events,
    selectedEventId,
    userLocation?.lat,
    userLocation?.lng,
    isRouting,
    navigate,
    onEventClick,
  ]);

  // Open selected event popup
  useEffect(() => {
    if (selectedEventId == null) return;

    const map = mapInstanceRef.current;
    const marker = markersMapRef.current[String(selectedEventId)];

    if (!map || !marker) return;

    map.flyTo(marker.getLatLng(), 16, {
      duration: 1.5,
    });

    const timer = setTimeout(() => {
      marker.openPopup();
    }, 1600);

    return () => clearTimeout(timer);
  }, [selectedEventId, events]);

  // Clear route when component unmounts
  useEffect(() => {
    return () => {
      const map = mapInstanceRef.current;

      if (map && routeLayerRef.current) {
        map.removeLayer(routeLayerRef.current);
        routeLayerRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative">
      <style>{`
        .custom-user-dot,
        .custom-picker-pin,
        [class*="custom-pin-"] {
          background: transparent !important;
          border: none !important;
        }

        .gps-location-wrapper {
          position:relative;width:72px;height:72px;
          display:flex;align-items:center;justify-content:center;
        }

        .gps-accuracy-circle {
          position:absolute;width:62px;height:62px;
          border-radius:50%;background:rgba(234,67,53,.13);
          border:1px solid rgba(234,67,53,.3);
          animation:gpsAccuracy 3s ease-in-out infinite;
        }

        .gps-pulse {
          position:absolute;width:24px;height:24px;
          border-radius:50%;background:rgba(234,67,53,.35);
          animation:gpsPulse 2.2s ease-out infinite;
        }

        .gps-pulse-two {animation-delay:.75s}
        .gps-pulse-three {animation-delay:1.5s}

        .gps-direction {
          position:absolute;top:7px;left:50%;
          transform:translateX(-50%);
          border-left:11px solid transparent;
          border-right:11px solid transparent;
          border-bottom:22px solid rgba(234,67,53,.7);
          z-index:2;
        }

        .gps-direction-inner {
          position:absolute;top:6px;left:-6px;
          border-left:6px solid transparent;
          border-right:6px solid transparent;
          border-bottom:12px solid #EA4335;
        }

        .gps-location-dot {
          position:relative;width:24px;height:24px;
          border-radius:50%;background:#EA4335;
          border:3px solid white;z-index:3;
          animation:gpsDotFloat 2.5s ease-in-out infinite;
        }

        .gps-location-center {
          position:absolute;width:6px;height:6px;
          border-radius:50%;background:white;
          top:50%;left:50%;transform:translate(-50%,-50%);
        }

        @keyframes gpsPulse {
          0% {transform:scale(.7);opacity:.8}
          100% {transform:scale(3.5);opacity:0}
        }

        @keyframes gpsAccuracy {
          0%,100% {transform:scale(.94);opacity:.55}
          50% {transform:scale(1.1);opacity:1}
        }

        @keyframes gpsDotFloat {
          0%,100% {transform:translateY(0) scale(1)}
          50% {transform:translateY(-3px) scale(1.12)}
        }

        .event-pin-wrapper {
          position:relative;width:48px;height:54px;
          display:flex;align-items:center;justify-content:center;
          animation:eventPinEnter .65s ease both;
          transform-origin:center bottom;
        }

        .event-pin-shell {
          position:relative;width:38px;height:38px;
          border-radius:50% 50% 50% 0;
          transform:rotate(-45deg);
          border:2.5px solid white;
          display:flex;align-items:center;justify-content:center;
          color:white;z-index:2;
        }

        .event-pin-icon {
          width:18px;height:18px;transform:rotate(45deg);
        }

        .selected-event-pin .event-pin-shell {
          filter:brightness(1.12);
          box-shadow:0 0 0 4px rgba(255,255,255,.85),
            0 0 0 8px rgba(16,185,129,.3),
            0 8px 22px rgba(5,150,105,.45)!important;
        }

        .event-pin-selected-ring {
          position:absolute;width:48px;height:48px;
          border-radius:50%;border:2px solid rgba(16,185,129,.6);
          animation:selectedPinPulse 1.8s ease-out infinite;
        }

        @keyframes eventPinEnter {
          0% {opacity:0;transform:translateY(-18px) scale(.45)}
          65% {opacity:1;transform:translateY(3px) scale(1.08)}
          100% {opacity:1;transform:translateY(0) scale(1)}
        }

        @keyframes selectedPinPulse {
          0% {transform:scale(.8);opacity:.85}
          100% {transform:scale(1.8);opacity:0}
        }

        .picker-pin-wrapper {
          position:relative;width:54px;height:54px;
          display:flex;align-items:center;justify-content:center;
        }

        .picker-pin-pulse {
          position:absolute;width:46px;height:46px;
          border-radius:50%;background:rgba(234,67,53,.25);
          animation:gpsPulse 1.8s ease-out infinite;
        }

        .picker-pin-pulse-delayed {animation-delay:.9s}

        .picker-pin-shell {
          position:relative;width:42px;height:42px;
          border-radius:50% 50% 50% 0;transform:rotate(-45deg);
          background:#EA4335;border:3px solid white;
          display:flex;align-items:center;justify-content:center;
          z-index:2;
        }

        .picker-pin-center {
          width:19px;height:19px;transform:rotate(45deg);
        }

        .picker-pin-center svg {width:100%;height:100%}

        @media (prefers-reduced-motion:reduce) {
          .gps-accuracy-circle,.gps-pulse,.gps-location-dot,
          .event-pin-wrapper,.event-pin-selected-ring,
          .picker-pin-pulse {animation:none!important}
        }
      `}</style>

      <motion.div
        ref={mapContainerRef}
        id="greenpulse-map"
        initial={{ opacity: 0, scale: 0.985, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{
          duration: 0.65,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="w-full rounded-2xl overflow-hidden border border-white/20 shadow-sm relative z-0"
        style={{ height }}
      />

      <AnimatePresence mode="wait">
        {routeInfo && (
          <motion.div
            key={
              routeInfo.error
                ? "route-error"
                : routeInfo.loading
                ? "route-loading"
                : "route-info"
            }
            initial={{ opacity: 0, y: -12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            className={`absolute top-4 right-4 z-[1000] max-w-[calc(100%-2rem)] px-4 py-3 rounded-xl shadow-lg backdrop-blur-md border ${
              isDark
                ? "bg-slate-950/90 border-white/20 text-white"
                : "bg-white/95 border-emerald-200 text-slate-800"
            }`}
          >
            {routeInfo.loading ? (
              <span className="text-xs font-bold">
                {routeInfo.message || "Calculating route..."}
              </span>
            ) : routeInfo.error ? (
              <div className="flex items-center gap-2 text-xs font-bold text-amber-500">
                <span>{routeInfo.message || "Unable to draw route."}</span>
                <button
                  onClick={() => setRouteInfo(null)}
                  aria-label="Dismiss"
                >
                  ×
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                <span>🚗 {routeInfo.distKm} km</span>
                <span>⏱️ {routeInfo.durMin} min</span>
                <button
                  onClick={clearRoute}
                  className="text-emerald-500 hover:text-emerald-400"
                >
                  Clear Route ×
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
