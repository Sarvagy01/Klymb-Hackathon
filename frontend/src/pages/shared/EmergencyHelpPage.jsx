import { useCallback, useEffect, useState } from "react";
import {
  ExternalLink,
  Hospital,
  LocateFixed,
  MapPin,
  Phone,
  Search,
  Info,
} from "lucide-react";
import PublicLayout from "../../layouts/PublicLayout";
import SafetyBanner112 from "../../components/emergency/SafetyBanner112";
import HospitalMap from "../../components/emergency/HospitalMap";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  Input,
  Select,
} from "../../components/ui";
import { useGeolocation } from "../../hooks/useGeolocation";
import { emergencyService } from "../../services/emergencyService";
import { getApiErrorMessage } from "../../services/api";

export default function EmergencyHelpPage() {
  const {
    coords,
    loading: locating,
    error: geoError,
    requestLocation,
    setCoords,
  } = useGeolocation();

  const [manualQuery, setManualQuery] = useState("");
  const [areaLabel, setAreaLabel] = useState("");
  const [radius, setRadius] = useState(5000);
  const [filterText, setFilterText] = useState("");

  const [hospitals, setHospitals] = useState([]);
  const [provider, setProvider] = useState("");
  const [disclaimer, setDisclaimer] = useState("");
  const [loadingHospitals, setLoadingHospitals] = useState(false);
  const [apiError, setApiError] = useState("");

  const fetchHospitals = useCallback(
    async (targetCoords, targetRadius) => {
      if (!targetCoords) return;
      setLoadingHospitals(true);
      setApiError("");
      try {
        const res = await emergencyService.getNearbyHospitals({
          lat: targetCoords.lat,
          lng: targetCoords.lng,
          radius: targetRadius,
        });
        setHospitals(res.hospitals || []);
        setProvider(res.provider || "");
        setDisclaimer(res.disclaimer || "");
      } catch (err) {
        setHospitals([]);
        setApiError(
          getApiErrorMessage(
            err,
            "Unable to load nearby hospitals right now. Please dial 112 in an emergency."
          )
        );
      } finally {
        setLoadingHospitals(false);
      }
    },
    []
  );

  // Trigger hospital lookup whenever coords or radius update
  useEffect(() => {
    if (coords) {
      fetchHospitals(coords, radius);
    }
  }, [coords, radius, fetchHospitals]);

  const handleManualSearch = async (e) => {
    e.preventDefault();
    if (manualQuery.trim().length < 2) return;
    setLoadingHospitals(true);
    setApiError("");
    try {
      const geo = await emergencyService.geocode(manualQuery.trim());
      setAreaLabel(geo.displayName || manualQuery.trim());
      setCoords({ lat: geo.lat, lng: geo.lng });
    } catch (err) {
      setLoadingHospitals(false);
      setApiError(
        getApiErrorMessage(
          err,
          "Could not locate that area. Try a broader city or neighborhood name."
        )
      );
    }
  };

  const visibleHospitals = hospitals.filter((h) => {
    if (!filterText.trim()) return true;
    const q = filterText.trim().toLowerCase();
    return `${h.name} ${h.address}`.toLowerCase().includes(q);
  });

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <SafetyBanner112 />

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-main">
              Emergency Nearby Hospital Finder
            </h1>
            <p className="text-sm text-muted mt-1">
              Find nearby hospitals sorted by distance. Precise location is used
              in memory only and never stored in our database.
            </p>
          </div>
          {provider && (
            <Badge variant="neutral">
              Source: {provider === "google_places" ? "Google Places" : "OpenStreetMap"}
            </Badge>
          )}
        </div>

        {/* Controls */}
        <Card>
          <CardContent className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-3">
              <Button
                className="w-full"
                leftIcon={LocateFixed}
                loading={locating}
                onClick={() => {
                  setAreaLabel("Your current location");
                  requestLocation();
                }}
              >
                Use My Location
              </Button>
            </div>

            <form
              onSubmit={handleManualSearch}
              className="lg:col-span-5 flex gap-2 items-end"
            >
              <Input
                label="Or Search City / Area Manually"
                icon={Search}
                placeholder="e.g., Connaught Place, Delhi"
                value={manualQuery}
                onChange={(e) => setManualQuery(e.target.value)}
                className="flex-1"
              />
              <Button type="submit" variant="secondary">
                Search
              </Button>
            </form>

            <div className="lg:col-span-2">
              <Select
                label="Radius"
                value={String(radius)}
                onChange={(e) => setRadius(Number(e.target.value))}
                options={[
                  { value: "2000", label: "2 km" },
                  { value: "5000", label: "5 km" },
                  { value: "10000", label: "10 km" },
                  { value: "20000", label: "20 km" },
                ]}
              />
            </div>

            <div className="lg:col-span-2">
              <Input
                label="Filter List"
                placeholder="Hospital name..."
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {geoError && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-800 dark:text-amber-200">
            {geoError}
          </div>
        )}

        {apiError && (
          <ErrorState
            title="Hospital Lookup Failed"
            message={apiError}
            onRetry={coords ? () => fetchHospitals(coords, radius) : undefined}
          />
        )}

        {/* Map + List */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            <HospitalMap
              center={coords}
              radius={radius}
              hospitals={visibleHospitals}
            />
            {disclaimer && (
              <div className="flex items-start gap-2 rounded-xl border border-subtle bg-surface p-3 text-xs text-muted">
                <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span>{disclaimer}</span>
              </div>
            )}
          </div>

          <Card className="lg:col-span-5 flex flex-col max-h-[520px]">
            <CardHeader>
              <div>
                <CardTitle>
                  Nearby Hospitals ({visibleHospitals.length})
                </CardTitle>
                <CardDescription className="truncate max-w-[260px]">
                  {areaLabel || "Click 'Use My Location' or search an area"}
                </CardDescription>
              </div>
              <Hospital className="h-5 w-5 text-rose-500" />
            </CardHeader>

            <div className="flex-1 overflow-y-auto divide-y divide-subtle">
              {loadingHospitals && (
                <div className="p-4 space-y-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-20 rounded-xl bg-surface-muted animate-pulse"
                    />
                  ))}
                </div>
              )}

              {!loadingHospitals && !coords && !apiError && (
                <EmptyState
                  icon={MapPin}
                  title="Choose a starting point"
                  description="Allow location access or type a city/area above to locate nearby hospitals."
                />
              )}

              {!loadingHospitals && coords && visibleHospitals.length === 0 && !apiError && (
                <EmptyState
                  icon={Hospital}
                  title="No hospitals found in range"
                  description="Try increasing the search radius to 10 km or 20 km."
                />
              )}

              {!loadingHospitals &&
                visibleHospitals.map((h) => (
                  <div key={h.id} className="p-4 space-y-2 hover:bg-surface-muted/40 transition">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-semibold text-main leading-snug">
                        {h.name}
                      </h4>
                      <Badge variant="primary" className="shrink-0">
                        {h.distanceKm} km
                      </Badge>
                    </div>

                    <p className="text-xs text-muted leading-relaxed">
                      {h.address}
                    </p>

                    {h.emergencyTag && (
                      <Badge variant="warning">{h.emergencyTag}</Badge>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <a
                        href={h.directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-primary text-white dark:text-slate-950 text-xs font-medium hover:bg-primary-hover transition"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Directions
                      </a>
                      {h.phone && (
                        <a
                          href={`tel:${h.phone}`}
                          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-subtle bg-surface text-main text-xs font-medium hover:bg-surface-muted transition"
                        >
                          <Phone className="h-3.5 w-3.5 text-primary" />
                          {h.phone}
                        </a>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </Card>
        </div>
      </div>
    </PublicLayout>
  );
}
