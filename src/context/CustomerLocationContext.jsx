import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { requestBrowserLocation } from "../hooks/useBrowserLocation";
import ChangeLocationModal from "../components/customer/ChangeLocationModal";

/**
 * The location a signed-in customer searches from (Android: CustomerLocation
 * context). Either their GPS fix or a place they picked; a picked place is
 * remembered in this browser until they switch back to "current location".
 *
 * location = { lat, lng, label, source: 'gps' | 'manual' }
 */
const STORAGE_KEY = "insanjo_customer_location";
const CustomerLocationContext = createContext(null);

const readSaved = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && Number.isFinite(saved.lat) && Number.isFinite(saved.lng)) return { ...saved, source: "manual" };
  } catch {
    /* ignore bad storage */
  }
  return null;
};

export function CustomerLocationProvider({ children }) {
  const [location, setLocation] = useState(readSaved);
  const [locating, setLocating] = useState(() => !readSaved());
  const [error, setError] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);

  const locateMe = useCallback(async () => {
    setLocating(true);
    const { coords, error: reason, isFallback } = await requestBrowserLocation();
    if (isFallback) {
      // Keep whatever we had; only fall back to Lagos when there is nothing else.
      setLocation((prev) => prev ?? { ...coords, label: "Lagos, Nigeria", source: "gps" });
      setError(reason);
      setLocating(false);
      return false;
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setLocation({ ...coords, label: "Current location", source: "gps" });
    setError("");
    setLocating(false);
    return true;
  }, []);

  /* First visit with no saved place: use GPS */
  useEffect(() => {
    if (!readSaved()) locateMe();
  }, [locateMe]);

  const setManualLocation = useCallback(({ lat, lng, label }) => {
    const next = { lat, lng, label: label || "Selected location", source: "manual" };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    setLocation(next);
    setError("");
  }, []);

  const value = useMemo(
    () => ({
      location,
      ready: Boolean(location) && !locating,
      locating,
      error,
      setManualLocation,
      locateMe,
      openLocationPicker: () => setPickerOpen(true),
    }),
    [location, locating, error, setManualLocation, locateMe],
  );

  return (
    <CustomerLocationContext.Provider value={value}>
      {children}
      <ChangeLocationModal open={pickerOpen} onClose={() => setPickerOpen(false)} />
    </CustomerLocationContext.Provider>
  );
}

export function useCustomerLocation() {
  const ctx = useContext(CustomerLocationContext);
  if (!ctx) throw new Error("useCustomerLocation must be used inside CustomerLocationProvider");
  return ctx;
}
