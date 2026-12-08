import { useEffect, useState } from "react";

/** Where we centre the map when the browser can't give us a location. */
export const FALLBACK_COORDS = { lat: 6.5244, lng: 3.3792 }; // Lagos, Nigeria

const REASONS = {
  1: "Location permission denied. Showing Lagos, Nigeria.",
  2: "Location unavailable. Showing Lagos, Nigeria.",
  3: "Location request timed out. Showing Lagos, Nigeria.",
};

/**
 * One-off browser location fix, with the same behaviour as Find Stores:
 * try high accuracy first, retry once with relaxed accuracy (slow GPS
 * cold-starts on Android), then fall back to Lagos with a reason.
 *
 * Always resolves: { coords, error, isFallback }.
 */
export function requestBrowserLocation() {
  return new Promise((resolve) => {
    const fromPosition = (pos) =>
      resolve({ coords: { lat: pos.coords.latitude, lng: pos.coords.longitude }, error: "", isFallback: false });

    if (!("geolocation" in navigator)) {
      resolve({ coords: FALLBACK_COORDS, error: "Geolocation is not supported by your browser.", isFallback: true });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      fromPosition,
      () => {
        navigator.geolocation.getCurrentPosition(
          fromPosition,
          (err) =>
            resolve({
              coords: FALLBACK_COORDS,
              error: REASONS[err.code] || "Couldn't get your location. Showing Lagos, Nigeria.",
              isFallback: true,
            }),
          { enableHighAccuracy: false, timeout: 20000, maximumAge: 60000 },
        );
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 },
    );
  });
}

/**
 * Hook form of requestBrowserLocation. Returns { coords, error, isFallback };
 * `coords` is null until resolved. Pass `enabled: false` to skip the lookup
 * (e.g. when the page was given a location already).
 */
export default function useBrowserLocation({ enabled = true } = {}) {
  const [state, setState] = useState({ coords: null, error: "", isFallback: false });

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    requestBrowserLocation().then((result) => {
      if (!cancelled) setState(result);
    });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return state;
}
