
import { useEffect, useRef, useState } from "react";
import { LoaderCircle, MapPin, X } from "lucide-react";

let googleMapsPromise;

const loadGoogleMaps = () => {
  if (window.google?.maps?.places) {
    return Promise.resolve(window.google.maps);
  }

  if (googleMapsPromise) return googleMapsPromise;

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return Promise.reject(new Error("Google Maps API key is missing."));
  }

  googleMapsPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");

    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&v=weekly`;
    script.async = true;
    script.defer = true;

    script.onload = () => {
      if (window.google?.maps?.places) {
        resolve(window.google.maps);
      } else {
        reject(new Error("Google Places failed to initialize."));
      }
    };

    script.onerror = () => {
      googleMapsPromise = null;
      reject(new Error("Unable to load Google Maps."));
    };

    document.head.appendChild(script);
  });

  return googleMapsPromise;
};

export default function LocationField({
  label = "Business Address",
  value = "",
  onChange,
  placeholder = "Search city, address or place...",
  required = false,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const autocompleteRef = useRef(null);
  const listenerRef = useRef(null);
  const onChangeRef = useRef(onChange);

  const [searchText, setSearchText] = useState(value || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Always keep the latest callback without reinitializing Google Places.
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    setSearchText(value || "");
  }, [value]);

  useEffect(() => {
    if (disabled || !inputRef.current) return;

    let mounted = true;

    const initializeAutocomplete = async () => {
      try {
        setLoading(true);

        const maps = await loadGoogleMaps();

        if (!mounted || !inputRef.current) return;

        const autocomplete = new maps.places.Autocomplete(
          inputRef.current,
          {
            fields: ["formatted_address", "geometry", "name"],
            types: ["geocode"],
          }
        );

        autocompleteRef.current = autocomplete;

        listenerRef.current = autocomplete.addListener(
          "place_changed",
          () => {
            const place = autocomplete.getPlace();

            if (!place.geometry?.location) {
              setError("Please select a valid location from the suggestions.");
              return;
            }

            const address =
              place.formatted_address || place.name || "";

            setSearchText(address);
            setError("");

            onChangeRef.current?.({
              address,
              latitude: place.geometry.location.lat(),
              longitude: place.geometry.location.lng(),
            });
          }
        );
      } catch (err) {
        console.error("LocationField:", err);
        setError(err.message || "Unable to load location search.");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initializeAutocomplete();

    return () => {
      mounted = false;

      if (listenerRef.current && window.google?.maps) {
        window.google.maps.event.removeListener(listenerRef.current);
      }

      autocompleteRef.current = null;
      listenerRef.current = null;
    };
  }, [disabled]);

  const handleChange = (event) => {
    const address = event.target.value;

    setSearchText(address);
    setError("");

    // Clear old coordinates when the address is manually edited.
    onChangeRef.current?.({
      address,
      latitude: null,
      longitude: null,
    });
  };

  const handleClear = () => {
    setSearchText("");
    setError("");

    onChangeRef.current?.({
      address: "",
      latitude: null,
      longitude: null,
    });

    inputRef.current?.focus();
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-ink">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>

      <div className="relative">
        <MapPin
          size={18}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
        />

        <input
          ref={inputRef}
          type="text"
          value={searchText}
          onChange={handleChange}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete="off"
          className="w-full rounded-lg border border-line bg-surface py-3 pl-11 pr-11 text-sm text-ink outline-none transition-colors placeholder:text-muted focus:border-accent disabled:cursor-not-allowed disabled:opacity-60"
        />

        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          {loading ? (
            <LoaderCircle
              size={18}
              className="animate-spin text-muted"
            />
          ) : searchText ? (
            <button
              type="button"
              onClick={handleClear}
              disabled={disabled}
              className="text-muted hover:text-ink"
              aria-label="Clear address"
            >
              <X size={17} />
            </button>
          ) : null}
        </div>
      </div>

      {error && (
        <p className="text-xs text-red-500">{error}</p>
      )}

      <p className="text-xs text-muted">
        Select a suggested address to retrieve its exact coordinates.
      </p>
    </div>
  );
}
