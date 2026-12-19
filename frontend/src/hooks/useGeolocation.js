import { useCallback, useState } from "react";

export function useGeolocation() {
  const [coords, setCoords] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [permissionDenied, setPermissionDenied] = useState(false);

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError(
        "Geolocation is not supported by your browser. Use manual search below."
      );
      return;
    }

    setLoading(true);
    setError("");
    setPermissionDenied(false);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setLoading(false);
      },
      (geoError) => {
        setLoading(false);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setPermissionDenied(true);
          setError(
            "Location permission was denied. You can search manually by city or area below."
          );
        } else if (geoError.code === geoError.POSITION_UNAVAILABLE) {
          setError(
            "Location information is currently unavailable. Please search manually."
          );
        } else {
          setError(
            "Location request timed out. Please try again or search manually."
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 60000,
      }
    );
  }, []);

  return {
    coords,
    loading,
    error,
    permissionDenied,
    requestLocation,
    setCoords,
  };
}
