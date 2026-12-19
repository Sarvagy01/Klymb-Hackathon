import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { buildGoogleDirectionsUrl, haversineDistanceKm } from "../utils/geo.js";

function normalizePhone(raw) {
  if (!raw) return null;
  const cleaned = String(raw).trim();
  return cleaned.length >= 6 ? cleaned : null;
}

async function fetchFromGooglePlaces({ lat, lng, radius }) {
  const endpoint = "https://places.googleapis.com/v1/places:searchNearby";
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": env.googlePlacesApiKey,
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.formattedAddress,places.location,places.nationalPhoneNumber,places.internationalPhoneNumber",
    },
    body: JSON.stringify({
      includedTypes: ["hospital"],
      maxResultCount: 20,
      locationRestriction: {
        circle: {
          center: { latitude: lat, longitude: lng },
          radius: Number(radius),
        },
      },
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(`Google Places responded with HTTP ${response.status}`);
  }

  const data = await response.json();
  const places = data.places || [];

  return places
    .filter((p) => p.location?.latitude != null && p.location?.longitude != null)
    .map((p) => {
      const hLat = Number(p.location.latitude);
      const hLng = Number(p.location.longitude);
      return {
        id: `gplaces-${p.id}`,
        name: p.displayName?.text || "Unnamed Hospital",
        address: p.formattedAddress || "Address not provided",
        lat: hLat,
        lng: hLng,
        distanceKm: haversineDistanceKm(lat, lng, hLat, hLng),
        phone: normalizePhone(p.internationalPhoneNumber || p.nationalPhoneNumber),
        emergencyTag: null, // Google Places nearby does not verify live ER capacity
        directionsUrl: buildGoogleDirectionsUrl(hLat, hLng),
        source: "google_places",
      };
    });
}

async function fetchFromOverpass({ lat, lng, radius }) {
  const query = `
    [out:json][timeout:12];
    (
      node["amenity"="hospital"](around:${radius},${lat},${lng});
      way["amenity"="hospital"](around:${radius},${lat},${lng});
      relation["amenity"="hospital"](around:${radius},${lat},${lng});
    );
    out center 40;
  `;

  const response = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "MediQueue-College-Project/1.0",
    },
    body: `data=${encodeURIComponent(query)}`,
    signal: AbortSignal.timeout(14000),
  });

  if (!response.ok) {
    throw new Error(`OpenStreetMap Overpass responded with HTTP ${response.status}`);
  }

  const data = await response.json();
  const elements = data.elements || [];

  return elements
    .map((el) => {
      const hLat = Number(el.lat ?? el.center?.lat);
      const hLng = Number(el.lon ?? el.center?.lon);
      if (!Number.isFinite(hLat) || !Number.isFinite(hLng)) return null;

      const tags = el.tags || {};
      const name = tags.name || tags["name:en"] || "Hospital";
      const addressParts = [
        tags["addr:housenumber"],
        tags["addr:street"],
        tags["addr:suburb"],
        tags["addr:city"],
        tags["addr:state"],
        tags["addr:postcode"],
      ].filter(Boolean);

      return {
        id: `osm-${el.type}-${el.id}`,
        name,
        address:
          addressParts.length > 0
            ? addressParts.join(", ")
            : tags["addr:full"] || "Address not listed in OpenStreetMap",
        lat: hLat,
        lng: hLng,
        distanceKm: haversineDistanceKm(lat, lng, hLat, hLng),
        phone: normalizePhone(tags.phone || tags["contact:phone"]),
        emergencyTag:
          tags.emergency === "yes"
            ? "Emergency department tagged (verify directly)"
            : null,
        directionsUrl: buildGoogleDirectionsUrl(hLat, hLng),
        source: "openstreetmap",
      };
    })
    .filter(Boolean);
}

/**
 * NOTE: Precise user coordinates are processed strictly in memory and NEVER stored in MySQL.
 */
export async function findNearbyHospitals({ lat, lng, radius = 5000, q = "" }) {
  let provider = "openstreetmap";
  let hospitals = [];

  try {
    if (env.googlePlacesApiKey) {
      provider = "google_places";
      hospitals = await fetchFromGooglePlaces({ lat, lng, radius });
    } else {
      hospitals = await fetchFromOverpass({ lat, lng, radius });
    }
  } catch (error) {
    throw new ApiError(
      502,
      "Unable to reach the hospital location provider right now. Please try again or dial 112 in an emergency.",
      "LOCATION_PROVIDER_ERROR"
    );
  }

  // Deduplicate nearby identical names & apply optional manual filter
  const seen = new Set();
  const qLower = q.toLowerCase();
  const filtered = hospitals
    .filter((h) => {
      if (qLower && !`${h.name} ${h.address}`.toLowerCase().includes(qLower)) {
        return false;
      }
      const key = `${h.name.toLowerCase()}-${Math.round(h.lat * 1000)}-${Math.round(
        h.lng * 1000
      )}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 25);

  return {
    provider,
    center: { lat, lng },
    radius,
    count: filtered.length,
    hospitals: filtered,
    disclaimer:
      "Listings provide location info only and do not verify live bed, doctor, ambulance, or emergency capacity.",
  };
}

export async function geocodeArea(queryText) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
    queryText
  )}`;

  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "MediQueue-College-Project/1.0",
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      throw new Error(`Geocoding returned HTTP ${response.status}`);
    }
    const results = await response.json();
    if (!results || results.length === 0) {
      throw new ApiError(
        404,
        "Location not found. Try a broader city or area name.",
        "LOCATION_NOT_FOUND"
      );
    }
    return {
      lat: Number(results[0].lat),
      lng: Number(results[0].lon),
      displayName: results[0].display_name,
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      502,
      "Unable to look up that address right now.",
      "GEOCODE_PROVIDER_ERROR"
    );
  }
}
