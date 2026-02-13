import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Search, Loader2, Navigation } from 'lucide-react';

// Fix Leaflet default marker icon issue with bundlers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface LocationPickerProps {
  value: string;
  onChange: (location: string) => void;
}

/** Reverse-geocode lat/lng → readable place name via Nominatim (free). */
async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1&zoom=16`,
      { headers: { 'Accept-Language': 'en' } }
    );
    const data = await res.json();
    if (!data.address) return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

    const a = data.address;
    // Build a nice short address
    const parts: string[] = [];
    if (a.road) parts.push(a.road);
    if (a.suburb || a.neighbourhood) parts.push(a.suburb || a.neighbourhood);
    if (a.city || a.town || a.village) parts.push(a.city || a.town || a.village);
    if (a.state) parts.push(a.state);

    return parts.length > 0 ? parts.join(', ') : data.display_name?.split(',').slice(0, 3).join(',') || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  } catch {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
}

/** Forward-geocode a text query → lat/lng. */
async function forwardGeocode(query: string): Promise<{ lat: number; lng: number; display: string } | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1&addressdetails=1`,
      { headers: { 'Accept-Language': 'en' } }
    );
    const data = await res.json();
    if (data.length === 0) return null;
    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
      display: data[0].display_name?.split(',').slice(0, 3).join(',') || query,
    };
  } catch {
    return null;
  }
}

/** Sub-component to handle click events on the map. */
function MapClickHandler({ onLocationSelect }: { onLocationSelect: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

/** Sub-component to fly the map to a position. */
function FlyTo({ position }: { position: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map.flyTo(position, 15, { duration: 1 });
    }
  }, [position, map]);
  return null;
}

/** Default center for Nepal (Kathmandu). */
const DEFAULT_CENTER: [number, number] = [27.7172, 85.324];
const DEFAULT_ZOOM = 13;

export default function LocationPicker({ value, onChange }: LocationPickerProps) {
  const [markerPos, setMarkerPos] = useState<[number, number] | null>(null);
  const [flyTarget, setFlyTarget] = useState<[number, number] | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const searchTimeout = useRef<NodeJS.Timeout | null>(null);

  // Initialise from existing value
  useEffect(() => {
    if (value && !markerPos) {
      // Try to geocode existing value
      forwardGeocode(value).then((result) => {
        if (result) {
          setMarkerPos([result.lat, result.lng]);
          setFlyTarget([result.lat, result.lng]);
        }
      });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLocationSelect = useCallback(
    async (lat: number, lng: number) => {
      setMarkerPos([lat, lng]);
      setGeocoding(true);
      const name = await reverseGeocode(lat, lng);
      onChange(name);
      setSearchQuery(name);
      setGeocoding(false);
    },
    [onChange]
  );

  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    const result = await forwardGeocode(searchQuery);
    if (result) {
      setMarkerPos([result.lat, result.lng]);
      setFlyTarget([result.lat, result.lng]);
      onChange(result.display);
      setSearchQuery(result.display);
    }
    setSearching(false);
  }, [searchQuery, onChange]);

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearch();
    }
  };

  const handleUseMyLocation = useCallback(() => {
    if (!navigator.geolocation) return;
    setGeocoding(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setMarkerPos([lat, lng]);
        setFlyTarget([lat, lng]);
        const name = await reverseGeocode(lat, lng);
        onChange(name);
        setSearchQuery(name);
        setGeocoding(false);
      },
      () => setGeocoding(false),
      { enableHighAccuracy: true }
    );
  }, [onChange]);

  return (
    <div className="space-y-2">
      {/* Search bar */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search location or tap on map..."
            className="w-full pl-9 pr-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 focus:border-[#FB9B8F]"
          />
        </div>
        <button
          type="button"
          onClick={handleSearch}
          disabled={searching}
          className="px-3 py-2.5 bg-[#FB9B8F] text-[#4A4A4A] rounded-xl hover:bg-[#FDC3A1] transition-colors disabled:opacity-50"
        >
          {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={geocoding}
          className="px-3 py-2.5 border border-stone-200 rounded-xl hover:bg-stone-50 transition-colors text-stone-600 disabled:opacity-50"
          title="Use my location"
        >
          {geocoding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
        </button>
      </div>

      {/* Map */}
      <div className="rounded-xl overflow-hidden border border-stone-200" style={{ height: 220 }}>
        <MapContainer
          center={markerPos || DEFAULT_CENTER}
          zoom={DEFAULT_ZOOM}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={true}
          attributionControl={false}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <MapClickHandler onLocationSelect={handleLocationSelect} />
          <FlyTo position={flyTarget} />
          {markerPos && <Marker position={markerPos} />}
        </MapContainer>
      </div>

      {/* Selected location display */}
      {value && (
        <div className="flex items-center gap-1.5 text-xs text-[#F57799]">
          <MapPin className="w-3 h-3" />
          <span className="font-medium">{value}</span>
        </div>
      )}
    </div>
  );
}
