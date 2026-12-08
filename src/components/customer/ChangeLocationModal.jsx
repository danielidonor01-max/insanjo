import { useEffect, useState } from "react";
import { Locate, MapPin } from "lucide-react";
import LocationField from "../LocationField";
import { useCustomerLocation } from "../../context/CustomerLocationContext";
import { Button, Modal, Notice } from "./ui";

/**
 * Change the location used for store and item searches without leaving the
 * page (Android: (customer)/location). Either the device's GPS fix, or a place
 * picked from Google Places suggestions.
 */
export default function ChangeLocationModal({ open, onClose }) {
  const { location, locating, error, setManualLocation, locateMe } = useCustomerLocation();
  const [place, setPlace] = useState(null);
  const [gpsMessage, setGpsMessage] = useState("");

  useEffect(() => {
    if (open) {
      setPlace(null);
      setGpsMessage("");
    }
  }, [open]);

  const handlePlaceChange = ({ address, latitude, longitude }) => {
    setPlace(Number.isFinite(latitude) && Number.isFinite(longitude) ? { lat: latitude, lng: longitude, label: address } : null);
  };

  const useGps = async () => {
    setGpsMessage("");
    const ok = await locateMe();
    if (ok) onClose();
    else setGpsMessage("We couldn't get your current location. Search for a place instead.");
  };

  const applyPlace = () => {
    if (!place) return;
    setManualLocation(place);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Change location" description="Stores and items are shown around this location.">
      {/* Radix sets pointer-events:none on <body>; Google's suggestion list lives there. */}
      <style>{`.pac-container { pointer-events: auto; z-index: 10000; }`}</style>

      {location && (
        <div className="mb-5 flex items-center gap-3 rounded-2xl bg-accent-soft px-4 py-3">
          <MapPin size={18} className="shrink-0 text-accent" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs text-muted">Currently searching around</p>
            <p className="truncate text-sm font-semibold text-ink">{location.label}</p>
          </div>
        </div>
      )}

      <Button variant="secondary" className="w-full" onClick={useGps} loading={locating}>
        <Locate size={16} aria-hidden="true" />
        Use my current location
      </Button>
      <Notice className="mt-3">{gpsMessage || (location?.source === "gps" && error) || ""}</Notice>

      <div className="my-5 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" />
        or search for a location
        <span className="h-px flex-1 bg-line" />
      </div>

      <LocationField label="Search location" placeholder="Enter a city, address or place…" onChange={handlePlaceChange} />

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={applyPlace} disabled={!place}>
          Use this location
        </Button>
      </div>
    </Modal>
  );
}
