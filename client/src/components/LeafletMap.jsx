import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Detect event category from tags/title
function getEventCategory(evt) {
  const tags = (evt.tags || []).map((t) => t.toLowerCase());
  const title = (evt.title || "").toLowerCase();
  const combined = [...tags, title].join(" ");

  if (/tree|plant|sapling|forest|reforest/.test(combined)) return "tree-planting";
  if (/clean|trash|waste|recycl|plastic|litter/.test(combined)) return "cleanup";
  if (/workshop|education|learn|train|seminar|class/.test(combined)) return "workshop";
  if (/garden|urban|farm|grow/.test(combined)) return "garden";
  return "default";
}

// Category-specific marker configs
const CATEGORY_CONFIG = {
  "tree-planting": {
    bg: "#059669",
    selectedBg: "#047857",
    shadow: "rgba(5, 150, 105, 0.4)",
    svg: `<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>`,
  },
  cleanup: {
    bg: "#0891b2",
    selectedBg: "#0e7490",
    shadow: "rgba(8, 145, 178, 0.4)",
    svg: `<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>`,
  },
  workshop: {
    bg: "#7c3aed",
    selectedBg: "#6d28d9",
    shadow: "rgba(124, 58, 237, 0.4)",
    svg: `<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>`,
  },
  garden: {
    bg: "#16a34a",
    selectedBg: "#15803d",
    shadow: "rgba(22, 163, 74, 0.4)",
    svg: `<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>`,
  },
  default: {
    bg: "#059669",
    selectedBg: "#047857",
    shadow: "rgba(5, 150, 105, 0.4)",
    svg: `<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>`,
  },
};

// Create category-specific marker icon
const createCategoryIcon = (category, isSelected = false) => {
  const config = CATEGORY_CONFIG[category] || CATEGORY_CONFIG["default"];
  return L.divIcon({
    className: `custom-pin-${category}`,
    html: `
      <div style="
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 38px;
        height: 38px;
        background: ${isSelected ? config.selectedBg : config.bg};
        color: white;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        border: 2px solid white;
        box-shadow: 0 4px 12px ${config.shadow};
        cursor: pointer;
        transition: transform 0.2s ease, background 0.2s ease;
      ">
        <svg style="transform: rotate(45deg); width: 18px; height: 18px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          ${config.svg}
        </svg>
      </div>
    `,
    iconSize: [38, 38],
    iconAnchor: [19, 38],
    popupAnchor: [0, -38],
  });
};

const createPickerIcon = () => {
  return L.divIcon({
    className: "custom-picker-pin",
    html: `
      <div style="
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 42px;
        height: 42px;
        background: #10b981;
        color: white;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        border: 3px solid #ffffff;
        box-shadow: 0 6px 16px rgba(16, 185, 129, 0.5);
      ">
        <div style="transform: rotate(45deg); width: 12px; height: 12px; background: white; border-radius: 50%;"></div>
      </div>
    `,
    iconSize: [42, 42],
    iconAnchor: [21, 42],
    popupAnchor: [0, -42],
  });
};

export default function LeafletMap({
  events = [],
  center = [21.35906, 96.16200],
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
  const mapContainerRef = useRef(null);
  const navRef = useRef(navigate);
  navRef.current = navigate;
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const pickerMarkerRef = useRef(null);
  const circleLayerRef = useRef(null);
  const markersMapRef = useRef({});
  const routeLayerRef = useRef(null);
  const [routeInfo, setRouteInfo] = useState(null);

  // Initialize Map
  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el) return;

    let resizeObserver = null;

    if (!mapInstanceRef.current) {
      const map = L.map(el, {
        center: center,
        zoom: zoom,
        zoomControl: !staticSingle,
        dragging: !staticSingle,
        scrollWheelZoom: !staticSingle,
      });

      L.tileLayer(
        "https://api.maptiler.com/maps/hybrid-v4/256/{z}/{x}/{y}@2x.jpg?key=VLoUPJpwP3gp9mfuDr0p",
        {
          attribution:
            '<a href="https://www.maptiler.com/copyright/">\u00a9 MapTiler</a> <a href="https://www.openstreetmap.org/copyright">\u00a9 OpenStreetMap contributors</a>',
          maxZoom: 19,
          tileSize: 256,
        }
      ).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      circleLayerRef.current = L.layerGroup().addTo(map);

      mapInstanceRef.current = map;

      // Recalculate size once layout has settled (fixes cropped/misaligned tiles)
      requestAnimationFrame(() => map.invalidateSize());

      // Keep map in sync whenever the container resizes (tabs, modals, window resize)
      resizeObserver = new ResizeObserver(() => {
        if (mapInstanceRef.current) mapInstanceRef.current.invalidateSize();
      });
      resizeObserver.observe(el);
    }

    return () => {
      if (resizeObserver) resizeObserver.disconnect();
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update center/zoom if center prop changes
  useEffect(() => {
    if (mapInstanceRef.current && center) {
      mapInstanceRef.current.setView(center, zoom);
    }
  }, [center?.[0], center?.[1], zoom]);

  // Smoothly fly to user location when it changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !flyToCenter) return;
    map.flyTo(flyToCenter, 16, { duration: 1.5 });
  }, [flyToCenter?.[0], flyToCenter?.[1]]);

  // Handle Interactive Click-to-Pin (Create Event)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (interactivePick) {
      const handleMapClick = (e) => {
        const { lat, lng } = e.latlng;
        if (onPick) {
          onPick({
            lat: parseFloat(lat.toFixed(5)),
            lng: parseFloat(lng.toFixed(5)),
          });
        }
      };

      map.on("click", handleMapClick);
      return () => {
        map.off("click", handleMapClick);
      };
    }
  }, [interactivePick, onPick]);

  // Render Picked Marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (pickerMarkerRef.current) {
      map.removeLayer(pickerMarkerRef.current);
      pickerMarkerRef.current = null;
    }

    if (pickedLocation && pickedLocation.lat && pickedLocation.lng) {
      const marker = L.marker([pickedLocation.lat, pickedLocation.lng], {
        icon: createPickerIcon(),
        draggable: true,
      }).addTo(map);

      marker.bindPopup("<b>Selected Event Location</b><br/>Drag or click to adjust.");

      marker.on("dragend", (e) => {
        const pos = e.target.getLatLng();
        if (onPick) {
          onPick({
            lat: parseFloat(pos.lat.toFixed(5)),
            lng: parseFloat(pos.lng.toFixed(5)),
          });
        }
      });

      pickerMarkerRef.current = marker;
    }
  }, [pickedLocation?.lat, pickedLocation?.lng]);

  // Render User Location & Search Radius Circle
  useEffect(() => {
    const map = mapInstanceRef.current;
    const circleLayer = circleLayerRef.current;
    if (!map || !circleLayer) return;

    circleLayer.clearLayers();

    if (userLocation && userLocation.lat && userLocation.lng) {
      // User location pulsing blue dot
      const userDot = L.marker([userLocation.lat, userLocation.lng], {
        icon: L.divIcon({
          className: "custom-user-dot",
          html: `
            <div style="position: relative; width: 20px; height: 20px;">
              <div style="
                position: absolute; inset: 0;
                border-radius: 50%;
                background: rgba(59, 130, 246, 0.45);
                animation: gg-user-pulse 1.8s ease-out infinite;
              "></div>
              <div style="
                position: absolute; inset: 4px;
                border-radius: 50%;
                background: #3b82f6;
                border: 2.5px solid #ffffff;
                box-shadow: 0 2px 8px rgba(37, 99, 235, 0.55);
              "></div>
            </div>
            <style>
              @keyframes gg-user-pulse {
                0% { transform: scale(1); opacity: 0.7; }
                100% { transform: scale(2.6); opacity: 0; }
              }
            </style>
          `,
          iconSize: [20, 20],
          iconAnchor: [10, 10],
          popupAnchor: [0, -12],
        }),
      }).bindPopup("<b>Your Current Location</b>");

      circleLayer.addLayer(userDot);

      // Search Radius Circle
      if (radiusKm) {
        const radiusMeters = radiusKm * 1000;
        const radiusCircle = L.circle([userLocation.lat, userLocation.lng], {
          radius: radiusMeters,
          color: "#059669",
          fillColor: "#10b981",
          fillOpacity: 0.12,
          weight: 2,
          dashArray: "4, 6",
        });
        circleLayer.addLayer(radiusCircle);
      }
    }
  }, [userLocation?.lat, userLocation?.lng, radiusKm]);

  // Render Event Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    markersLayer.clearLayers();

    if (events && events.length > 0) {
      const bounds = L.latLngBounds([]);

      events.forEach((evt) => {
        if (!evt.lat || !evt.lng) return;
        const isSelected = selectedEventId === evt.id;
        const category = getEventCategory(evt);
        const marker = L.marker([evt.lat, evt.lng], {
          icon: createCategoryIcon(category, isSelected),
        });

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
        const pct = Math.min(100, Math.round((filledQuota / quotaMax) * 100));

        const popupContent = document.createElement("div");
        popupContent.className = "p-1 font-sans";
        popupContent.innerHTML = `
          <div style="min-width: 220px; font-family: system-ui, sans-serif;">
            <div style="font-size: 11px; font-weight: 700; color: #059669; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 2px;">
              ${evt.orgName || "Eco Action"}
            </div>
            <h4 style="font-size: 14px; font-weight: 700; color: #0f172a; margin: 0 0 6px 0; line-height: 1.3;">
              ${evt.title}
            </h4>
            <div style="font-size: 12px; color: #64748b; margin-bottom: 6px;">
              📅 ${dateStr}
            </div>
            <div style="margin-bottom: 8px;">
              <div style="display: flex; justify-content: space-between; font-size: 11px; color: #475569; margin-bottom: 3px;">
                <span>Volunteers</span>
                <span style="font-weight: 600;">${filledQuota} / ${quotaMax} (${pct}%)</span>
              </div>
              <div style="width: 100%; height: 6px; background: #e2e8f0; border-radius: 999px; overflow: hidden;">
                <div style="width: ${pct}%; height: 100%; background: ${pct >= 100 ? "#ef4444" : "#10b981"};"></div>
              </div>
            </div>
            <button id="popup-link-${evt.id}" style="
              display: inline-block;
              width: 100%;
              text-align: center;
              padding: 6px 12px;
              background: #059669;
              color: white;
              font-size: 12px;
              font-weight: 600;
              border-radius: 6px;
              border: none;
              cursor: pointer;
              box-shadow: 0 2px 4px rgba(5,150,105,0.2);
            ">
              View Event Details &rarr;
            </button>
            <button id="popup-route-${evt.id}" style="
              display: block;
              width: 100%;
              text-align: center;
              padding: 6px 12px;
              background: #0891b2;
              color: white;
              font-size: 12px;
              font-weight: 600;
              border-radius: 6px;
              border: none;
              cursor: pointer;
              margin-top: 6px;
              box-shadow: 0 2px 4px rgba(8,145,178,0.2);
            ">
              Draw Route
            </button>
          </div>
        `;

        // Handle click in popup
        popupContent.querySelector(`#popup-link-${evt.id}`)?.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          navRef.current(`/events/${evt.id}`);
        });

        // Handle draw route click
        popupContent.querySelector(`#popup-route-${evt.id}`)?.addEventListener("click", async (e) => {
          e.preventDefault();
          e.stopPropagation();
          const map = mapInstanceRef.current;
          if (!map) return;

          if (!userLocation) {
            setRouteInfo({ error: true });
            setTimeout(() => setRouteInfo(null), 3000);
            return;
          }

          const from = `${userLocation.lng},${userLocation.lat}`;
          const to = `${evt.lng},${evt.lat}`;

          try {
            const res = await fetch(
              `https://router.project-osrm.org/route/v1/driving/${from};${to}?overview=full&geometries=geojson`
            );
            const data = await res.json();

            if (data.routes && data.routes.length > 0) {
              const route = data.routes[0];
              const coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
              const distKm = (route.distance / 1000).toFixed(1);
              const durMin = Math.ceil(route.duration / 60);

              if (routeLayerRef.current) map.removeLayer(routeLayerRef.current);

              routeLayerRef.current = L.polyline(coords, {
                color: "#059669",
                weight: 4,
                opacity: 0.8,
                dashArray: "8, 8",
              }).addTo(map);

              map.fitBounds(routeLayerRef.current.getBounds(), { padding: [40, 40] });
              setRouteInfo({ distKm, durMin, error: false });
            }
          } catch (err) {
            console.error("Route fetch failed:", err);
          }
        });

        marker.bindPopup(popupContent);
        marker.on("click", () => {
          if (onEventClick) onEventClick(evt.id);
        });

        markersMapRef.current[evt.id] = marker;
        markersLayer.addLayer(marker);
        bounds.extend([evt.lat, evt.lng]);
      });

      // If multiple events and not picking, fit bounds gently
      // (skip when user location is active so flyTo keeps control of the view)
      if (!interactivePick && !pickedLocation && !userLocation && events.length > 1 && !staticSingle) {
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
      }
    }
  }, [events, selectedEventId, userLocation?.lat, userLocation?.lng]);

  // Open popup for selected event
  useEffect(() => {
    if (!selectedEventId) return;
    const marker = markersMapRef.current[selectedEventId];
    if (!marker) return;
    const map = mapInstanceRef.current;
    if (!map) return;
    map.flyTo(marker.getLatLng(), 16, { duration: 1.5 });
    setTimeout(() => marker.openPopup(), 1600);
  }, [selectedEventId]);

  // Cleanup route on unmount
  useEffect(() => {
    return () => {
      if (routeLayerRef.current && mapInstanceRef.current) {
        mapInstanceRef.current.removeLayer(routeLayerRef.current);
      }
    };
  }, []);

  return (
    <div className="relative">
      <div
        ref={mapContainerRef}
        id="greenpulse-map"
        className="w-full rounded-2xl overflow-hidden border border-emerald-900/10 shadow-sm relative z-0"
        style={{ height }}
      />
      {/* Route Info Overlay */}
      {routeInfo && (
        <div className={`absolute top-4 right-4 z-10 px-3 py-2 rounded-xl shadow-lg backdrop-blur-md ${
          routeInfo.error
            ? "bg-amber-50/95 border border-amber-400/50"
            : "bg-white/90 border border-emerald-500/30"
        }`}>
          {routeInfo.error ? (
            <span className="text-[11px] font-bold text-amber-800">Enable location to draw route</span>
          ) : (
            <div className="text-[11px] font-bold text-slate-800 flex items-center gap-3">
              <span>🚗 {routeInfo.distKm} km</span>
              <span>⏱️ {routeInfo.durMin} min</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
