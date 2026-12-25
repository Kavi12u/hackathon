import React, { useState, useRef, useEffect } from "react";
import { Search, MapPin, X, Loader2 } from "lucide-react";

export default function LocationSearch({ onSelect, placeholder = "Search Location / Address" }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);
  const debounceTimer = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const searchNominatim = async (q) => {
    if (!q.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=5&countrycodes=mm`,
        {
          headers: {
            "User-Agent": "GreenPulseApp/1.0 (contact@greenpulse.local)",
          },
        }
      );
      if (!res.ok) throw new Error("Search failed");
      const data = await res.json();
      setResults(data);
      setShowDropdown(true);
      setSelectedIndex(-1);
    } catch (err) {
      setError("Search unavailable. Try again.");
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    if (!val.trim()) {
      setResults([]);
      setShowDropdown(false);
      return;
    }
    debounceTimer.current = setTimeout(() => {
      searchNominatim(val);
    }, 500);
  };

  const handleSearchClick = () => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    searchNominatim(query);
  };

  const handleKeyDown = (e) => {
    if (!showDropdown || results.length === 0) {
      if (e.key === "Enter") handleSearchClick();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (selectedIndex >= 0 && results[selectedIndex]) {
        handleSelect(results[selectedIndex]);
      } else {
        handleSearchClick();
      }
    } else if (e.key === "Escape") {
      setShowDropdown(false);
    }
  };

  const handleSelect = (result) => {
    const displayName =
      result.display_name ||
      [result.street, result.city, result.state, result.country].filter(Boolean).join(", ");
    onSelect({
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
      displayName,
    });
    setQuery("");
    setResults([]);
    setShowDropdown(false);
    inputRef.current?.blur();
  };

  const clearInput = () => {
    setQuery("");
    setResults([]);
    setShowDropdown(false);
    setError("");
    inputRef.current?.focus();
  };

  return (
    <div className="relative">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-500 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={() => results.length > 0 && setShowDropdown(true)}
            placeholder={placeholder}
            className="w-full pl-9 pr-8 py-2 text-xs border border-emerald-500/40 bg-white/10 shadow-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-medium text-cream placeholder:text-cream-muted/70"
            autoComplete="off"
          />
          {query && (
              <button
                type="button"
                onClick={clearInput}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-cream-muted hover:text-cream transition-colors"
              >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={handleSearchClick}
          disabled={loading || !query.trim()}
          className="px-3.5 py-2 rounded-xl text-xs font-black btn-forest shadow-md shadow-emerald-600/25 transition-all disabled:opacity-50 flex items-center gap-1.5 border border-forest/40"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Search className="w-3.5 h-3.5" />
          )}
          <span>Search</span>
        </button>
      </div>

      {error && (
        <p className="text-[10px] text-rose-400 font-semibold mt-1 px-1">{error}</p>
      )}

      {showDropdown && results.length > 0 && (
        <div
          ref={dropdownRef}
          className="absolute top-full left-0 right-0 mt-1.5 bg-stone-950/80 backdrop-blur-md border border-white/20 border-t border-white/25 rounded-xl shadow-lg z-50 overflow-hidden"
        >
          {results.map((result, idx) => {
            const label = result.display_name || result.street || result.city || "Unknown location";
            const parts = label.split(", ");
            const main = parts.slice(0, 2).join(", ");
            const sub = parts.slice(2).join(", ");
            return (
              <button
                key={result.place_id}
                type="button"
                onClick={() => handleSelect(result)}
                className={`w-full px-3.5 py-2.5 text-left flex items-start gap-2.5 transition-colors ${
                  idx === selectedIndex
                    ? "bg-emerald-900/30 border-l-2 border-emerald-500"
                    : "hover:bg-white/10 border-l-2 border-transparent"
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-cream truncate">{main}</div>
                  {sub && <div className="text-[10px] text-cream-muted truncate">{sub}</div>}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {showDropdown && results.length === 0 && !loading && query.trim() && (
        <div className="absolute top-full left-0 right-0 mt-1.5 bg-stone-950/80 backdrop-blur-md border border-white/20 border-t border-white/25 rounded-xl shadow-lg z-50 px-3.5 py-3 text-xs text-cream-muted text-center">
          No results found. Try a different search term.
        </div>
      )}
    </div>
  );
}
