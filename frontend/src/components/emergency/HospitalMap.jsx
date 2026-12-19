import { useEffect, useMemo } from "react";
import { MapContainer, Marker, Popup, TileLayer, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useTheme } from "../../context/ThemeContext";

function createCirclePin(color, size = 16, border = "#ffffff") {
  return L.divIcon({
    className: "mediqueue-map-pin",
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:3px solid ${border};box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView([center.lat, center.lng], map.getZoom(), { animate: true });
    }
  }, [center, map]);
  return null;
}

export default function HospitalMap({ center, radius = 5000, hospitals = [] }) {
  const { isDark } = useTheme();

  const userIcon = useMemo(() => createCirclePin("#0D9488", 18), []);
  const hospitalIcon = useMemo(() => createCirclePin("#E11D48", 16), []);

  const tileUrl = isDark
    ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
    : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";

  const mapCenter = center || { lat: 28.6139, lng: 77.209 }; // Default center (New Delhi) before GPS

  return (
    <div className="h-[380px] sm:h-[460px] w-full rounded-2xl overflow-hidden border border-subtle bg-surface-muted z-0">
      <MapContainer
        center={[mapCenter.lat, mapCenter.lng]}
        zoom={13}
        className="h-full w-full z-0"
        scrollWheelZoom
      >
        <TileLayer
          url={tileUrl}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
        />
        <RecenterMap center={center} />

        {center && (
          <>
            <Circle
              center={[center.lat, center.lng]}
              radius={radius}
              pathOptions={{
                color: isDark ? "#2DD4BF" : "#0D9488",
                fillColor: isDark ? "#2DD4BF" : "#0D9488",
                fillOpacity: 0.08,
                weight: 1.5,
              }}
            />
            <Marker position={[center.lat, center.lng]} icon={userIcon}>
              <Popup>
                <div className="text-xs font-semibold">Search Location</div>
              </Popup>
            </Marker>
          </>
        )}

        {hospitals.map((h) => (
          <Marker key={h.id} position={[h.lat, h.lng]} icon={hospitalIcon}>
            <Popup>
              <div className="space-y-1 text-xs min-w-[160px]">
                <p className="font-bold text-slate-900">{h.name}</p>
                <p className="text-slate-600">{h.distanceKm} km away</p>
                <a
                  href={h.directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block font-semibold text-teal-700 hover:underline mt-1"
                >
                  Open Directions →
                </a>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
